import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture, sha } from './helpers.mjs';
const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
function client(f) {
  const flags = [
    '--repository-root',
    f.root,
    '--repository-identity',
    f.options.repositoryIdentity,
    '--state-dir',
    f.options.stateDir,
  ];
  const call = (command, input, extra = []) => {
    const file = join(f.dir, `input-${Date.now()}-${Math.random()}.json`);
    if (input !== undefined) writeFileSync(file, JSON.stringify(input, null, 2));
    return spawnSync(
      process.execPath,
      [cli, command, ...flags, ...(input === undefined ? [] : ['--input', file]), ...extra],
      { encoding: 'utf8' }
    );
  };
  return { call, flags };
}
test('real CLI init/admit/stale reopen/readmit preserves history and truthful evidence', (t) => {
  const f = fixture(t);
  const { call } = client(f);
  let r = call('init');
  assert.equal(r.status, 0, r.stderr);
  r = call(
    'record-spec',
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt, null, 2) })
  );
  assert.equal(r.status, 0, r.stderr);
  f.task.receiptDigest = JSON.parse(r.stdout).receiptDigest;
  assert.equal(call('admit', f.envelope('admit', f.task)).status, 0);
  let view = JSON.parse(call('status').stdout)[0];
  assert.equal(view.effectiveState, 'admitted');
  assert.equal(view.evidence.state, 'unverified');
  const human = call('status', undefined, ['--format', 'human']);
  assert.match(human.stdout, /admitted/);
  assert.match(human.stdout, /unverified/);
  assert.equal(
    JSON.parse(call('context', { taskId: 'task', selectedSkillNames: ['reviewer'] }).stdout)
      .decision,
    'ready'
  );
  writeFileSync(join(f.root, 'spec.md'), 'Amended accepted behavior\n');
  view = JSON.parse(call('status').stdout)[0];
  assert.equal(view.effectiveAuthorization, 'stale');
  assert.equal(view.storedState, 'admitted');
  assert.equal(view.revision, 1);
  assert.notEqual(
    call(
      'readmit',
      f.envelope(
        'readmit',
        { taskId: 'task', receiptDigest: f.task.receiptDigest, baseCommit: f.task.baseCommit },
        1
      )
    ).status,
    0
  );
  f.git('add', '.');
  f.git('commit', '-qm', 'amend');
  const receipt = structuredClone(f.receipt);
  receipt.contractSource.commit = f.git('rev-parse', 'HEAD');
  receipt.contractSource.sha256 = sha('Amended accepted behavior\n');
  r = call('record-spec', f.envelope('record-spec', { receiptBytes: JSON.stringify(receipt) }));
  assert.equal(r.status, 0, r.stderr);
  r = call(
    'readmit',
    f.envelope(
      'readmit',
      {
        taskId: 'task',
        receiptDigest: JSON.parse(r.stdout).receiptDigest,
        baseCommit: receipt.contractSource.commit,
      },
      1
    )
  );
  assert.equal(r.status, 0, r.stderr);
  view = JSON.parse(call('status').stdout)[0];
  assert.equal(view.effectiveState, 'admitted');
  assert.equal(view.admission.owner, f.task.owner);
  assert.deepEqual(view.admission.allowedPaths, f.task.allowedPaths);
  assert.equal(view.detail.previousReceiptDigest, f.task.receiptDigest);
  assert.equal(
    call(
      'block',
      f.envelope(
        'block',
        { taskId: 'task', reason: 'missing evidence', continuation: 'acquire it' },
        2
      )
    ).status,
    0
  );
  assert.equal(
    call('cancel', f.envelope('cancel', { taskId: 'task', reason: 'owner cancelled' }, 3)).status,
    0
  );
  assert.equal(JSON.parse(call('status').stdout)[0].storedState, 'cancelled');
  for (const cmd of ['run', 'delivered', 'append-event']) assert.notEqual(call(cmd, {}).status, 0);
  assert.notEqual(call('admit', { arbitrary: 'malformed' }).status, 0);
  assert.equal(JSON.parse(call('status').stdout)[0].revision, 4);
});
test('two real processes competing for a revision yield one successful state event', async (t) => {
  const f = fixture(t);
  const { call, flags } = client(f);
  assert.equal(call('init').status, 0);
  const r = call(
    'record-spec',
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  );
  f.task.receiptDigest = JSON.parse(r.stdout).receiptDigest;
  assert.equal(call('admit', f.envelope('admit', f.task)).status, 0);
  const paths = [0, 1].map((n) => {
    const path = join(f.dir, `race-${n}.json`);
    writeFileSync(
      path,
      JSON.stringify(
        f.envelope('block', { taskId: 'task', reason: `racer-${n}`, continuation: 'review' }, 1)
      )
    );
    return path;
  });
  const results = await Promise.all(
    paths.map(
      (path) =>
        new Promise((resolve, reject) => {
          const p = spawn(process.execPath, [cli, 'block', ...flags, '--input', path], {
            stdio: 'ignore',
          });
          p.on('error', reject);
          p.on('close', resolve);
        })
    )
  );
  assert.deepEqual(results.sort(), [0, 1]);
  assert.equal(JSON.parse(call('status').stdout)[0].revision, 2);
});

