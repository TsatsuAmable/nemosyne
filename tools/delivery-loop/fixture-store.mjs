import { randomUUID } from 'node:crypto';
import { parseJson } from './json.mjs';
import {
  fixtureCommand,
  fixtureResult,
  fixturePhases,
  digest,
  canonical,
  requireThat,
  hex,
  record,
  text,
} from './contracts.mjs';
import { git } from './sources.mjs';
export function createFixtureTables(db) {
  db.exec(`CREATE TABLE fixture_runs(id TEXT PRIMARY KEY, task_id TEXT NOT NULL, state TEXT NOT NULL, data TEXT NOT NULL);
    CREATE TABLE fixture_attempts(id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES fixture_runs(id), task_id TEXT NOT NULL, phase TEXT NOT NULL, generation INTEGER NOT NULL, state TEXT NOT NULL, data TEXT NOT NULL, UNIQUE(task_id,phase,generation));`);
}
export function processAbsent(pid) {
  requireThat(Number.isSafeInteger(pid) && pid > 0, 'invalid process identity');
  try {
    process.kill(pid, 0);
    return false;
  } catch (e) {
    return e.code === 'ESRCH';
  }
}
export function fixtureStore({ db, root, identity, authorize }) {
  const decode = (row) => row && { ...row, data: parseJson(row.data) };
  const run = (id) => decode(db.prepare('SELECT * FROM fixture_runs WHERE id=?').get(id));
  const task = (id) => db.prepare('SELECT * FROM tasks WHERE id=?').get(id);
  const attempts = (id) =>
    db.prepare('SELECT * FROM fixture_attempts WHERE run_id=? ORDER BY rowid').all(id).map(decode);
  const schema = () =>
    requireThat(
      db.prepare('PRAGMA user_version').get().user_version === 2,
      'explicit migrate required for fixture runner'
    );
  function transaction(fn) {
    schema();
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  function updateTask(row, state, kind, detail) {
    const revision = row.revision + 1;
    db.prepare('UPDATE tasks SET revision=?,state=?,detail=? WHERE id=?').run(
      revision,
      state,
      JSON.stringify(detail),
      row.id
    );
    db.prepare('INSERT INTO events(task_id,revision,kind,data) VALUES (?,?,?,?)').run(
      row.id,
      revision,
      kind,
      JSON.stringify(detail)
    );
  }
  const saveRun = (r) =>
    db
      .prepare('UPDATE fixture_runs SET state=?,data=? WHERE id=?')
      .run(r.state, JSON.stringify(r.data), r.id);
  const saveAttempt = (a) =>
    db
      .prepare('UPDATE fixture_attempts SET state=?,data=? WHERE id=?')
      .run(a.state, JSON.stringify(a.data), a.id);
  function owned(r, token) {
    requireThat(
      r && r.state === 'active' && r.data.token === token && r.data.supervisorPid === process.pid,
      'fixture custody mismatch'
    );
  }
  function assertCandidate(a, candidate) {
    hex(candidate, 40);
    authorize(a);
    requireThat(
      a.resourceEnvelope.resourceClass === 'local' &&
        ['read', 'verify', 'review'].every((x) => a.allowedActions.includes(x)),
      'fixture requires local read/verify/review admission'
    );
    requireThat(
      git(root, 'rev-parse', 'HEAD').toString().trim() === candidate,
      'candidate HEAD changed'
    );
    requireThat(
      git(root, 'status', '--porcelain', '--untracked-files=all').length === 0,
      'candidate worktree not clean'
    );
    git(root, 'merge-base', '--is-ancestor', a.baseCommit, candidate);
    const changed = git(root, 'diff', '--no-renames', '--name-only', '-z', a.baseCommit, candidate)
      .toString()
      .split('\0')
      .filter(Boolean);
    requireThat(
      changed.every((path) =>
        a.allowedPaths.some((allowed) => path === allowed || path.startsWith(`${allowed}/`))
      ),
      'candidate outside admitted paths'
    );
  }
  function checkRun(r) {
    const row = task(r.task_id);
    const a = parseJson(row.admission);
    requireThat(
      row.state ===
        { execution: 'running', verification: 'verifying', review: 'reviewing' }[r.data.phase],
      'task stopped or phase changed'
    );
    requireThat(
      a.receiptDigest === r.data.receiptDigest && a.baseCommit === r.data.baseCommit,
      'run authority changed'
    );
    assertCandidate(a, r.data.candidateCommit);
    return row;
  }
  function activeCustody() {
    return db
      .prepare(
        "SELECT 1 FROM fixture_runs WHERE state='active' UNION SELECT 1 FROM fixture_attempts WHERE state IN ('prepared','running') LIMIT 1"
      )
      .get();
  }
  function validate(c) {
    fixtureCommand(c);
    requireThat(c.repositoryIdentity === identity, 'fixture repository mismatch');
  }
  function withCommand(input, fn) {
    const c = parseJson(JSON.stringify(input));
    validate(c);
    const hash = digest(canonical(c));
    return transaction(() => {
      const prior = db.prepare('SELECT * FROM commands WHERE key=?').get(c.idempotencyKey);
      if (prior) {
        requireThat(prior.digest === hash, 'idempotency key conflict');
        return { ...parseJson(prior.result), replay: true };
      }
      const row = task(c.payload.taskId);
      requireThat(row && row.revision === c.expectedRevision, 'fixture revision conflict');
      const result = fn(c, row);
      db.prepare('INSERT INTO commands VALUES (?,?,?)').run(
        c.idempotencyKey,
        hash,
        JSON.stringify({ runId: result.runId })
      );
      return result;
    });
  }
  return {
    hasCustody: (id) =>
      db.prepare('PRAGMA user_version').get().user_version === 2 &&
      !!db.prepare("SELECT 1 FROM fixture_runs WHERE task_id=? AND state='active'").get(id),
    start(input) {
      return withCommand(input, (c, row) => {
        requireThat(c.command !== 'recover-fixture', 'wrong fixture operation');
        requireThat(!activeCustody(), 'unfinished fixture custody');
        const a = parseJson(row.admission);
        let r;
        if (c.command === 'run-fixture') {
          requireThat(row.state === 'admitted', 'fixture requires admitted task');
          requireThat(!run(c.payload.runId), 'run identity already exists');
          assertCandidate(a, c.payload.candidateCommit);
          r = {
            id: c.payload.runId,
            task_id: row.id,
            state: 'active',
            data: {
              phase: 'execution',
              receiptDigest: a.receiptDigest,
              baseCommit: a.baseCommit,
              candidateCommit: c.payload.candidateCommit,
              phases: c.payload.phases,
              requestDigest: digest(canonical(c)),
              startedAt: new Date().toISOString(),
            },
          };
          db.prepare('INSERT INTO fixture_runs VALUES (?,?,?,?)').run(
            r.id,
            r.task_id,
            r.state,
            JSON.stringify(r.data)
          );
        } else {
          r = run(c.payload.runId);
          requireThat(
            r && r.task_id === row.id && r.state === 'blocked' && row.state === 'blocked',
            'fixture resume requires blocked run'
          );
          requireThat(
            a.receiptDigest === r.data.receiptDigest && a.baseCommit === r.data.baseCommit,
            'resume authority changed'
          );
          assertCandidate(a, r.data.candidateCommit);
          r.state = 'active';
        }
        r.data.supervisorPid = process.pid;
        r.data.token = randomUUID();
        saveRun(r);
        updateTask(
          row,
          { execution: 'running', verification: 'verifying', review: 'reviewing' }[r.data.phase],
          'fixture.started',
          { runId: r.id, evidenceClass: 'fixture-only', phase: r.data.phase }
        );
        return { runId: r.id, token: r.data.token, replay: false };
      });
    },
    prepare(id, token, adapterDigest) {
      return transaction(() => {
        const r = run(id);
        owned(r, token);
        hex(adapterDigest);
        requireThat(
          !r.data.adapterDigest || r.data.adapterDigest === adapterDigest,
          'fixture adapter revision changed'
        );
        r.data.adapterDigest = adapterDigest;
        saveRun(r);
        const row = checkRun(r);
        requireThat(
          !db
            .prepare("SELECT 1 FROM fixture_attempts WHERE state IN ('prepared','running') LIMIT 1")
            .get(),
          'unfinished attempt custody'
        );
        const count = db
          .prepare('SELECT COUNT(*) AS n FROM fixture_attempts WHERE task_id=? AND phase=?')
          .get(row.id, r.data.phase).n;
        requireThat(
          count < parseJson(row.admission).resourceEnvelope.maximumPhaseAttempts,
          'fixture phase attempt limit'
        );
        const attemptId = randomUUID();
        const request = {
          schemaVersion: 1,
          taskId: row.id,
          runId: id,
          attemptId,
          generation: count + 1,
          phase: r.data.phase,
          receiptDigest: r.data.receiptDigest,
          candidateCommit: r.data.candidateCommit,
          adapterDigest,
          behaviour: r.data.phases[r.data.phase],
        };
        request.requestDigest = digest(canonical(request));
        const a = {
          id: attemptId,
          run_id: id,
          task_id: row.id,
          phase: r.data.phase,
          generation: count + 1,
          state: 'prepared',
          data: { request, childPid: null, preparedAt: new Date().toISOString() },
        };
        db.prepare('INSERT INTO fixture_attempts VALUES (?,?,?,?,?,?,?)').run(
          a.id,
          id,
          row.id,
          a.phase,
          a.generation,
          a.state,
          JSON.stringify(a.data)
        );
        updateTask(row, row.state, 'fixture.attempt.prepared', {
          runId: id,
          attemptId,
          phase: a.phase,
          evidenceClass: 'fixture-only',
        });
        return { id: a.id, request };
      });
    },
    child(id, token, pid) {
      return transaction(() => {
        const a = decode(db.prepare('SELECT * FROM fixture_attempts WHERE id=?').get(id));
        requireThat(a && a.state === 'prepared', 'attempt already released');
        const r = run(a.run_id);
        owned(r, token);
        const row = checkRun(r);
        requireThat(Number.isSafeInteger(pid) && pid > 0, 'invalid child PID');
        a.state = 'running';
        a.data.childPid = pid;
        saveAttempt(a);
        updateTask(row, row.state, 'fixture.attempt.released', {
          runId: r.id,
          attemptId: id,
          evidenceClass: 'fixture-only',
        });
      });
    },
    check(id, token) {
      const r = run(id);
      owned(r, token);
      checkRun(r);
    },
    finish(id, token, completion) {
      return transaction(() => {
        const a = decode(db.prepare('SELECT * FROM fixture_attempts WHERE id=?').get(id));
        requireThat(a && ['prepared', 'running'].includes(a.state), 'attempt already finished');
        const r = run(a.run_id);
        owned(r, token);
        record(
          completion,
          ['outputDigest', 'outputBytes', 'childClosed'],
          ['result', 'failureReason']
        );
        if (Object.hasOwn(completion, 'failureReason')) text(completion.failureReason);
        requireThat(completion.childClosed === true, 'child custody not closed');
        hex(completion.outputDigest);
        requireThat(
          Number.isSafeInteger(completion.outputBytes) && completion.outputBytes >= 0,
          'invalid output count'
        );
        const row = task(a.task_id);
        let reason = completion.failureReason ?? null;
        let result = null;
        try {
          checkRun(r);
          if (!reason) {
            result = fixtureResult(completion.result, a.data.request);
            if (result.outcome !== 'passed') reason = 'fixture reported failure';
          }
        } catch {
          reason = 'fixture authority or result refused';
        }
        a.state = row.state === 'cancelled' ? 'cancelled' : reason ? 'failed' : 'passed';
        a.data = {
          ...a.data,
          outputDigest: completion.outputDigest,
          outputBytes: completion.outputBytes,
          result,
          reason,
          closedAt: new Date().toISOString(),
        };
        saveAttempt(a);
        let state;
        if (a.state === 'passed') {
          const next = fixturePhases[fixturePhases.indexOf(a.phase) + 1];
          if (next) {
            r.data.phase = next;
            state = { verification: 'verifying', review: 'reviewing' }[next];
          } else {
            r.state = 'completed';
            state = 'fixture-ready';
          }
        } else {
          r.state = row.state === 'cancelled' ? 'cancelled' : 'blocked';
          state = r.state;
          r.data.reason = reason ?? 'task cancelled';
        }
        saveRun(r);
        updateTask(row, state, 'fixture.attempt.closed', {
          runId: r.id,
          attemptId: id,
          phase: a.phase,
          outcome: a.state,
          reason,
          evidenceClass: 'fixture-only',
          continuation:
            state === 'blocked'
              ? 'explicit resume or owner reconciliation'
              : 'no delivery promotion',
        });
      });
    },
    stop(id, token, reason) {
      return transaction(() => {
        const r = run(id);
        owned(r, token);
        requireThat(
          !attempts(id).some((a) => ['prepared', 'running'].includes(a.state)),
          'unfinished child custody'
        );
        const row = task(r.task_id);
        r.state = row.state === 'cancelled' ? 'cancelled' : 'blocked';
        r.data.reason = reason;
        saveRun(r);
        updateTask(row, r.state, 'fixture.stopped', {
          runId: id,
          reason,
          evidenceClass: 'fixture-only',
          continuation: 'explicit resume or reconcile',
        });
      });
    },
    recover(input) {
      return withCommand(input, (c, row) => {
        requireThat(c.command === 'recover-fixture', 'wrong recovery operation');
        const r = run(c.payload.runId);
        requireThat(r && r.task_id === row.id && r.state === 'active', 'no active fixture custody');
        requireThat(processAbsent(r.data.supervisorPid), 'supervisor custody alive or unknown');
        const pending = attempts(r.id).filter((a) => ['prepared', 'running'].includes(a.state));
        for (const a of pending)
          requireThat(
            a.data.childPid === null || processAbsent(a.data.childPid),
            'child custody alive or unknown'
          );
        for (const a of pending) {
          a.state = 'interrupted';
          a.data.closedAt = new Date().toISOString();
          a.data.reason = 'supervisor interrupted';
          saveAttempt(a);
        }
        r.state = row.state === 'cancelled' ? 'cancelled' : 'blocked';
        r.data.reason = 'supervisor interrupted';
        saveRun(r);
        updateTask(row, r.state, 'fixture.recovered', {
          runId: r.id,
          reason: r.data.reason,
          evidenceClass: 'fixture-only',
          continuation: 'explicit resume or reconcile',
        });
        return { runId: r.id };
      });
    },
    view(taskId) {
      if (db.prepare('PRAGMA user_version').get().user_version !== 2) return null;
      const r = decode(
        db
          .prepare('SELECT * FROM fixture_runs WHERE task_id=? ORDER BY rowid DESC LIMIT 1')
          .get(taskId)
      );
      if (!r) return null;
      return {
        runId: r.id,
        state: r.state,
        phase: r.data.phase,
        candidateCommit: r.data.candidateCommit,
        receiptDigest: r.data.receiptDigest,
        evidenceClass: 'fixture-only',
        supervisorPid: r.data.supervisorPid,
        reason: r.data.reason ?? null,
        attempts: attempts(r.id).map((a) => ({
          attemptId: a.id,
          phase: a.phase,
          generation: a.generation,
          state: a.state,
          childPid: a.data.childPid,
          outputDigest: a.data.outputDigest ?? null,
          outputBytes: a.data.outputBytes ?? null,
          reason: a.data.reason ?? null,
        })),
      };
    },
  };
}
