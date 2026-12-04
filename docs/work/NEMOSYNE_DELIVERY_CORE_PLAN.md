# Nemosyne delivery core implementation plan

> **For agentic workers:** use the executing-plans workflow for native implementation, or subagent-driven-development only if that execution method is selected. One writer per worktree.

**Goal:** implement a local control core for specification-bound task custody, route records and truthful status; do not launch models or retire OpenRig in this tranche.
**Architecture:** a Node CLI over a transactional SQLite store. Operational records reference repository authorities; they cannot accept architecture, change product direction or promote delivery on their own.
**Tech stack:** repository-governed Node runtime; built-in SQLite behind a store interface; native Node test runner. No new service/package dependency is planned. A local in-memory capability probe succeeded; CI/runtime support remains to be checked in implementation.
**Spec:** [RFC 0015](../rfcs/0015-nemosyne-delivery-loop.md), bounded control-core implementation approved by the project owner on 1 December 2026. This plan is not a status authority.

## Global constraints

Nemosyne-only scope; preserve live rigs/main-checkout changes and native credentials. One `.agents/skills` source; no mirror. No provider, model, numeric budget, paid call, permissions change, publication or global uninstall inferred. Do not add/relax required CI gates in this tranche. Classify implementation high-risk because durable custody/evidence identity can falsely report progress. Record its pre-implementation contract and distinct post-review against the immutable candidate.

## Review focus

- An unaccepted or changed specification cannot admit or retain a current task claim.
- Duplicate events and competing claims cannot create two owners or two state mutations.
- Crash/reopen preserves event/state atomicity and explicit unknown custody.
- A route record or worker result cannot manufacture approval, dispatch or delivery.
- Local status projections cannot overwrite canonical roadmap/finding/decision state.

## Task 0 — Establish the working artifact and skill baseline

This is a prerequisite to store/CLI implementation, not optional documentation cleanup. Use the RFC's [artifact and skill map](../rfcs/0015-nemosyne-delivery-loop.md). Reuse existing documents and authorities instead of creating blank generic replacements.

**Inputs:** governing vision/AGENTS, roadmap/index/manifest, accepted ADRs and relevant RFC/spec/work files; actual subsystem entry points, executable configuration and owning tests; underlying PR/CI/qualification evidence where accessible. Existing OpenRig custody stays intact.
**Outputs:** reviewed existing-artifact role/lifecycle map in the current documentation index/manifest; a bounded agreed exemplar working specification/task/engineering-evidence chain with source/candidate references and explicit gaps; skill input/output updates and application-scenario results. These do not claim whole-project qualification or acceptance of proposed behaviour.

- [ ] Inventory existing artifact roles, ownership, acceptance and supersession provenance. Surface contradictions (including accepted ADR versus stale proposed RFC headers) and propose only evidence-supported corrections. Do not resolve product intent by majority model opinion.
- [ ] Review real code/configuration and relevant test paths for the baseline's material claims. Separate intended contract, observed implementation and demonstrated qualification. Preserve existing review/readiness ledger authority and scientific-receipt boundaries.
- [ ] Identify the owner-approved exemplar before claiming its working specification accepted. Establish manual task/evidence records against that source; reference actual results, mark unavailable/unrun evidence and keep historical reports scoped. Later store import preserves these records rather than regenerating a different truth.
- [ ] Capture an efficiency baseline for the exemplar: actual/estimated/unavailable context and usage, calls/retries, latency, owner effort and rework. Identify repeatable operations as tool candidates with expected reuse, lifecycle cost and qualification requirements; do not build them merely to fill the catalogue. Freeze comparable acceptance/assurance before economic claims. No numeric budgets or paid trials are inferred.
- [ ] Review Spec Kit's pinned source, dependency/file-generation footprint and adaptation options before creating custom specification-development workflow skills. Compare reuse against existing procedures; present an adoption decision. Do not install, initialise or create another constitution without explicit approval.
- [ ] Amend the four shared skills to consume the exemplar's task/specification/evidence references explicitly and return bound handoffs. Run bounded consuming-agent scenarios for stale sources, contradictory draft intent, missing evidence and scope limits; compare with the baseline and record actual observations, not only successful syntax checks. No paid model benchmarking or unselected provider launch.
- [ ] Run applicable structural/docs checks and a distinct adversarial pass over the artifact/code/evidence chain. Exit only with a reviewed map, exemplar, unresolved decision list and truthful skill-verification scope. Owner decisions and unavailable evidence remain explicit blockers for their affected claims.

