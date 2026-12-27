import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { runnerFixture } from './fixture-helpers.mjs';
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
  let n = 0;
  const args = (command, input) => {
    const file = join(f.dir, `cli-input-${++n}.json`);
    if (input !== undefined) writeFileSync(file, JSON.stringify(input));
    return [cli, command, ...flags, ...(input !== undefined ? ['--input', file] : [])];
  };
  const call = (command, input) =>
    spawnSync(process.execPath, args(command, input), { encoding: 'utf8' });
  const launch = (command, input) => {
    const child = spawn(process.execPath, args(command, input), {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '';
    child.stdout.on('data', (c) => (stdout += c));
    child.stderr.on('data', (c) => (stderr += c));
    const completion = new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', (code) => resolve({ code, stdout, stderr }));
    });
    return { child, completion };
  };
  return { call, launch };
}
async function until(fn, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = fn();
    if (value) return value;
    await delay(30);
  }
  throw new Error('condition deadline exceeded');
}
const modes = (execution) => ({ execution, verification: 'success', review: 'success' });
test('real CLI fixture journey and duplicate start cannot launch another attempt', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const request = f.request();
  const r = c.call('run-fixture', request);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).task.storedState, 'fixture-ready');
  const replay = c.call('run-fixture', request);
  assert.equal(JSON.parse(replay.stdout).replay, true);
  assert.equal(f.s.getTask('task').fixtureRun.attempts.length, 3);
  assert.notEqual(
    c.call('run-fixture', {
      ...request,
      idempotencyKey: 'new',
      payload: { ...request.payload, command: 'touch secret' },
    }).status,
    0
  );
});
test('two actual supervisors: one owns the run, cancellation closes its child', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const running = c.launch('run-fixture', f.request('run-fixture', 'run', modes('hang')));
  t.after(() => running.child.kill('SIGKILL'));
  await until(() => f.s.getTask('task').fixtureRun?.attempts.some((a) => a.childPid));
  const other = c.call('run-fixture', f.request('run-fixture', 'other'));
  assert.notEqual(other.status, 0);
  const liveRecovery = c.call('recover-fixture', f.request('recover-fixture'));
  assert.notEqual(liveRecovery.status, 0);
  const cancel = f.envelope(
    'cancel',
    { taskId: 'task', reason: 'owner cancelled' },
    f.s.getTask('task').revision
  );
  assert.equal(c.call('cancel', cancel).status, 0);
  const result = await running.completion;
  assert.equal(result.code, 1);
  const task = f.s.getTask('task');
  assert.equal(task.storedState, 'cancelled');
  assert.equal(task.fixtureRun.state, 'cancelled');
  assert.equal(task.fixtureRun.attempts.length, 1);
});
test('killed supervisor cannot relaunch: explicit recovery and resume preserve generations', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const running = c.launch(
    'run-fixture',
    f.request('run-fixture', 'run', modes('delayed-success'))
  );
  t.after(() => running.child.kill('SIGKILL'));
  await until(() => f.s.getTask('task').fixtureRun?.attempts.some((a) => a.state === 'running'));
  running.child.kill('SIGKILL');
  await running.completion;
  assert.equal(f.s.getTask('task').fixtureRun.state, 'active');
  assert.notEqual(c.call('resume-fixture', f.request('resume-fixture')).status, 0);
  await until(() => c.call('recover-fixture', f.request('recover-fixture')).status === 0);
  assert.equal(f.s.getTask('task').storedState, 'blocked');
  const resumed = c.call('resume-fixture', f.request('resume-fixture'));
  assert.equal(resumed.status, 0, resumed.stderr);
  const task = f.s.getTask('task');
  assert.equal(task.storedState, 'fixture-ready');
  assert.deepEqual(
    task.fixtureRun.attempts.filter((a) => a.phase === 'execution').map((a) => a.generation),
    [1, 2]
  );
  assert.equal(task.fixtureRun.attempts[0].state, 'interrupted');
});
test('real CLI source drift/signal interrupts the child without dispatching verification', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const running = c.launch(
    'run-fixture',
    f.request('run-fixture', 'run', modes('delayed-success'))
  );
  t.after(() => running.child.kill('SIGKILL'));
  await until(() => f.s.getTask('task').fixtureRun?.attempts.some((a) => a.childPid));
  writeFileSync(join(f.root, 'spec.md'), 'stale');
  const r = await running.completion;
  assert.equal(r.code, 1);
  assert.equal(f.s.getTask('task').fixtureRun.attempts.length, 1);
  assert.equal(f.s.getTask('task').effectiveAuthorization, 'stale');
});
test('CLI SIGTERM follows supervised cleanup; out-of-scope candidate and dirty worktree refuse', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const running = c.launch(
    'run-fixture',
    f.request('run-fixture', 'run', modes('delayed-success'))
  );
  t.after(() => running.child.kill('SIGKILL'));
  await until(() => f.s.getTask('task').fixtureRun?.attempts.some((a) => a.childPid));
  running.child.kill('SIGTERM');
  await running.completion;
  assert.equal(f.s.getTask('task').storedState, 'blocked');
  assert.equal(f.s.getTask('task').fixtureRun.state, 'blocked');
  f.s.applyCommand(
    f.envelope(
      'readmit',
      { taskId: 'task', receiptDigest: f.task.receiptDigest, baseCommit: f.task.baseCommit },
      f.s.getTask('task').revision
    )
  );
  mkdirSync(join(f.root, 'src'));
  writeFileSync(join(f.root, 'src/forbidden.txt'), 'not authorised');
  const request = f.request('run-fixture', 'scope');
  assert.notEqual(c.call('run-fixture', request).status, 0);
  f.git('add', '.');
  f.git('commit', '-qm', 'out of scope');
  request.payload.candidateCommit = f.git('rev-parse', 'HEAD');
  request.idempotencyKey = 'scope-commit';
  assert.notEqual(c.call('run-fixture', request).status, 0);
});

