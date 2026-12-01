import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, sha } from './helpers.mjs';
import { usage, admission } from '../contracts.mjs';
import { buildContextManifest, assessRoute } from '../context.mjs';
function routeFixture(f) {
  const route = {
    routeId: 'local',
    taskClasses: ['coding'],
    provider: 'fixture',
    model: 'test-only',
    configurationDigest: sha('config'),
    capabilities: ['code'],
    dataDestinations: ['local'],
    resourceClass: 'local',
    escalationFrom: [],
  };
  const policy = { schemaVersion: 1, authorityReference: 'fixture:owner-policy', routes: [route] };
  const { resourceClass, escalationFrom, ...qualified } = route;
  const qualification = {
    schemaVersion: 1,
    decision: 'qualified',
    ...qualified,
    authorityReference: 'fixture:owner-qualification',
    evidenceRefs: ['fixture:negative-controls'],
  };
  const persist = (path, record) => {
    const bytes = JSON.stringify(record);
    writeFileSync(join(f.root, path), bytes);
    f.git('add', path);
    f.git('commit', '--allow-empty', '-qm', path);
    return {
      repositoryIdentity: f.options.repositoryIdentity,
      commit: f.git('rev-parse', 'HEAD'),
      path,
      sha256: sha(bytes),
    };
  };
  return {
    policy,
    qualification,
    persist,
    request: { routeId: 'local', dataDestination: 'local', allowanceState: 'not-applicable' },
  };
}
test('context resolves selected local skill identities and blocks stale/missing/escaping sources', (t) => {
  const f = fixture(t);
  const task = {
    admission: f.task,
    effectiveAuthorization: 'current',
    effectiveState: 'admitted',
    observation: { expected: f.source },
  };
  const args = {
    repositoryRoot: f.root,
    repositoryIdentity: f.options.repositoryIdentity,
    task,
    selectedSkillNames: ['reviewer'],
  };
  let manifest = buildContextManifest(args);
  assert.equal(manifest.decision, 'ready');
  assert.equal(manifest.skills[0].source.sha256, sha('Review the accepted invariant.\n'));
  writeFileSync(join(f.root, '.agents/skills/reviewer/SKILL.md'), 'uncommitted changed skill');
  assert.equal(buildContextManifest(args).decision, 'blocked');
  rmSync(join(f.root, '.agents/skills/reviewer/SKILL.md'));
  symlinkSync('/etc/hosts', join(f.root, '.agents/skills/reviewer/SKILL.md'));
  assert.equal(buildContextManifest(args).decision, 'blocked');
  assert.throws(() => buildContextManifest({ ...args, selectedSkillNames: ['../escape'] }));
  writeFileSync(join(f.root, 'spec.md'), 'drift');
  assert.equal(buildContextManifest({ ...args, selectedSkillNames: [] }).decision, 'blocked');
});
test('route eligibility requires bound source/identity/class/capability/destination; no override', (t) => {
  const f = fixture(t);
  const r = routeFixture(f);
  const task = {
    admission: f.task,
    revision: 1,
    taskId: 'task',
    effectiveAuthorization: 'current',
    effectiveState: 'admitted',
    observation: { expected: f.source },
  };
  const args = () => ({
    repositoryRoot: f.root,
    repositoryIdentity: f.options.repositoryIdentity,
    task,
    policySource: r.persist('policy.json', r.policy),
    qualificationSource: r.persist('qualification.json', r.qualification),
    request: r.request,
  });
  let a = args();
  assert.equal(assessRoute(a).decision, 'eligible');
  assert.throws(
    () => assessRoute({ ...a, request: { ...r.request, taskClass: 'extraction' } }),
    /unknown field/
  );
  for (const change of [
    (q) => (q.taskClasses = ['extraction']),
    (q) => (q.capabilities = ['read']),
    (q) => (q.model = 'unqualified'),
    (q) => (q.dataDestinations = ['remote']),
  ]) {
    const original = structuredClone(r.qualification);
    change(r.qualification);
    a = args();
    assert.equal(assessRoute(a).decision, 'blocked');
    r.qualification = original;
  }
  a = args();
  assert.equal(
    assessRoute({ ...a, request: { ...r.request, routeId: 'missing' } }).decision,
    'blocked'
  );
  assert.equal(
    assessRoute({
      ...a,
      request: { ...r.request, escalationFrom: 'unapproved', escalationReason: 'try harder' },
    }).decision,
    'blocked'
  );
  writeFileSync(join(f.root, 'policy.json'), '{}');
  assert.equal(assessRoute(a).decision, 'blocked');
});
test('metered eligibility refuses unknown accounting/allowance and route class mismatch', (t) => {
  const f = fixture(t);
  const r = routeFixture(f);
  r.policy.routes[0].resourceClass = 'metered';
  f.task.resourceEnvelope.resourceClass = 'metered';
  const task = {
    admission: f.task,
    revision: 1,
    taskId: 'task',
    effectiveAuthorization: 'current',
    effectiveState: 'admitted',
    observation: { expected: f.source },
  };
  const a = {
    repositoryRoot: f.root,
    repositoryIdentity: f.options.repositoryIdentity,
    task,
    policySource: r.persist('policy.json', r.policy),
    qualificationSource: r.persist('qualification.json', r.qualification),
    request: { ...r.request, allowanceState: 'unknown' },
  };
  assert.equal(assessRoute(a).decision, 'blocked');
  a.request.allowanceState = 'available';
  assert.equal(assessRoute(a).decision, 'blocked');
  const u = f.task.resourceEnvelope.accountingObservation;
  u.measurementClass = 'estimated';
  u.sourceReference.kind = 'estimation-method';
  u.quantities = { calls: 1 };
  assert.equal(assessRoute(a).decision, 'eligible');
  f.task.resourceEnvelope.resourceClass = 'local';
  assert.equal(assessRoute(a).decision, 'blocked');
});
test('usage preserves unknowns and rejects false reported measurements and mixed totals', (t) => {
  const f = fixture(t);
  assert.equal(Object.hasOwn(usage(f.usage), 'quantities'), false);
  for (const patch of [
    { quantities: { calls: 0 } },
    { cost: { amount: 1, currency: 'USD' } },
    { measurementClass: 'provider-reported', quantities: { calls: 1 } },
    {
      measurementClass: 'estimated',
      quantities: { calls: -1 },
      sourceReference: { kind: 'estimation-method', reference: 'method' },
    },
  ])
    assert.throws(() => usage({ ...f.usage, ...patch }));
  const u = {
    ...f.usage,
    measurementClass: 'estimated',
    sourceReference: { kind: 'estimation-method', reference: 'method' },
    quantities: { calls: 1 },
  };
  assert.equal(usage(u).measurementClass, 'estimated');
  assert.throws(() => usage({ ...u, quantities: { total: 3, input: 2 } }));
  assert.throws(() => usage({ ...u, quantities: { calls: Infinity } }));
  assert.throws(() => admission({ ...f.task, taskClass: 'extraction' }));
});