Tasks 1–3 below implement the agreed baseline contracts only after this exit. A change in artifact/model-tool strategy is incorporated into the plan before code, not silently discovered halfway through a database implementation.

## Closed first-tranche records and transitions

These are the bounded v1 implementation contracts accepted for this tranche, not authenticated identity claims. Every input rejects unknown fields, unsupported schema versions and invalid types. A task resource envelope is an explicit owner-approved local policy record with resource class, maximum phase attempts, `deadlineAt` (UTC), cancellation policy and a referenced accounting observation; attempt count must be a positive finite integer and the deadline must be in the future when admitted. Missing or unknown metered accounting blocks metered eligibility. Actual usage reservation, cash enforcement and native process deadlines are not implemented in this tranche. IDs are nonblank opaque strings, digests are SHA-256 hex, Git commits are full immutable IDs, paths are normalised repository-relative paths without traversal, and timestamps are explicit UTC instants. No parser infers acceptance from narrative prose.

- `SourceRef`: `repositoryIdentity`, `commit`, `path`, `sha256`. Resolve the Git blob and compare its exact bytes/digest; source use also checks the current worktree path against that digest. An absent/unreadable/mismatched source is not current authority.
- `AcceptanceReceipt`: `schemaVersion: 1`, `decision: accepted`, `contractId`, `contractKind: outcome|implementation`, `contractSource: SourceRef`, `actor`, `decidedAt`, `authorityReference`. Import from an explicit local receipt file via a trusted owner-operated command. Preserve receipt bytes/digest and its provenance reference in the store. A nonempty string or external URL alone is not a receipt. This records owner attestation, not cryptographic authentication or protection against another process with the same host privileges.
- `TaskAdmission`: `schemaVersion: 1`, `taskId`, `taskKind: specification|implementation|verification|review`, `taskClass`, `requiredCapabilities`, `receiptDigest`, `baseCommit`, `owner`, `allowedPaths`, `allowedActions`, `riskTier`, `acceptanceRefs`, `evidenceRequirements`, `resourceEnvelope`, `stopCondition`. An implementation task requires an implementation-kind receipt; a specification-development task can use an outcome-kind receipt and identify its editable target draft as task output. Draft target changes are not governing-contract drift. No blank acceptance/stop/authority fields are allowed. The owner-approved admission binds cognitive class and required capabilities; these are not route-assessment parameters. An implementation task must be admitted as coding work, not extraction-only work. Classification/capability changes require a separately reviewed new admission (cancel/link the prior task in this tranche); ordinary readmission preserves them.
- `CommandEnvelope`: `schemaVersion: 1`, `repositoryIdentity`, `idempotencyKey`, `expectedRevision`, `command`, `payload`. Create uses revision zero; each successful task mutation increments its revision once. Store the canonical validated command digest: identical key+digest returns the original result without another event; the same key with different content refuses. Revision conflict writes neither task state nor event. No arbitrary append-event API is exposed.
- `RoutePolicy` local JSON: `schemaVersion: 1`, `authorityReference`, and `routes` (nonempty rows of `routeId`, `taskClasses`, `provider`, `model`, `configurationDigest`, `capabilities`, `dataDestinations`, `resourceClass: metered|subscription|local`, `escalationFrom`). Duplicate route IDs or unknown fields refuse. A `QualificationRecord` local JSON contains `schemaVersion: 1`, `decision: qualified`, `routeId`, `taskClasses`, `provider`, `model`, `configurationDigest`, `capabilities`, `dataDestinations`, `authorityReference`, and nonempty `evidenceRefs`. Both source files are bound by `SourceRef`. Eligibility requires exact route/model/configuration/destination membership and qualification coverage for the task’s admitted class and all admitted required capabilities, plus the explicit admitted resource envelope; narrative model-tier labels cannot satisfy this predicate. These are imported trusted owner policy/evidence records, not model-generated qualification.
- `UsageObservation`: `schemaVersion: 1`, `taskId`, `attemptId`, `routeId`, `observedAt`, `sourceReference`, `measurementClass: provider-reported|estimated|unavailable`, `units`, optional `quantities`/`cost` and optional `rateReference`. No negative/non-finite quantities; missing values stay unknown, not zero. An entirely unavailable observation must omit numeric quantities and cost. Provider-reported values require the corresponding reported-source reference; estimates require an estimation-method reference and cannot be relabelled as reported. Partially known dimensions are omitted/unknown; split reported and estimated dimensions into separately attributed observations rather than applying one misleading class to a mixed total. Monetary conversion requires its rate/source revision; separate totals from breakdowns. This tranche only validates/imports fixture observations, not live billing or budget enforcement.
- `RouteAssessment`: `taskId`, `taskRevision`, `policySource: SourceRef`, `qualificationSource: SourceRef`, `taskClass`, `provider`, `model`, `configuration`, `dataDestination`, `allowanceState`, `escalationReason`, `decision: eligible|blocked`, `reasons`. It is a deterministic assessment against explicit owner-approved fixture policy/qualification records, not a certificate of model competence or spend enforcement. Missing/unqualified identity, disallowed destination, escalation outside policy, or unknown paid allowance produces blocked with reasons. The assessed class/capabilities are derived from the stored admission. The CLI accepts no class/capability override, and any imported assessment that mismatches those bindings refuses. Recording eligibility cannot launch a process or advance a task.

