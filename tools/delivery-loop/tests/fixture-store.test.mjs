import test from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { fixture, sha } from './helpers.mjs';
import { openStore } from '../store.mjs';
import { runnerFixture, fixtureResult } from './fixture-helpers.mjs';
test('fixture store advances closed phases atomically without evidence promotion or duplicate dispatch', (t) => {
  const f = runnerFixture(t);
  const cmd = f.request();
  const start = f.s.fixture.start(cmd);
  assert.equal(f.s.fixture.start(cmd).replay, true);
  assert.throws(
    () => f.s.fixture.start({ ...cmd, payload: { ...cmd.payload, runId: 'different' } }),
    /idempotency/
  );
  for (const phase of ['execution', 'verification', 'review']) {
    const a = f.s.fixture.prepare(start.runId, start.token, sha('worker'));
    assert.equal(a.request.phase, phase);
    f.s.fixture.child(a.id, start.token, process.pid);
    const result = {
      result: fixtureResult(a),
      outputDigest: sha('output'),
      outputBytes: 20,
      childClosed: true,
    };
    f.s.fixture.finish(a.id, start.token, result);
    assert.throws(() => f.s.fixture.finish(a.id, start.token, result));
  }
  const task = f.s.getTask('task');
  assert.equal(task.storedState, 'fixture-ready');
  assert.equal(task.evidence.state, 'unverified');
  assert.equal(task.fixtureRun.evidenceClass, 'fixture-only');
  assert.equal(task.fixtureRun.attempts.length, 3);
  assert.equal(Object.hasOwn(task.fixtureRun, 'token'), false);
  assert.throws(() => f.s.fixture.start(f.request('run-fixture', 'another')));
});
test('unfinished process custody excludes another supervisor and core readmit even after cancellation', (t) => {
  const f = runnerFixture(t);
  const start = f.s.fixture.start(f.request());
  const a = f.s.fixture.prepare(start.runId, start.token, sha('worker'));
  assert.throws(() => f.s.fixture.start(f.request('run-fixture', 'another')));
  assert.throws(() => f.s.fixture.prepare(start.runId, start.token, sha('worker')));
  f.s.applyCommand(
    f.envelope(
      'block',
      { taskId: 'task', reason: 'owner stop', continuation: 'reconcile' },
      f.s.getTask('task').revision
    )
  );
  assert.throws(
    () =>
      f.s.applyCommand(
        f.envelope(
          'readmit',
          { taskId: 'task', receiptDigest: f.task.receiptDigest, baseCommit: f.task.baseCommit },
          f.s.getTask('task').revision
        )
      ),
    /custody/
  );
  assert.throws(() => f.s.fixture.child(a.id, start.token, process.pid));
});
test('v1 migration explicit and preserves history; unknown schemas refuse', (t) => {
  const f = runnerFixture(t);
  const request = f.request();
  f.s.close();
  const path = join(f.options.stateDir, 'delivery.sqlite');
  const db = new DatabaseSync(path);
  db.exec('DROP TABLE fixture_attempts; DROP TABLE fixture_runs; PRAGMA user_version=1');
  db.close();
  const old = openStore(f.options);
  assert.equal(old.getTask('task').revision, 1);
  assert.throws(() => old.fixture.start(request), /migrate/);
  old.close();
  const upgraded = openStore({ ...f.options, migrate: true });
  t.after(() => upgraded.close());
  assert.equal(upgraded.events('task').length, 1);
  assert.equal(upgraded.fixture.start(request).runId, 'run');
});
test('failed event write rolls back attempt and next phase state', (t) => {
  const f = runnerFixture(t);
  const start = f.s.fixture.start(f.request());
  const a = f.s.fixture.prepare(start.runId, start.token, sha('worker'));
  f.s.fixture.child(a.id, start.token, process.pid);
  const revision = f.s.getTask('task').revision;
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  db.exec(
    "CREATE TRIGGER fail_fixture_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT, 'injected fixture failure'); END"
  );
  assert.throws(
    () =>
      f.s.fixture.finish(a.id, start.token, {
        result: fixtureResult(a),
        outputDigest: sha('x'),
        outputBytes: 1,
        childClosed: true,
      }),
    /injected/
  );
  assert.equal(f.s.getTask('task').revision, revision);
  assert.equal(f.s.getTask('task').fixtureRun.attempts[0].state, 'running');
  db.close();
});
test('forged results and explicit retry obey cumulative generation allowance', (t) => {
  const f = runnerFixture(t);
  let start = f.s.fixture.start(f.request());
  for (let i = 0; i < 2; i++) {
    const a = f.s.fixture.prepare(start.runId, start.token, sha('worker'));
    f.s.fixture.child(a.id, start.token, process.pid);
    f.s.fixture.finish(a.id, start.token, {
      result: { ...fixtureResult(a), generation: 999 },
      outputDigest: sha('x'),
      outputBytes: 1,
      childClosed: true,
    });
    assert.equal(f.s.getTask('task').storedState, 'blocked');
    start = f.s.fixture.start(f.request('resume-fixture'));
  }
  assert.throws(() => f.s.fixture.prepare(start.runId, start.token, sha('worker')), /attempt/);
});

