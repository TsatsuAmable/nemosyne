import { parseJson } from './json.mjs';
import {
  source,
  record,
  text,
  oneOf,
  routePolicy,
  qualification,
  requireThat,
  digest,
} from './contracts.mjs';
import { git, observeSource, localFile } from './sources.mjs';
export function buildContextManifest({
  repositoryRoot,
  repositoryIdentity,
  task,
  selectedSkillNames = [],
}) {
  requireThat(task, 'task missing');
  requireThat(
    Array.isArray(selectedSkillNames) &&
      new Set(selectedSkillNames).size === selectedSkillNames.length,
    'invalid selected skills'
  );
  const authority = observeSource(repositoryRoot, repositoryIdentity, task.observation.expected);
  const reasons = [
    ...authority.reasons,
    ...(task.effectiveState !== 'admitted' ? ['task is not currently admitted'] : []),
  ];
  const skills = selectedSkillNames.map((name) => {
    requireThat(
      typeof name === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name),
      'invalid skill name'
    );
    const path = `.agents/skills/${name}/SKILL.md`;
    try {
      const commit = git(repositoryRoot, 'rev-parse', 'HEAD').toString().trim();
      // Pin the committed local source. Do not silently accept a modified/global skill.
      const committedDigest = digest(git(repositoryRoot, 'show', `${commit}:${path}`));
      const ref = { repositoryIdentity, commit, path, sha256: committedDigest };
      const observation = observeSource(repositoryRoot, repositoryIdentity, ref);
      if (observation.authorization !== 'current') reasons.push(`skill ${name} is not current`);
      return { name, source: ref, observation };
    } catch {
      reasons.push(`skill ${name} missing or unreadable`);
      return { name, source: null };
    }
  });
  return {
    taskId: task.admission.taskId,
    taskRevision: task.revision,
    decision: reasons.length ? 'blocked' : 'ready',
    observedAt: new Date().toISOString(),
    authority,
    skills,
    scope: {
      allowedPaths: task.admission.allowedPaths,
      allowedActions: task.admission.allowedActions,
    },
    acceptanceRefs: task.admission.acceptanceRefs,
    evidenceRequirements: task.admission.evidenceRequirements,
    stopCondition: task.admission.stopCondition,
    reasons,
  };
}
export function assessRoute({
  repositoryRoot,
  repositoryIdentity,
  task,
  policySource,
  qualificationSource,
  request,
}) {
  requireThat(task, 'task missing');
  source(policySource);
  source(qualificationSource);
  record(
    request,
    ['routeId', 'dataDestination', 'allowanceState'],
    ['escalationFrom', 'escalationReason']
  );
  text(request.routeId);
  text(request.dataDestination);
  oneOf(request.allowanceState, ['available', 'unknown', 'exhausted', 'not-applicable']);
  if (Object.hasOwn(request, 'escalationFrom')) {
    text(request.escalationFrom);
    text(request.escalationReason);
  } else
    requireThat(!Object.hasOwn(request, 'escalationReason'), 'escalation reason without source');
  const a = task.admission;
  const result = {
    taskId: a.taskId,
    taskRevision: task.revision,
    policySource,
    qualificationSource,
    taskClass: a.taskClass,
    requiredCapabilities: a.requiredCapabilities,
    provider: null,
    model: null,
    configuration: null,
    dataDestination: request.dataDestination,
    allowanceState: request.allowanceState,
    escalationReason: request.escalationReason ?? null,
    decision: 'blocked',
    reasons: [],
    observations: [],
    observedAt: new Date().toISOString(),
  };
  const refs = [task.observation.expected, policySource, qualificationSource];
  result.observations = refs.map((ref) => observeSource(repositoryRoot, repositoryIdentity, ref));
  if (
    result.observations.some((o) => o.authorization !== 'current') ||
    task.effectiveState !== 'admitted'
  )
    result.reasons.push('task or governing policy/qualification source not current/admitted');
  if (Date.parse(a.resourceEnvelope.deadlineAt) <= Date.now())
    result.reasons.push('resource deadline expired');
  if (result.reasons.length) return result;
  let p, q;
  try {
    p = routePolicy(parseJson(localFile(repositoryRoot, policySource.path)));
    q = qualification(parseJson(localFile(repositoryRoot, qualificationSource.path)));
  } catch {
    result.reasons.push('invalid policy/qualification record');
    return result;
  }
  const r = p.routes.find((row) => row.routeId === request.routeId);
  if (!r) {
    result.reasons.push('route not in policy');
    return result;
  }
  result.provider = r.provider;
  result.model = r.model;
  result.configuration = r.configurationDigest;
  if (
    q.routeId !== r.routeId ||
    q.provider !== r.provider ||
    q.model !== r.model ||
    q.configurationDigest !== r.configurationDigest
  )
    result.reasons.push('route identity not qualified');
  if (
    ![r, q].every(
      (row) =>
        row.taskClasses.includes(a.taskClass) &&
        a.requiredCapabilities.every((cap) => row.capabilities.includes(cap))
    )
  )
    result.reasons.push('admitted class/capabilities not qualified');
  if (![r, q].every((row) => row.dataDestinations.includes(request.dataDestination)))
    result.reasons.push('data destination not allowed/qualified');
  const resource = a.resourceEnvelope;
  if (r.resourceClass !== resource.resourceClass)
    result.reasons.push('resource class outside admitted envelope');
  if (
    r.resourceClass === 'metered' &&
    (request.allowanceState !== 'available' ||
      resource.accountingObservation.measurementClass === 'unavailable')
  )
    result.reasons.push('metered allowance/accounting unknown or exhausted');
  if (request.allowanceState === 'exhausted') result.reasons.push('allowance exhausted');
  if (
    request.escalationFrom &&
    (!r.escalationFrom.includes(request.escalationFrom) ||
      !p.routes.some((row) => row.routeId === request.escalationFrom))
  )
    result.reasons.push('escalation outside policy');
  result.decision = result.reasons.length ? 'blocked' : 'eligible';
  return result;
}