| Command/event | Allowed source | Result |
| --- | --- | --- |
| `record-spec` / `contract.recorded` | A validated local receipt and resolvable immutable governing source | Store receipt/source identity; no task acceptance inferred |
| `admit` / `task.admitted` | Task absent; current valid receipt; matching repository and base | `admitted`, revision 1, one custody owner |
| `block` / `task.blocked` | `admitted` or `blocked`; expected revision matches | `blocked`, reason and continuation retained |
| `cancel` / `task.cancelled` | `admitted` or `blocked`; expected revision matches | Terminal `cancelled`; custody/history retained |
| `readmit` / `task.readmitted` | `blocked` or effectively stale `admitted`; explicit valid current receipt/amendment and expected revision | `admitted`, successor receipt/base binding; prior binding/history and all original scope/owner/acceptance/class/capability fields retained. Scope changes require cancelling and admitting a separately authorised task |
| `assess-route`, `context`, `status` | Readable records | Read-only projection with observed source identities/freshness; no state transition |

The original core tranche refuses all other commands/events and transitions, including running, verifying, reviewing, candidate-ready, delivered and worker-result ingestion. A later runner must extend the closed contract through review; it cannot gain authority from a free-form event payload.

`status`, `context`, `assess-route` and reopened task views compare governing source identities afresh. Return `storedState`, `effectiveAuthorization: current|stale|unknown`, `effectiveState` (blocked when authorisation is stale/unknown), `observedAt`, observed/expected digests and diagnostic reasons. Status is a point-in-time observation and remains read-only. Source drift preserves historical ownership but grants no current right to progress. Admission/re-admission revalidates sources at the mutation boundary and records the observation in the same transaction as the state/event. Exclusive-writer discipline is still required; this is not a lock on arbitrary external filesystem edits. Block/cancel remain available to preserve custody even when sources are stale; only explicit current re-admission restores progressing authority.

