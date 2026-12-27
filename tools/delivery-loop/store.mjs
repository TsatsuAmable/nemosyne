import { createFixtureTables, fixtureStore } from './fixture-store.mjs';
import { parseJson } from './json.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, realpathSync, lstatSync } from 'node:fs';
import { join, resolve, relative, isAbsolute, sep, dirname } from 'node:path';
import { command, receipt, digest, canonical, requireThat } from './contracts.mjs';
import { checkRepository, checkCommit, currentSource, observeSource } from './sources.mjs';
export function openStore({
  stateDir,
  repositoryIdentity,
  repositoryRoot,
  create = false,
  migrate = false,
}) {
  const root = checkRepository(repositoryRoot, repositoryIdentity);
  const state = resolve(stateDir);
  const path = join(state, 'delivery.sqlite');
  // Resolve the nearest existing ancestor before mkdir: a refused init must not
  // leave runtime state in source, including through an existing parent symlink.
  let ancestor = state;
  while (!existsSync(ancestor)) ancestor = dirname(ancestor);
  const prospective = resolve(realpathSync(ancestor), relative(ancestor, state));
  const rel = relative(root, prospective);
  requireThat(
    isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`),
    'state directory must be outside tracked repository'
  );
  requireThat(create || existsSync(path), 'state database missing; use init');
  if (create) mkdirSync(state, { recursive: true, mode: 0o700 });
  if (existsSync(path))
    requireThat(
      !lstatSync(path).isSymbolicLink() && lstatSync(path).isFile(),
      'database symlink/non-file refused'
    );
  const db = new DatabaseSync(path);
  let closed = false;
  try {
    db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
    const schema = db.prepare('PRAGMA user_version').get().user_version;
    requireThat([1, 2].includes(schema) || (schema === 0 && create), 'unsupported state schema');
    if (schema === 0) {
      db.exec('BEGIN IMMEDIATE');
      try {
        // Another initializer can finish while this connection waits for the write lock.
        if (db.prepare('PRAGMA user_version').get().user_version === 0) {
          db.exec(`CREATE TABLE metadata (identity TEXT NOT NULL, root TEXT NOT NULL);
            CREATE TABLE receipts (digest TEXT PRIMARY KEY, bytes TEXT NOT NULL);
            CREATE TABLE tasks (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL, admission TEXT NOT NULL, detail TEXT NOT NULL);
            CREATE TABLE events (sequence INTEGER PRIMARY KEY, task_id TEXT, revision INTEGER NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, UNIQUE(task_id,revision));
            CREATE TABLE commands (key TEXT PRIMARY KEY, digest TEXT NOT NULL, result TEXT NOT NULL);
            PRAGMA user_version=2;`);
          createFixtureTables(db);
          db.prepare('INSERT INTO metadata VALUES (?,?)').run(repositoryIdentity, root);
        }
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    }
    const meta = db.prepare('SELECT * FROM metadata').all();
    requireThat(
      meta.length === 1 && meta[0].identity === repositoryIdentity && meta[0].root === root,
      'state repository identity/root mismatch'
    );
    if (migrate && db.prepare('PRAGMA user_version').get().user_version === 1) {
      db.exec('BEGIN IMMEDIATE');
      try {
        if (db.prepare('PRAGMA user_version').get().user_version === 1) {
          createFixtureTables(db);
          db.exec('PRAGMA user_version=2');
        }
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    }
  } catch (e) {
    db.close();
    throw e;
  }
  function loadReceipt(id) {
    const row = db.prepare('SELECT bytes FROM receipts WHERE digest=?').get(id);
    requireThat(row, 'accepted receipt missing');
    requireThat(digest(row.bytes) === id, 'receipt identity corrupt');
    return receipt(parseJson(row.bytes));
  }
  function view(row) {
    if (!row) return null;
    const admission = parseJson(row.admission);
    const r = loadReceipt(admission.receiptDigest);
    const observation = observeSource(root, repositoryIdentity, r.contractSource);
    const expired = Date.parse(admission.resourceEnvelope.deadlineAt) <= Date.now();
    const effectiveAuthorization = observation.authorization;
    return {
      taskId: row.id,
      revision: row.revision,
      storedState: row.state,
      effectiveAuthorization,
      effectiveState:
        row.state === 'cancelled'
          ? 'cancelled'
          : effectiveAuthorization === 'current' && !expired
            ? row.state
            : 'blocked',
      admission,
      detail: parseJson(row.detail),
      observedAt: new Date().toISOString(),
      observation,
      reasons: [...observation.reasons, ...(expired ? ['resource deadline expired'] : [])],
      evidence: { state: 'unverified', requirements: admission.evidenceRequirements },
      fixtureRun: fixtures.view(row.id),
    };
  }
  function authorize(a) {
    const r = loadReceipt(a.receiptDigest);
    requireThat(
      a.taskKind !== 'implementation' || r.contractKind === 'implementation',
      'implementation-kind receipt required'
    );
    checkCommit(root, a.baseCommit);
    const observed = currentSource(root, repositoryIdentity, r.contractSource);
    requireThat(
      Date.parse(a.resourceEnvelope.deadlineAt) > Date.now(),
      'resource deadline expired'
    );
    return observed;
  }
  const fixtures = fixtureStore({ db, root, identity: repositoryIdentity, authorize });
  return {
    fixture: fixtures,
    applyCommand(input) {
      // Snapshot input before transaction; no callbacks or command execution inside mutation.
      const c = command(parseJson(JSON.stringify(input)));
      requireThat(c.repositoryIdentity === repositoryIdentity, 'repository mismatch');
      const hash = digest(canonical(c));
      db.exec('BEGIN IMMEDIATE');
      try {
        const prior = db.prepare('SELECT * FROM commands WHERE key=?').get(c.idempotencyKey);
        if (prior) {
          requireThat(prior.digest === hash, 'idempotency key reused with different content');
          db.exec('COMMIT');
          return parseJson(prior.result);
        }
        let result;
        if (c.command === 'record-spec') {
          requireThat(c.expectedRevision === 0, 'receipt revision must be zero');
          const r = receipt(parseJson(c.payload.receiptBytes));
          currentSource(root, repositoryIdentity, r.contractSource);
          const id = digest(c.payload.receiptBytes);
          const inserted = db
            .prepare('INSERT OR IGNORE INTO receipts VALUES (?,?)')
            .run(id, c.payload.receiptBytes);
          if (inserted.changes)
            db.prepare('INSERT INTO events(task_id,revision,kind,data) VALUES (NULL,0,?,?)').run(
              'contract.recorded',
              JSON.stringify({
                receiptDigest: id,
                source: r.contractSource,
                authorityReference: r.authorityReference,
              })
            );
          result = { receiptDigest: id, contractId: r.contractId };
        } else {
          const p = c.payload;
          const id = p.taskId;
          const row = db.prepare('SELECT * FROM tasks WHERE id=?').get(id);
          requireThat((row?.revision ?? 0) === c.expectedRevision, 'revision conflict');
          let a, state, detail;
          if (c.command === 'admit') {
            requireThat(!row, 'task already exists');
            a = p;
            state = 'admitted';
            detail = { observation: authorize(a) };
          } else {
            requireThat(row, 'task missing');
            requireThat(row.state !== 'cancelled', 'terminal task');
            a = parseJson(row.admission);
            if (c.command === 'readmit') {
              requireThat(!fixtures.hasCustody(id), 'unfinished fixture custody');
              requireThat(
                row.state === 'blocked' || view(row).effectiveState === 'blocked',
                'readmit requires blocked or stale task'
              );
              const previous = loadReceipt(a.receiptDigest);
              const next = loadReceipt(p.receiptDigest);
              requireThat(
                previous.contractId === next.contractId &&
                  previous.contractKind === next.contractKind,
                'readmit contract identity mismatch'
              );
              a = { ...a, receiptDigest: p.receiptDigest, baseCommit: p.baseCommit };
              state = 'admitted';
              detail = {
                previousReceiptDigest: previous ? parseJson(row.admission).receiptDigest : null,
                observation: authorize(a),
              };
            } else {
              state = c.command === 'block' ? 'blocked' : 'cancelled';
              detail = p;
            }
          }
          const revision = c.expectedRevision + 1;
          db.prepare(
            'INSERT INTO tasks VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,state=excluded.state,admission=excluded.admission,detail=excluded.detail'
          ).run(id, revision, state, JSON.stringify(a), JSON.stringify(detail));
          const kinds = {
            admit: 'task.admitted',
            block: 'task.blocked',
            cancel: 'task.cancelled',
            readmit: 'task.readmitted',
          };
          db.prepare('INSERT INTO events(task_id,revision,kind,data) VALUES (?,?,?,?)').run(
            id,
            revision,
            kinds[c.command],
            JSON.stringify({ command: c, detail })
          );
          result = { taskId: id, revision, storedState: state };
        }
        db.prepare('INSERT INTO commands VALUES (?,?,?)').run(
          c.idempotencyKey,
          hash,
          JSON.stringify(result)
        );
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    getTask: (id) => view(db.prepare('SELECT * FROM tasks WHERE id=?').get(id)),
    listTasks: () => db.prepare('SELECT * FROM tasks ORDER BY id').all().map(view),
    events: (id) =>
      db
        .prepare('SELECT * FROM events WHERE task_id=? ORDER BY revision')
        .all(id)
        .map((r) => ({ ...r, data: parseJson(r.data) })),
    close() {
      if (!closed) {
        db.close();
        closed = true;
      }
    },
  };
}