test('CLI refuses ambiguous acceptance and never echoes rejected values', (t) => {
  const f = fixture(t);
  const { call, flags } = client(f);
  assert.equal(call('init').status, 0);
  let r = call(
    'record-spec',
    f.envelope('record-spec', {
      receiptBytes: JSON.stringify({ ...f.receipt, decision: 'PRIVATE_INPUT_SENTINEL' }),
    })
  );
  assert.notEqual(r.status, 0);
  assert.equal(r.stderr.includes('PRIVATE_INPUT_SENTINEL'), false);
  const ambiguous = JSON.stringify(f.receipt).replace(
    '"decision":"accepted"',
    '"decision":"rejected","decision":"accepted"'
  );
  r = call('record-spec', f.envelope('record-spec', { receiptBytes: ambiguous }));
  assert.notEqual(r.status, 0);
  const path = join(f.dir, 'duplicate-envelope.json');
  const envelope = JSON.stringify(
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  ).replace('"schemaVersion":1', '"schemaVersion":99,"schemaVersion":1');
  writeFileSync(path, envelope);
  r = spawnSync(process.execPath, [cli, 'record-spec', ...flags, '--input', path], {
    encoding: 'utf8',
  });
  assert.notEqual(r.status, 0);
  assert.deepEqual(JSON.parse(call('status').stdout), []);
});

test('actual route CLI refuses ambiguous policy without changing task state', (t) => {
  const f = fixture(t);
  const { call } = client(f);
  assert.equal(call('init').status, 0);
  const recorded = call(
    'record-spec',
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  );
  f.task.receiptDigest = JSON.parse(recorded.stdout).receiptDigest;
  assert.equal(call('admit', f.envelope('admit', f.task)).status, 0);
  const route = {
    routeId: 'local',
    taskClasses: ['coding'],
    provider: 'fixture',
    model: 'fixture',
    configurationDigest: sha('config'),
    capabilities: ['code'],
    dataDestinations: ['local'],
    resourceClass: 'local',
    escalationFrom: [],
  };
  const policy = { schemaVersion: 1, authorityReference: 'owner:fixture', routes: [route] };
  const { resourceClass, escalationFrom, ...q } = route;
  const qualification = {
    schemaVersion: 1,
    decision: 'qualified',
    ...q,
    authorityReference: 'owner:fixture',
    evidenceRefs: ['fixture:qualification'],
  };
  const persist = (path, bytes) => {
    writeFileSync(join(f.root, path), bytes);
    f.git('add', path);
    f.git('commit', '-qm', path);
    return { ...f.source, commit: f.git('rev-parse', 'HEAD'), path, sha256: sha(bytes) };
  };
  const input = {
    taskId: 'task',
    policySource: persist('policy.json', JSON.stringify(policy)),
    qualificationSource: persist('qualification.json', JSON.stringify(qualification)),
    request: { routeId: 'local', dataDestination: 'local', allowanceState: 'not-applicable' },
  };
  let result = call('assess-route', input);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).decision, 'eligible');
  input.policySource = persist(
    'policy.json',
    JSON.stringify(policy).replace(
      '"provider":"fixture"',
      '"provider":"untrusted","prov\\u0069der":"fixture"'
    )
  );
  result = call('assess-route', input);
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).decision, 'blocked');
  input.policySource = persist('policy.json', JSON.stringify(policy));
  input.qualificationSource = persist(
    'qualification.json',
    JSON.stringify(qualification).replace(
      '"decision":"qualified"',
      '"decision":"rejected","decision":"qualified"'
    )
  );
  assert.equal(JSON.parse(call('assess-route', input).stdout).decision, 'blocked');
  assert.equal(JSON.parse(call('status').stdout)[0].revision, 1);
});