## Interfaces and placement

Control-core source directory: `tools/delivery-loop/`. Keep host state outside tracked source through an explicit `--state-dir` argument; never infer a shared home/database path. Validate repository identity before opening an existing state directory.

- `contracts.mjs`: closed record validation for source identities, accepted-decision references, task admission, route policy/selection and events. Reject unsupported schema/state values.
- `store.mjs`: `openStore({ stateDir, repositoryIdentity })`, `applyCommand(commandEnvelope)`, `getTask(taskId)`, `listTasks()`, `close()`. Atomic compare-and-transition binds expected task revision and idempotency key. The store never executes commands.
- `context.mjs`: `buildContextManifest({ repositoryRoot, task, selectedSkillNames })`. Resolve current repository sources/digests and selected shared skill references; return structured pointers and stale/missing diagnostics.
- `cli.mjs`: `init`, `record-spec`, `admit`, `block`, `cancel`, `readmit`, `assess-route`, `status`, `context`. Input records use explicit files; stdout offers JSON and compact human projections. No `run`, native process launch or state-edit escape hatch in this tranche.
- `README.md`: command/scope reference and examples, subordinate to RFC/AGENTS. Package scripts are added with implementation and remain command authority.
- `tests/`: real subprocess/SQLite fixtures, never a parallel in-memory implementation mistaken for persistence evidence.

Use the closed records and transition matrix above. Keep validation/transaction logic shared by every command. Route assessment selects no concrete model automatically and creates no execution permission. Native enforcement remains outside this tranche.

## Task 1 — Specification-bound transactional custody

**Files:** create `contracts.mjs`, `store.mjs`, and `tests/store.test.mjs` under `tools/delivery-loop/`.
**Consumes:** explicit repository/state identity and versioned admitted records from the RFC contract.
**Produces:** validated append/read operations with idempotency and expected-revision checking.

- [ ] Write real SQLite tests: reject draft/missing/malformed receipt; reject stale source digest and an outcome-only receipt for implementation; allow an outcome receipt for specification development; reopen preserves tasks/events; duplicate key+command returns the original result while changed content with that key refuses; two processes competing for one expected revision yield one winner; injected transaction failure leaves neither partial event nor partial state; unknown/future events cannot set candidate-ready/delivered.
- [ ] Run the tests and confirm each missing invariant fails before its implementation.
- [ ] Implement the closed records and atomic store operations; unsupported versions fail without changing existing state.
- [ ] Rerun the owning tests and inspect the actual database/events after failure cases.
- [ ] Commit the bounded change with exact verification and honest host-enforcement limits.

## Task 2 — Route and context records without execution

**Files:** extend `contracts.mjs`; create `context.mjs` and `tests/context-route.test.mjs`.
**Consumes:** Task 1 identities and current repository files; owner-supplied route-policy record.
**Produces:** source-bound context manifests and explicit route decisions/blocked diagnostics.

- [ ] Write tests: a coding task assessed as extraction is blocked; a route missing an admitted required capability is blocked; classification overrides refuse without mutating admission; usage fixtures retain unknown/unavailable values, reject invalid quantities and keep estimates distinct from reported consumption; reject unavailable-with-numbers, reported-without-source and estimate-as-reported cross-field combinations; unknown/unqualified route refuses; disallowed provider/destination refuses; escalation outside the admitted allowance refuses; unknown billable state produces a blocked route assessment with reasons rather than eligibility; selected current shared skills resolve without mirrors; missing/changed contract/specification/skill is stale or blocked, not silently replaced by a global copy.
- [ ] Confirm failures, then implement only structured recording/validation and deterministic source resolution. Model effectiveness is never inferred from tier labels.
- [ ] Rerun tests; assert no subprocess/provider/network execution and no edits to authority files.
- [ ] Commit with the restricted evidence scope.