test('crash in verification resumes verification only, preserving execution evidence', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const processRun = c.launch(
    'run-fixture',
    f.request('run-fixture', 'run', {
      execution: 'success',
      verification: 'delayed-success',
      review: 'success',
    })
  );
  t.after(() => processRun.child.kill('SIGKILL'));
  await until(() =>
    f.s
      .getTask('task')
      .fixtureRun?.attempts.some((a) => a.phase === 'verification' && a.state === 'running')
  );
  processRun.child.kill('SIGKILL');
  await processRun.completion;
  await until(() => c.call('recover-fixture', f.request('recover-fixture')).status === 0);
  const resumed = c.call('resume-fixture', f.request('resume-fixture'));
  assert.equal(resumed.status, 0, resumed.stderr);
  const attempts = f.s.getTask('task').fixtureRun.attempts;
  assert.deepEqual(
    attempts.map((a) => a.phase),
    ['execution', 'verification', 'verification', 'review']
  );
  assert.equal(attempts[0].state, 'passed');
});

test('actual HEAD drift with unchanged governing bytes stops the running fixture', async (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  const running = c.launch(
    'run-fixture',
    f.request('run-fixture', 'run', modes('delayed-success'))
  );
  t.after(() => running.child.kill('SIGKILL'));
  await until(() => f.s.getTask('task').fixtureRun?.attempts.some((a) => a.childPid));
  f.git('commit', '--allow-empty', '-qm', 'new candidate head');
  await running.completion;
  const task = f.s.getTask('task');
  assert.equal(task.effectiveAuthorization, 'current');
  assert.equal(task.storedState, 'blocked');
  assert.equal(task.fixtureRun.attempts.length, 1);
});
test('CLI migration is explicit, retains core records, then enables fixture operations', (t) => {
  const f = runnerFixture(t);
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  db.exec('DROP TABLE fixture_attempts;DROP TABLE fixture_runs;PRAGMA user_version=1');
  db.close();
  const c = client(f);
  assert.equal(JSON.parse(c.call('status').stdout)[0].revision, 1);
  assert.notEqual(c.call('run-fixture', f.request()).status, 0);
  assert.equal(c.call('migrate').status, 0);
  const run = c.call('run-fixture', f.request());
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).task.storedState, 'fixture-ready');
});

test('renaming a forbidden source into an allowed directory cannot hide its deletion', (t) => {
  const f = runnerFixture(t);
  const c = client(f);
  mkdirSync(join(f.root, 'tools'));
  renameSync(join(f.root, '.agents/skills/reviewer/SKILL.md'), join(f.root, 'tools/reviewer.md'));
  f.git('add', '.');
  f.git('commit', '-qm', 'rename from forbidden scope');
  const request = f.request();
  request.payload.candidateCommit = f.git('rev-parse', 'HEAD');
  const r = c.call('run-fixture', request);
  assert.notEqual(r.status, 0);
  assert.equal(f.s.getTask('task').storedState, 'admitted');
  assert.equal(f.s.getTask('task').fixtureRun, null);
});
