import test from 'node:test';
import assert from 'node:assert/strict';
import { runnerFixture } from './fixture-helpers.mjs';
import { runFixture } from '../runner.mjs';
test('actual bundled workers independently execute/verify/review in a minimal environment', async (t) => {
  const f = runnerFixture(t);
  const old = process.env.NEMOSYNE_PRIVATE_TEST_SENTINEL;
  process.env.NEMOSYNE_PRIVATE_TEST_SENTINEL = 'private';
  t.after(() => {
    if (old === undefined) delete process.env.NEMOSYNE_PRIVATE_TEST_SENTINEL;
    else process.env.NEMOSYNE_PRIVATE_TEST_SENTINEL = old;
  });
  const result = await runFixture({ ...f.options, store: f.s, envelope: f.request() });
  assert.equal(result.task.storedState, 'fixture-ready');
  assert.deepEqual(
    result.task.fixtureRun.attempts.map((a) => a.phase),
    ['execution', 'verification', 'review']
  );
  assert.equal(result.task.evidence.state, 'unverified');
});
test('worker success cannot bypass a separately failing verification fixture', async (t) => {
  const f = runnerFixture(t);
  const r = await runFixture({
    ...f.options,
    store: f.s,
    envelope: f.request('run-fixture', 'run', {
      execution: 'success',
      verification: 'fail',
      review: 'success',
    }),
  });
  assert.equal(r.task.storedState, 'blocked');
  assert.deepEqual(
    r.task.fixtureRun.attempts.map((a) => a.state),
    ['passed', 'failed']
  );
});
for (const behaviour of ['malformed', 'wrong-identity', 'hang', 'oversized', 'ignore-term'])
  test(`real child ${behaviour} refuses and releases only closed custody`, async (t) => {
    const f = runnerFixture(t);
    const r = await runFixture({
      ...f.options,
      store: f.s,
      envelope: f.request('run-fixture', 'run', {
        execution: behaviour,
        verification: 'success',
        review: 'success',
      }),
    });
    assert.equal(r.task.storedState, 'blocked');
    assert.equal(r.task.fixtureRun.attempts.length, 1);
    assert.equal(r.task.fixtureRun.attempts[0].state, 'failed');
  });
test('abort terminates current child and does not dispatch later phases', async (t) => {
  const f = runnerFixture(t);
  const controller = new AbortController();

  const pending = runFixture({
    ...f.options,
    store: f.s,
    envelope: f.request('run-fixture', 'run', {
      execution: 'delayed-success',
      verification: 'success',
      review: 'success',
    }),
    signal: controller.signal,
  });
  controller.abort();
  const r = await pending;
  assert.equal(r.task.storedState, 'blocked');
  assert.equal(r.task.fixtureRun.attempts.length, 1);
});