## Task 3 — Production CLI and status projection

**Files:** create `cli.mjs`, `README.md`, `tests/cli.test.mjs`; modify `package.json` only for the chosen local command/test entry points.
**Consumes:** Tasks 1–2 interfaces. Commands operate only on the explicit repository/state directory.
**Produces:** usable local admission/custody/context/status commands with attributable source references.

- [ ] Write subprocess tests: initialise/reopen; record accepted specification with its decision reference; admit against current source; mutate the admitted governing source, reopen/status and assert stale effective authorisation with unchanged historical custody; refuse progressing/readmission with stale authority, then accept an explicit current successor receipt while retaining history; block/cancel with continuation; report missing evidence separately from failure; malformed input exits nonzero with no partial mutation; status does not set candidate-ready/delivered from self-report.
- [ ] Confirm failures, implement command parsing and projections, then rerun the CLI tests against disk-backed state.
- [ ] Verify human/JSON views describe the same records; secrets/transcripts are not imported or printed.
- [ ] Add package command entries and a short linked documentation reference; avoid creating another editable project-status authority.
- [ ] Run focused control-core tests plus `harness:test`, `harness:check`, `docs:check` and `git diff --check`. Required CI remains independently applicable before integration.
- [ ] Perform independent adversarial review of the real CLI/store path, including at least one new failure mode; resolve blockers and record deferred scope in the PR.
- [ ] Commit/handoff with immutable candidate identity, exact evidence and no factory-complete claim.

## Later tranches and stop conditions

Tool-building work is admitted only against a named recurring need and lifecycle-cost/quality hypothesis. Prefer existing tools; qualify any new tool through its actual entry point with negative controls, pin its revision and keep an owner/retirement condition. Compact output links to full evidence; token caps cannot erase required diagnostics or assurance. Economic comparison includes all build, retry, review and maintenance work rather than only the final successful call.

1. Foreground runner with fixture processes and structured worker-result validation; prove restart/duplicate/cancellation handling before native claims.
2. Owner-approved model/provider policy and real adapter qualification, including actual model/tool identity, effective permissions and resource evidence. No inferred defaults.
3. One selected bounded outcome with independent acceptance and comparative measurement.
4. Exact OpenRig custody migration/quiesce/cleanup/rollback plan, approved before live effects.
5. Consider background scheduling or distributed operation only after evidence justifies it.

Stop for a source/ownership conflict, changed constitutional dependency, missing accepted contract, unsupported runtime/storage capability, or a decision outside approved scope. Preserve the current obligation and diagnostics rather than inventing work or silently widening the design.

## Baseline and execution record — 1 December 2026

The owner’s “proceed to implement and raise a PR against remote main when done” authorises this control-core exemplar, not a product implementation tranche or a running factory. This section is its manual task/evidence record; SQLite fixture records must not replace it as authority.

| Artifact role | Working source and lifecycle | Concrete check / limitation |
| --- | --- | --- |
| Vision / constitution | Definitive Vision V3.1 and AGENTS, governing | Research instrument; Rust analytical authority and human/evidence governance preserved. No new constitution. |
| Specification / decision | RFC0015, bounded core accepted; this implementation plan | Invariants: current accepted source, atomic single-owner custody, no execution/promotion. Later runner and retirement remain proposed. ADR follows architecture implementation. |
| Product technical reference | ARCHITECTURE and ADR0001/0003/0007, subordinate to vision | Existing scientific/runtime receipts remain distinct from engineering custody. No analytical code is changed. |
| Current programme status | ROADMAP, findings/readiness ledgers, existing authorities | No FM/UXR/DSE completion claims. RFC0012’s stale proposed header remains explicitly subordinated to accepted ADR0013 in ROADMAP. |
| Task / delivery | This bounded plan; branch codex/single-agent-contract from e1d98f5c3a95f0588e0fe1f2a3c67ca7e4644499 | Owner instruction above, allowed paths: shared harness/docs and tools/delivery-loop; no main-checkout or live rig writes. Candidate identity and final evidence belong in the PR. |
| Engineering evidence | Actual CLI → validators/source resolver → disk SQLite; native Node tests under tools/delivery-loop/tests and scripts/tests | Missing-module negative controls observed before implementation. Final commands/results and immutable reviewed candidate recorded in PR. No physical, scientific, provider or whole-factory qualification follows. |

