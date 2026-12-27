import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, symlinkSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fixture, sha } from './helpers.mjs';
import { openStore } from '../store.mjs';
import { admission, source, usage } from '../contracts.mjs';
import { observeSource } from '../sources.mjs';
test('invalid admission variants fail before mutation; unavailable usage remains unknown', (t) => {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  f.task.receiptDigest = s.applyCommand(
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  ).receiptDigest;
  for (const patch of [
    { schemaVersion: 2 },
    { taskClass: 'extraction' },
    { allowedPaths: ['../main'] },
    { allowedActions: ['deploy'] },
    { owner: '' },
    { acceptanceRefs: [] },
    { requiredCapabilities: [] },
    { extra: true },
    { baseCommit: 'main' },
    { resourceEnvelope: { ...f.task.resourceEnvelope, maximumPhaseAttempts: 0 } },
    { resourceEnvelope: { ...f.task.resourceEnvelope, deadlineAt: '2000-01-01T00:00:00Z' } },
  ]) {
    assert.throws(() => s.applyCommand(f.envelope('admit', { ...f.task, ...patch })));
    assert.equal(s.getTask('task'), null);
  }
  assert.equal(s.applyCommand(f.envelope('admit', f.task)).revision, 1);
  const db = new DatabaseSync(join(f.options.stateDir, 'delivery.sqlite'));
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM events WHERE kind='contract.recorded'").get().n,
    1
  );
  db.close();
  assert.equal(usage(f.usage).quantities, undefined);
  assert.throws(() =>
    admission({
      ...f.task,
      resourceEnvelope: { ...f.task.resourceEnvelope, deadlineAt: '2099-02-30T00:00:00Z' },
    })
  );
});
test('source identities reject traversal/symlink/foreign repository and Git replacements', (t) => {
  const f = fixture(t);
  for (const path of ['../spec.md', '/spec.md', 'a/../spec.md', 'a\\spec.md', './spec.md'])
    assert.throws(() => source({ ...f.source, path }));
  assert.equal(
    observeSource(f.root, f.options.repositoryIdentity, {
      ...f.source,
      repositoryIdentity: 'foreign',
    }).authorization,
    'unknown'
  );
  symlinkSync('spec.md', join(f.root, 'link.md'));
  f.git('add', 'link.md');
  f.git('commit', '-qm', 'link');
  const ref = {
    ...f.source,
    commit: f.git('rev-parse', 'HEAD'),
    path: 'link.md',
    sha256: sha('spec.md'),
  };
  assert.equal(observeSource(f.root, f.options.repositoryIdentity, ref).authorization, 'unknown');
  writeFileSync(join(f.root, 'spec.md'), 'forged\n');
  f.git('add', '.');
  f.git('commit', '-qm', 'replacement');
  const replacement = f.git('rev-parse', 'HEAD');
  f.git('replace', f.source.commit, replacement);
  assert.equal(
    observeSource(f.root, f.options.repositoryIdentity, f.source).observedCommitDigest,
    f.source.sha256
  );
});
test('readmit cannot widen owner/scope/class or substitute an unrelated contract', (t) => {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  f.task.receiptDigest = s.applyCommand(
    f.envelope('record-spec', { receiptBytes: JSON.stringify(f.receipt) })
  ).receiptDigest;
  s.applyCommand(f.envelope('admit', f.task));
  s.applyCommand(
    f.envelope('block', { taskId: 'task', reason: 'review', continuation: 'owner' }, 1)
  );
  const payload = {
    taskId: 'task',
    receiptDigest: f.task.receiptDigest,
    baseCommit: f.task.baseCommit,
  };
  for (const extra of [{ owner: 'other' }, { taskClass: 'extraction' }, { allowedPaths: ['all'] }])
    assert.throws(() => s.applyCommand(f.envelope('readmit', { ...payload, ...extra }, 2)));
  const r = s.applyCommand(
    f.envelope('record-spec', {
      receiptBytes: JSON.stringify({ ...f.receipt, contractId: 'unrelated' }),
    })
  );
  assert.throws(
    () => s.applyCommand(f.envelope('readmit', { ...payload, receiptDigest: r.receiptDigest }, 2)),
    /identity/
  );
  assert.equal(s.getTask('task').revision, 2);
});
test('state cannot live inside repository and init cannot change repository binding', (t) => {
  const f = fixture(t);
  assert.throws(
    () => openStore({ ...f.options, create: true, stateDir: join(f.root, '.state') }),
    /outside/
  );
  const s = openStore({ ...f.options, create: true });
  s.close();
  const other = join(f.dir, 'other');
  mkdirSync(other);
  symlinkSync(f.root, join(other, 'link'));
  f.git('remote', 'set-url', 'origin', 'changed');
  assert.throws(() => openStore(f.options), /repository/);
});

test('refused init cannot create state inside repository or follow database symlink', (t) => {
  const f = fixture(t);
  const inside = join(f.root, 'new-state');
  assert.throws(() => openStore({ ...f.options, stateDir: inside, create: true }));
  assert.equal(existsSync(inside), false);
  const actual = join(f.dir, 'existing.sqlite');
  const db = new DatabaseSync(actual);
  db.exec('PRAGMA user_version=99');
  db.close();
  mkdirSync(f.options.stateDir);
  symlinkSync(actual, join(f.options.stateDir, 'delivery.sqlite'));
  assert.throws(() => openStore({ ...f.options, create: true }), /symlink/);
});

test('receipt imports reject duplicate keys including escaped names', (t) => {
  const f = fixture(t);
  const s = openStore({ ...f.options, create: true });
  t.after(() => s.close());
  for (const name of ['decision', 'decisi\\u006fn']) {
    const bytes = JSON.stringify(f.receipt).replace(
      '"decision":"accepted"',
      `"decision":"rejected","${name}":"accepted"`
    );
    assert.throws(
      () => s.applyCommand(f.envelope('record-spec', { receiptBytes: bytes })),
      /duplicate/
    );
  }
});
