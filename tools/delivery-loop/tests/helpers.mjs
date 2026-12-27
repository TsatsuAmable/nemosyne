import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'nemosyne-delivery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'repo');
  mkdirSync(root);
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.test');
  const repositoryIdentity = 'https://example.test/nemosyne.git';
  git('remote', 'add', 'origin', repositoryIdentity);
  writeFileSync(join(root, 'spec.md'), 'Accepted bounded behavior\n');
  mkdirSync(join(root, '.agents/skills/reviewer'), { recursive: true });
  writeFileSync(join(root, '.agents/skills/reviewer/SKILL.md'), 'Review the accepted invariant.\n');
  git('add', '.');
  git('commit', '-qm', 'fixture');
  const commit = git('rev-parse', 'HEAD');
  const source = {
    repositoryIdentity,
    commit,
    path: 'spec.md',
    sha256: sha('Accepted bounded behavior\n'),
  };
  const receipt = {
    schemaVersion: 1,
    decision: 'accepted',
    contractId: 'core',
    contractKind: 'implementation',
    contractSource: source,
    actor: 'owner',
    decidedAt: '2026-01-01T00:00:00Z',
    authorityReference: 'fixture:owner-approval',
  };
  const usage = {
    schemaVersion: 1,
    taskId: 'task',
    attemptId: 'baseline',
    routeId: 'none',
    observedAt: '2026-01-01T00:00:00Z',
    sourceReference: { kind: 'unavailable', reference: 'fixture:no-meter' },
    measurementClass: 'unavailable',
    units: 'tokens',
  };
  const task = {
    schemaVersion: 1,
    taskId: 'task',
    taskKind: 'implementation',
    taskClass: 'coding',
    requiredCapabilities: ['code'],
    receiptDigest: sha(JSON.stringify(receipt)),
    baseCommit: commit,
    owner: 'owner',
    allowedPaths: ['tools'],
    allowedActions: ['read', 'edit', 'verify'],
    riskTier: 'high',
    acceptanceRefs: ['core:invariant'],
    evidenceRequirements: ['real-cli'],
    resourceEnvelope: {
      resourceClass: 'local',
      maximumPhaseAttempts: 2,
      deadlineAt: '2099-01-01T00:00:00Z',
      cancellationPolicy: 'block-and-retain-custody',
      accountingObservation: usage,
    },
    stopCondition: 'block on stale source',
  };
  let n = 0;
  const envelope = (command, payload, expectedRevision = 0, idempotencyKey = `key-${++n}`) => ({
    schemaVersion: 1,
    repositoryIdentity,
    idempotencyKey,
    expectedRevision,
    command,
    payload,
  });
  const options = { stateDir: join(dir, 'state'), repositoryRoot: root, repositoryIdentity };
  return { dir, root, git, source, receipt, task, usage, envelope, options };
}