Executable configuration review: package scripts own commands; CI static job uses the same Node major with built-in SQLite. Current app architecture is Rust/kernel → compact evidence → representation → embodiment, not the local engineering store. Existing check-agent-harness.mjs is a structural CLI, not behaviour evidence; fixtures exercise its actual entry point. The host coordinator was absent from PATH but discovered by the commit guard at ~/bin/nemosyne-workstream. The first commit was refused; status showed no competing lease and an exclusive lease was acquired before retry. Initial edits preceded that discovery, a process deviation retained in the PR; no guard was bypassed. The sole writer stays on the dedicated branch.

Efficiency baseline: provider tokens, monetary cost, owner minutes and retries are **unavailable**, not zero. Trail retrieval estimates are tool estimates, not net savings. Native test process timings are observable but cannot establish model effectiveness. Repeated source freshness, admission validation and status projection justify deterministic helpers; no additional speculative tool catalogue is built. Acceptance and required assurance remain fixed for later comparisons; the initial baseline cannot support savings claims.

Spec Kit read-only review pinned github/spec-kit at `047fb158a1550acb913ed0b9840a29f4e9960283`: pyproject.toml introduces Python/uv and CLI dependencies (including MCP, Pydantic, YAML and Lark); __init__.py and integration installers generate .specify scripts/templates/init options and agent registrations, including a constitution workflow. Upstream supports presets, workflow overlays and shared skill integration. Decision for this tranche: reuse SDD concepts and existing RFC/ADR procedures, do not install or copy upstream code, do not build a competing specification-development skill. Consider a pinned preset/overlay mapping existing AGENTS/authorities before future workflow installation; footprint approval remains required. [Pinned upstream source](https://github.com/github/spec-kit/tree/047fb158a1550acb913ed0b9840a29f4e9960283).

Read-only independent consuming-agent scenario probe: stale source → block progression/retain custody; contradictory torso-follow draft → cite RFC0014 and return conflict, no implementation; missing real-path/Quest evidence → limit claim and retain open obligations; read-only delegate finding easy fix → findings-only handoff. These four observed decisions support instruction correctness, not native discovery or paid/provider benchmarking. Explicit I/O bindings added to all four shared skills. Remaining unavailable evidence is scoped above rather than manufactured.

### Candidate verification scope

The local implementation now provides the closed custody CLI and disk-backed records; see [command reference](../../tools/delivery-loop/README.md). Tests exercise admission/refusal, receipt and policy ambiguity, stale status/readmission, terminal state, real subprocess concurrency, rollback, source/path/Git-replacement checks and truthful usage/route decisions. Required evidence is always unverified in this tranche: no ingestion or delivery promotion exists. A refused initialization does not create runtime directories in source. JSON input is bounded and rejects duplicate decoded keys; rejected values are not echoed in validation errors.

The manual exemplar is authorised above but is not imported as a real admitted task: owner numeric resource/deadline/model policy remains unset, so only explicitly labelled test fixtures exercise admission. This avoids laundering fixture budgets into operating policy. Candidate SHA, exact check results and independent review disposition are retained in the PR. The rest of the factory and live migration remain open.

The separately authorised [fixture-runner tranche](NEMOSYNE_FIXTURE_RUNNER_PLAN.md) extends these original closed transitions only for bundled test processes under ADR0016. Core production evidence remains unverified.
