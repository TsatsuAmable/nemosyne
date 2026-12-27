// Closed local engineering records. These do not authenticate another same-UID process.
import { createHash } from 'node:crypto';
import { parseJson } from './json.mjs';
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(',')}}`;
  return JSON.stringify(value);
}
export function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
export function text(v) {
  requireThat(
    typeof v === 'string' && v.trim().length > 0 && !/[\x00-\x1f]/.test(v),
    'expected nonblank text'
  );
  return v;
}
export function record(v, required, optional = []) {
  requireThat(v && typeof v === 'object' && !Array.isArray(v), 'expected record');
  requireThat(
    Object.keys(v).every((k) => [...required, ...optional].includes(k)),
    'unknown field'
  );
  requireThat(
    required.every((k) => Object.hasOwn(v, k)),
    'missing field'
  );
  return v;
}
const version = (v) => requireThat(v.schemaVersion === 1, 'unsupported schema version');
export const oneOf = (v, values) => requireThat(values.includes(v), 'unsupported enumerated value');
export function strings(v) {
  requireThat(Array.isArray(v) && v.length > 0, 'expected nonempty array');
  v.forEach(text);
  requireThat(new Set(v).size === v.length, 'duplicate array entry');
}
export function hex(v, length = 64) {
  requireThat(
    typeof v === 'string' && new RegExp(`^[a-f0-9]{${length}}$`).test(v),
    'invalid immutable digest'
  );
}
export function utc(v) {
  requireThat(
    typeof v === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().replace('.000Z', 'Z') === v.replace('.000Z', 'Z'),
    'invalid UTC instant'
  );
}
export function repoPath(v) {
  text(v);
  requireThat(
    !v.startsWith('/') &&
      !v.includes('\\') &&
      !v.includes(':') &&
      v.split('/').every((p) => p && p !== '.' && p !== '..'),
    'invalid repository-relative path'
  );
}
export function source(v) {
  record(v, ['repositoryIdentity', 'commit', 'path', 'sha256']);
  text(v.repositoryIdentity);
  hex(v.commit, 40);
  repoPath(v.path);
  hex(v.sha256);
  return v;
}
export function receipt(v) {
  record(v, [
    'schemaVersion',
    'decision',
    'contractId',
    'contractKind',
    'contractSource',
    'actor',
    'decidedAt',
    'authorityReference',
  ]);
  version(v);
  oneOf(v.decision, ['accepted']);
  oneOf(v.contractKind, ['outcome', 'implementation']);
  source(v.contractSource);
  ['contractId', 'actor', 'authorityReference'].forEach((k) => text(v[k]));
  utc(v.decidedAt);
  return v;
}
export function usage(v) {
  record(
    v,
    [
      'schemaVersion',
      'taskId',
      'attemptId',
      'routeId',
      'observedAt',
      'sourceReference',
      'measurementClass',
      'units',
    ],
    ['quantities', 'cost', 'rateReference']
  );
  version(v);
  ['taskId', 'attemptId', 'routeId', 'units'].forEach((k) => text(v[k]));
  utc(v.observedAt);
  oneOf(v.measurementClass, ['provider-reported', 'estimated', 'unavailable']);
  record(v.sourceReference, ['kind', 'reference']);
  text(v.sourceReference.reference);
  oneOf(v.sourceReference.kind, [
    v.measurementClass === 'provider-reported'
      ? 'provider-report'
      : v.measurementClass === 'estimated'
        ? 'estimation-method'
        : 'unavailable',
  ]);
  if (v.measurementClass === 'unavailable')
    requireThat(
      !Object.hasOwn(v, 'quantities') &&
        !Object.hasOwn(v, 'cost') &&
        !Object.hasOwn(v, 'rateReference'),
      'unavailable usage cannot contain numbers'
    );
  const quantity = (n) =>
    requireThat(typeof n === 'number' && Number.isFinite(n) && n >= 0, 'invalid usage quantity');
  if (Object.hasOwn(v, 'quantities')) {
    record(
      v.quantities,
      [],
      ['input', 'output', 'cached', 'reasoning', 'calls', 'retries', 'latencyMs', 'total']
    );
    requireThat(Object.keys(v.quantities).length > 0, 'empty quantities');
    Object.values(v.quantities).forEach(quantity);
    requireThat(
      !(
        Object.hasOwn(v.quantities, 'total') &&
        ['input', 'output', 'cached', 'reasoning'].some((k) => Object.hasOwn(v.quantities, k))
      ),
      'total and token breakdown must be separate observations'
    );
  }
  if (Object.hasOwn(v, 'cost')) {
    record(v.cost, ['amount', 'currency']);
    quantity(v.cost.amount);
    text(v.cost.currency);
    text(v.rateReference);
  }
  if (Object.hasOwn(v, 'rateReference')) text(v.rateReference);
  if (v.measurementClass !== 'unavailable')
    requireThat(
      Object.hasOwn(v, 'quantities') || Object.hasOwn(v, 'cost'),
      'measurement needs a known dimension'
    );
  return v;
}
export function admission(v) {
  record(v, [
    'schemaVersion',
    'taskId',
    'taskKind',
    'taskClass',
    'requiredCapabilities',
    'receiptDigest',
    'baseCommit',
    'owner',
    'allowedPaths',
    'allowedActions',
    'riskTier',
    'acceptanceRefs',
    'evidenceRequirements',
    'resourceEnvelope',
    'stopCondition',
  ]);
  version(v);
  ['taskId', 'owner', 'stopCondition'].forEach((k) => text(v[k]));
  oneOf(v.taskKind, ['specification', 'implementation', 'verification', 'review']);
  oneOf(v.taskClass, ['extraction', 'coding', 'specification', 'verification', 'review']);
  requireThat(
    v.taskKind !== 'implementation' || v.taskClass === 'coding',
    'implementation requires coding class'
  );
  [
    'requiredCapabilities',
    'allowedPaths',
    'allowedActions',
    'acceptanceRefs',
    'evidenceRequirements',
  ].forEach((k) => strings(v[k]));
  v.allowedPaths.forEach(repoPath);
  v.allowedActions.forEach((a) => oneOf(a, ['read', 'edit', 'verify', 'review']));
  oneOf(v.riskTier, ['high', 'standard', 'low']);
  hex(v.receiptDigest);
  hex(v.baseCommit, 40);
  const r = v.resourceEnvelope;
  record(r, [
    'resourceClass',
    'maximumPhaseAttempts',
    'deadlineAt',
    'cancellationPolicy',
    'accountingObservation',
  ]);
  oneOf(r.resourceClass, ['local', 'subscription', 'metered']);
  requireThat(
    Number.isSafeInteger(r.maximumPhaseAttempts) && r.maximumPhaseAttempts > 0,
    'invalid attempt limit'
  );
  utc(r.deadlineAt);
  text(r.cancellationPolicy);
  usage(r.accountingObservation);
  requireThat(r.accountingObservation.taskId === v.taskId, 'usage task mismatch');
  return v;
}
export function command(v) {
  record(v, [
    'schemaVersion',
    'repositoryIdentity',
    'idempotencyKey',
    'expectedRevision',
    'command',
    'payload',
  ]);
  version(v);
  text(v.repositoryIdentity);
  text(v.idempotencyKey);
  requireThat(
    Number.isSafeInteger(v.expectedRevision) && v.expectedRevision >= 0,
    'invalid revision'
  );
  oneOf(v.command, ['record-spec', 'admit', 'block', 'cancel', 'readmit']);
  const p = v.payload;
  if (v.command === 'record-spec') {
    record(p, ['receiptBytes']);
    requireThat(
      typeof p.receiptBytes === 'string' && p.receiptBytes.trim(),
      'missing receipt bytes'
    );
    receipt(parseJson(p.receiptBytes));
  }
  if (v.command === 'admit') admission(p);
  if (v.command === 'block') {
    record(p, ['taskId', 'reason', 'continuation']);
    Object.values(p).forEach(text);
  }
  if (v.command === 'cancel') {
    record(p, ['taskId', 'reason']);
    Object.values(p).forEach(text);
  }
  if (v.command === 'readmit') {
    record(p, ['taskId', 'receiptDigest', 'baseCommit']);
    text(p.taskId);
    hex(p.receiptDigest);
    hex(p.baseCommit, 40);
  }
  return v;
}
export function routePolicy(v) {
  record(v, ['schemaVersion', 'authorityReference', 'routes']);
  version(v);
  text(v.authorityReference);
  requireThat(Array.isArray(v.routes) && v.routes.length > 0, 'missing routes');
  v.routes.forEach((r) => {
    record(r, [
      'routeId',
      'taskClasses',
      'provider',
      'model',
      'configurationDigest',
      'capabilities',
      'dataDestinations',
      'resourceClass',
      'escalationFrom',
    ]);
    ['routeId', 'provider', 'model'].forEach((k) => text(r[k]));
    hex(r.configurationDigest);
    ['taskClasses', 'capabilities', 'dataDestinations'].forEach((k) => strings(r[k]));
    requireThat(Array.isArray(r.escalationFrom), 'invalid escalation list');
    r.escalationFrom.forEach(text);
    oneOf(r.resourceClass, ['local', 'subscription', 'metered']);
  });
  requireThat(
    new Set(v.routes.map((r) => r.routeId)).size === v.routes.length,
    'duplicate route id'
  );
  return v;
}
export function qualification(v) {
  record(v, [
    'schemaVersion',
    'decision',
    'routeId',
    'taskClasses',
    'provider',
    'model',
    'configurationDigest',
    'capabilities',
    'dataDestinations',
    'authorityReference',
    'evidenceRefs',
  ]);
  version(v);
  oneOf(v.decision, ['qualified']);
  ['routeId', 'provider', 'model', 'authorityReference'].forEach((k) => text(v[k]));
  hex(v.configurationDigest);
  ['taskClasses', 'capabilities', 'dataDestinations', 'evidenceRefs'].forEach((k) => strings(v[k]));
  return v;
}

export const fixturePhases = ['execution', 'verification', 'review'];
export const fixtureBehaviours = [
  'success',
  'fail',
  'malformed',
  'wrong-identity',
  'hang',
  'oversized',
  'delayed-success',
  'ignore-term',
];
export function fixtureCommand(v) {
  record(v, [
    'schemaVersion',
    'repositoryIdentity',
    'idempotencyKey',
    'expectedRevision',
    'command',
    'payload',
  ]);
  version(v);
  text(v.repositoryIdentity);
  text(v.idempotencyKey);
  requireThat(
    Number.isSafeInteger(v.expectedRevision) && v.expectedRevision >= 1,
    'invalid fixture revision'
  );
  oneOf(v.command, ['run-fixture', 'resume-fixture', 'recover-fixture']);
  const p = v.payload;
  record(p, ['taskId', 'runId'], v.command === 'run-fixture' ? ['candidateCommit', 'phases'] : []);
  text(p.taskId);
  text(p.runId);
  if (v.command === 'run-fixture') {
    hex(p.candidateCommit, 40);
    record(p.phases, fixturePhases);
    Object.values(p.phases).forEach((mode) => oneOf(mode, fixtureBehaviours));
  }
  return v;
}
export function fixtureResult(v, expected) {
  record(v, [
    'schemaVersion',
    'evidenceClass',
    'taskId',
    'runId',
    'attemptId',
    'generation',
    'phase',
    'receiptDigest',
    'candidateCommit',
    'requestDigest',
    'adapterDigest',
    'outcome',
  ]);
  version(v);
  oneOf(v.evidenceClass, ['fixture-only']);
  oneOf(v.outcome, ['passed', 'failed']);
  for (const field of [
    'taskId',
    'runId',
    'attemptId',
    'generation',
    'phase',
    'receiptDigest',
    'candidateCommit',
    'requestDigest',
    'adapterDigest',
  ])
    requireThat(v[field] === expected[field], 'fixture result identity mismatch');
  return v;
}
