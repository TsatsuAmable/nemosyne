import { fixture } from './helpers.mjs';
import { openStore } from '../store.mjs';
export function runnerFixture(t) {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  f.task.allowedActions.push('review');
  f.task.receiptDigest = s.applyCommand(
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  ).receiptDigest;
  s.applyCommand(f.envelope('admit', f.task));
  const request = (
    command = 'run-fixture',
    runId = 'run',
    phases = { execution: 'success', verification: 'success', review: 'success' }
  ) =>
    f.envelope(
      command,
      command === 'run-fixture'
        ? { taskId: 'task', runId, candidateCommit: f.task.baseCommit, phases }
        : { taskId: 'task', runId },
      s.getTask('task').revision
    );
  return { ...f, s, request };
}
export function fixtureResult(a, outcome = 'passed') {
  const {
    taskId,
    runId,
    attemptId,
    generation,
    phase,
    receiptDigest,
    candidateCommit,
    requestDigest,
    adapterDigest,
  } = a.request;
  return {
    schemaVersion: 1,
    evidenceClass: 'fixture-only',
    taskId,
    runId,
    attemptId,
    generation,
    phase,
    receiptDigest,
    candidateCommit,
    requestDigest,
    adapterDigest,
    outcome,
  };
}
