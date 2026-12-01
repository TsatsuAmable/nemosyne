import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fixture } from './helpers.mjs';
import { openStore } from '../store.mjs';
function admitted(t) {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  const r = s.applyCommand(f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) }));
  f.task.receiptDigest = r.receiptDigest;
  s.applyCommand(f.envelope('admit', f.task));
  return { ...f, s };
}
test('real SQLite reopen, exact replay, changed-key refusal and CAS preserve one event', (t) => {
  const f = admitted(t);
  const cmd = f.envelope(
    'block',
    { taskId: 'task', reason: 'needs evidence', continuation: 'owner acquires evidence' },
    1
  );
  const result = f.s.applyCommand(cmd);
  assert.deepEqual(f.s.applyCommand(cmd), result);
  assert.throws(
    () => f.s.applyCommand({ ...cmd, payload: { ...cmd.payload, reason: 'different' } }),
    /idempotency/
  );
  assert.throws(
    () => f.s.applyCommand(f.envelope('cancel', { taskId: 'task', reason: 'cancel' }, 1)),
    /revision/
  );
  f.s.close();
  const reopened = openStore(f.options);
  t.after(() => reopened.close());
  assert.equal(reopened.getTask('task').revision, 2);
  assert.equal(reopened.events('task').length, 2);
});
test('source drift blocks status without changing custody and requires explicit current successor', (t) => {
  const f = admitted(t);
  writeFileSync(join(f.root, 'spec.md'), 'changed\n');
  const view = f.s.getTask('task');
  assert.equal(view.effectiveAuthorization, 'stale');
  assert.equal(view.effectiveState, 'blocked');
  assert.equal(view.storedState, 'admitted');
  assert.equal(view.admission.owner, 'owner');
  assert.throws(
    () =>
      f.s.applyCommand(
        f.envelope(
          'readmit',
          { taskId: 'task', receiptDigest: f.task.receiptDigest, baseCommit: f.task.baseCommit },
          1
        )
      ),
    /source/
  );
  f.git('add', '.');
  f.git('commit', '-qm', 'amend');
  const receipt = structuredClone(f.receipt);
  receipt.contractSource.commit = f.git('rev-parse', 'HEAD');
  receipt.contractSource.sha256 =
    '7f8b1dfc466b6249e6f2f5d7633b2094f5e9f56eae9c7722717330c28e7762b4';
  // Compute actual amended bytes, rather than trusting narrative acceptance.
  receipt.contractSource.sha256 = f.git('hash-object', 'spec.md'); // wrong algorithm must refuse
  assert.throws(() =>
    f.s.applyCommand(f.envelope('record-spec', { receiptBytes: JSON.stringify(receipt) }))
  );
});
test('reject missing/draft/outcome-only receipts, unknown events and terminal resurrection', (t) => {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  assert.throws(() => s.applyCommand(f.envelope('admit', f.task)), /receipt/);
  assert.throws(() =>
    s.applyCommand(
      f.envelope('record-spec', {
        receiptBytes: JSON.stringify({ ...f.receipt, decision: 'draft' }),
      })
    )
  );
  const r = s.applyCommand(
    f.envelope('record-spec', {
      receiptBytes: JSON.stringify({ ...f.receipt, contractKind: 'outcome' }),
    })
  );
  f.task.receiptDigest = r.receiptDigest;
  assert.throws(() => s.applyCommand(f.envelope('admit', f.task)), /implementation/);
  f.task.taskKind = 'specification';
  s.applyCommand(f.envelope('admit', f.task));
  for (const command of ['run', 'delivered', 'append-event'])
    assert.throws(() => s.applyCommand(f.envelope(command, { taskId: 'task' }, 1)));
  s.applyCommand(f.envelope('cancel', { taskId: 'task', reason: 'stop' }, 1));
  assert.throws(
    () =>
      s.applyCommand(f.envelope('block', { taskId: 'task', reason: 'no', continuation: 'no' }, 2)),
    /terminal/
  );
});
test('event insertion failure rolls back state and idempotency', (t) => {
  const f = admitted(t);
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  db.exec(
    "CREATE TRIGGER fail_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT, 'injected failure'); END"
  );
  const cmd = f.envelope('block', { taskId: 'task', reason: 'test', continuation: 'retry' }, 1);
  assert.throws(() => f.s.applyCommand(cmd), /injected failure/);
  assert.equal(f.s.getTask('task').revision, 1);
  db.exec('DROP TRIGGER fail_event');
  db.close();
  assert.equal(f.s.applyCommand(cmd).revision, 2);
});
test('wrong repository and unsupported schema refuse existing state', (t) => {
  const f = admitted(t);
  assert.throws(() => openStore({ ...f.options, repositoryIdentity: 'other' }), /repository/);
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  db.exec('PRAGMA user_version=99');
  db.close();
  assert.throws(() => openStore(f.options), /schema/);
});