test('cancellation between a passed result and completion transaction cannot promote', (t) => {
  const f = runnerFixture(t);
  const start = f.s.fixture.start(f.request());
  const a = f.s.fixture.prepare(start.runId, start.token, sha('worker'));
  f.s.fixture.child(a.id, start.token, process.pid);
  f.s.applyCommand(
    f.envelope(
      'cancel',
      { taskId: 'task', reason: 'owner cancellation' },
      f.s.getTask('task').revision
    )
  );
  f.s.fixture.finish(a.id, start.token, {
    result: fixtureResult(a),
    outputDigest: sha('passed'),
    outputBytes: 20,
    childClosed: true,
  });
  assert.equal(f.s.getTask('task').storedState, 'cancelled');
  assert.equal(f.s.getTask('task').fixtureRun.attempts[0].state, 'cancelled');
  assert.equal(f.s.getTask('task').fixtureRun.attempts.length, 1);
});
test('attempt limits cannot reset with a new run ID', (t) => {
  const f = runnerFixture(t);
  const start = f.s.fixture.start(f.request());
  for (let i = 0; i < 2; i++) {
    const current = i ? f.s.fixture.start(f.request('resume-fixture')) : start;
    const a = f.s.fixture.prepare('run', current.token, sha('worker'));
    f.s.fixture.child(a.id, current.token, process.pid);
    f.s.fixture.finish(a.id, current.token, {
      result: fixtureResult(a, 'failed'),
      outputDigest: sha('failed'),
      outputBytes: 20,
      childClosed: true,
    });
  }
  f.s.applyCommand(
    f.envelope(
      'readmit',
      { taskId: 'task', receiptDigest: f.task.receiptDigest, baseCommit: f.task.baseCommit },
      f.s.getTask('task').revision
    )
  );
  const newRun = f.s.fixture.start(f.request('run-fixture', 'new-run'));
  assert.throws(() => f.s.fixture.prepare('new-run', newRun.token, sha('worker')), /attempt/);
});

test('failed explicit migration rolls back DDL and retains all core history', (t) => {
  const f = runnerFixture(t);
  f.s.close();
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  db.exec(
    'DROP TABLE fixture_attempts;DROP TABLE fixture_runs;CREATE TABLE fixture_attempts(incompatible TEXT);PRAGMA user_version=1'
  );
  db.close();
  assert.throws(() => openStore({ ...f.options, migrate: true }), /already exists/);
  const inspect = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  assert.equal(inspect.prepare('PRAGMA user_version').get().user_version, 1);
  assert.equal(
    inspect.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='fixture_runs'").get().n,
    0
  );
  assert.equal(inspect.prepare('SELECT revision FROM tasks WHERE id=?').get('task').revision, 1);
  inspect.close();
});
test('recovery refuses a living child even after supervisor absence is established', (t) => {
  const f = runnerFixture(t);
  const start = f.s.fixture.start(f.request());
  const a = f.s.fixture.prepare('run', start.token, sha('worker'));
  f.s.fixture.child(a.id, start.token, process.pid);
  const dead = spawnSync(process.execPath, ['-e', 'process.exit(0)']);
  assert.equal(dead.status, 0);
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  const row = db.prepare('SELECT data FROM fixture_runs WHERE id=?').get('run');
  const data = JSON.parse(row.data);
  data.supervisorPid = dead.pid;
  db.prepare('UPDATE fixture_runs SET data=? WHERE id=?').run(JSON.stringify(data), 'run');
  db.close();
  assert.throws(() => f.s.fixture.recover(f.request('recover-fixture')), /child custody/);
  assert.equal(f.s.getTask('task').fixtureRun.state, 'active');
  assert.equal(f.s.getTask('task').fixtureRun.attempts[0].state, 'running');
});
test('one local store excludes a second admitted task from simultaneous dispatch', (t) => {
  const f = runnerFixture(t);
  f.s.fixture.start(f.request());
  const second = structuredClone(f.task);
  second.taskId = 'task-two';
  second.resourceEnvelope.accountingObservation.taskId = 'task-two';
  f.s.applyCommand(f.envelope('admit', second));
  const request = f.envelope(
    'run-fixture',
    {
      taskId: 'task-two',
      runId: 'another',
      candidateCommit: second.baseCommit,
      phases: { execution: 'success', verification: 'success', review: 'success' },
    },
    1
  );
  assert.throws(() => f.s.fixture.start(request), /custody/);
  assert.equal(f.s.getTask('task-two').storedState, 'admitted');
});
