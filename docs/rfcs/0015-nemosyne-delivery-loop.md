# RFC 0015 — Nemosyne-owned delivery loop

**Status:** ACCEPTED FOR BOUNDED CONTROL CORE AND FIXTURE RUNNER — project owner instructed core implementation on 1 December and fixture-runner rollout step 1 on 4 December 2026. Native execution, numeric/model policy and live retirement remain unapproved later tranches.

**Context:** Replace OpenRig for Nemosyne delivery without transferring product direction to agents. This RFC is the versioned successor to the chat's HTML design draft; it does not claim implementation, qualification or launch approval.

**Governing authorities:** [AGENTS.md](../../AGENTS.md), [vision](../Nemosyne_Definitive_Vision_and_Roadmap.md), [roadmap](../ROADMAP.md), [RFC process](../RFC_PROCESS.md).

## Decision requested and non-goals

Adopt a small local, foreground-supervised coordinator. Proposed implementation uses Node and its built-in SQLite facility behind a local store interface, with no new service dependency. The repository's executable configuration remains the toolchain authority. The store owns task custody and attempts, not product policy or programme completion.

Keep one constitution and one Nemosyne skill source under `.agents/skills`. No `.claude/skills` mirror or per-agent skill copies. Select task/role views from shared sources.

Version one excludes unattended background scheduling, multi-host writers, self-modifying permissions, autonomous product/research prioritisation, automatic publication/merge/deployment, and global skill/plugin cleanup. Native provider execution and OpenRig retirement are separate qualification steps. Preserve existing live sessions, permissions, credentials and main-checkout changes pending an exact migration approval.

## Options considered

- Retain OpenRig: existing continuity and queues are useful, but the owner chose to replace its Nemosyne integration.
- Local deterministic coordinator (recommended): small state surface, explicit supervision, inspectable evidence and reversible rollout.
- Always-on distributed organisation: adds scheduling, partition, authority and recovery problems before basic delivery is qualified; defer.

## Establish working artifacts from the existing project

Before implementing custody/schema machinery, review existing governing documents, active specifications, actual production boundaries and owning tests. Reuse and reconcile the current artifacts; do not create fresh generic Vision/Constitution/Spec files or infer implemented behaviour from prose. The baseline is a source-and-evidence map, not a new authority over the project.

| Working artifact | Existing basis | Baseline action |
| --- | --- | --- |
| Vision / constitution | [Definitive Vision](../Nemosyne_Definitive_Vision_and_Roadmap.md), [AGENTS.md](../../AGENTS.md) | Check precedence and consequential contradictions against accepted ADRs and actual code/configuration. Preserve owner intent; propose material amendments rather than rewrite it to match code. |
| Specifications | [architecture reference](../ARCHITECTURE.md), [active documentation index](../PROJECT_DOCS_INDEX.md), [RFCs](../rfcs/), [ADRs](../architecture/decisions/), and scoped work documents | Identify which artifacts define the current intended contract, which are proposals/history, and which claims have code/evidence support. Reconcile accepted/superseded metadata with decision provenance. No single replacement mega-spec. |
| Task / delivery record | [roadmap next-work/ownership](../ROADMAP.md), its linked work documents, PR/branch records, existing OpenRig obligation | Establish a bounded manual working record tied to governing outcome/specification, owner, scope, candidate, blockers and next action. Preserve custody/provenance when later imported into the store; backlog prose is not an assignment. |
| Evidence record | Real checks/CI/PR artifacts, [review-finding ledger](../../governance/review-findings.json), [readiness obligations](../../governance/production-readiness.json), linked qualification reports | Record exact candidate/specification identity, command/environment, observed result, artifact identity, evidence class and limitations. Existing reports are leads until their underlying artifacts and applicability are checked. Do not invent missing evidence. |

For each material claim in the selected baseline, trace intended invariant → owning production entry/call path → relevant tests → actual evidence or explicit unrun/qualification gap. A focused sample does not establish whole-project correctness. Engineering task-verification records reference, but do not replace or mint, Rust-owned scientific evidence receipts or governed physical/human qualification.

Use the existing documentation index/manifest to expose artifact roles, lifecycle and links after review. Keep task custody in the future operational store and programme sequencing in the roadmap. The baseline exit requires a reviewed artifact map, explicit unresolved decisions, one agreed exemplar task/evidence chain and demonstrated skill use; passing only structural link checks is insufficient.

## Skills consume the artifacts as working inputs

Each admitted task carries a context manifest with the current governing contract/outcome, specification/ADR revisions, allowed scope, selected skills and relevant evidence. Skill outputs retain these bindings rather than restating policy or generating a new unsourced status narrative.

| Shared skill | Working inputs | Required handoff/output |
| --- | --- | --- |
| [Delegation](../../.agents/skills/agent-swarm/SKILL.md) | Admitted task, governing revision, allowed paths/actions, relevant invariants, evidence and resource constraints | Bounded lane assignment, custody and revision-bound evidence handoff |
| [Runtime review](../../.agents/skills/nemosyne-runtime-review/SKILL.md) | Task/specification invariants, immutable candidate, current production path and existing evidence | Falsifiers, findings/disposition, exact candidate/source references and limits; no self-promotion of findings |
| [Spatial accessibility](../../.agents/skills/vr-accessibility/SKILL.md) | Accepted interaction specification/ADRs, actual treatment/runtime and prior qualification | Software checks plus explicitly open device/human obligations; target intent is not implementation evidence |
| [PR hygiene](../../.agents/skills/github-hygiene/SKILL.md) | Task/candidate, applicable accepted specification, risk tier and actual check/review evidence | Consistent PR-body preflight and separately obtained integration/promotion evidence |

Add explicit input/output references to the existing skills and test them with bounded application scenarios. Inspect available specification-development/review procedures before choosing to add a new shared skill; avoid duplicating an installed workflow or treating a model-only consistency opinion as acceptance. Skill adapters select context from the shared source, not per-agent copies.

## Spec Kit adoption decision

Spec-driven practices are selected; [GitHub Spec Kit](https://github.com/github/spec-kit) is not selected or installed by this proposal. Its documented constitution/specification/plan/task workflow is a candidate to reuse, not an obligation to create a second constitution or parallel artifact hierarchy.

Before building bespoke upstream workflow components, compare a pinned Spec Kit integration with the existing procedures on one representative Nemosyne change. First inspect source and planned generated files without executing installation or downloaded instructions. Assess artifact ownership, preservation of AGENTS.md, shared-skill support, native compatibility, drift checks, dependencies, maintenance and context cost. Present the concrete file/setting effects and recommendation; obtain approval before installation/initialisation or broader integration changes. No new `.specify` constitution, provider or workflow is inferred from agreeing to SDD principles.

## Specification development and decision authority

The cycle is authorised outcome → draft specification → investigation/experiments → RFC where the existing threshold applies → adversarial specification review → accepted specification/relevant ADRs → implementation → verification → adversarial implementation review → delivery evidence.

A specification identifies purpose, observable behaviour, invariants, ownership/interfaces, failure/recovery/compatibility, non-goals, dependencies, acceptance scenarios and required evidence. Specification review attacks meaning, feasibility, ambiguity, missing cases and whether a wrong implementation could satisfy the proposed tests. Its disposition is ready for bounded implementation, needs revision, requires a decision, or requires an experiment. Agreement among agents is not acceptance authority.

Agents may investigate, challenge, refine drafts and propose amendments within an authorised outcome. A material change to scope, invariant, acceptance, architecture, scientific meaning or authority requires an attributable decision from the appropriate owner; implementation cannot redefine success. An unchanged correct specification can support an ordinary code repair without mandatory specification rewriting.

Record acceptance against an exact specification revision/digest and an attributable decision reference. Preserve accepted rationale; material changes create a reviewed successor revision. An ADR records an accepted durable choice, independently of its implementation status. ADR/RFC process amendments needed to formalise acceptance timing are a separate reviewed documentation change, not silently introduced by this RFC.

Mechanical checks may reject invalid evidence or mark it stale. They may not independently decide scientific meaning or accept a new product direction. Device/human claims retain their existing evidence boundaries.

## Core identities and transitions

Every task references an authorised outcome, governing contract revision, relevant decisions, allowed actions/paths, risk tier, owner, acceptance/evidence requirements, resource envelope and stopping condition. An accepted outcome contract can authorise specification development; its evolving target draft is an output, not an accepted implementation contract. Implementation requires the accepted behavioural specification. Changes to an authorised target draft do not by themselves revoke the unchanged governing outcome contract, but evidence about that draft remains revision-bound. Task custody is distinct from semantic ownership and review responsibility.

Task states: proposed, admitted, running, verifying, reviewing, candidate-ready, delivered; exceptional states: blocked, failed, cancelled. Draft specification state is not task admission. Review may be explicitly not-required for a valid low-risk exemption, with its reason retained. Candidate-ready is a local reviewable result; delivered requires actual authorised integration evidence.

Every attempt has a unique identity/generation. Results bind task, attempt, source identity and artifact digests. Head or relevant governing-contract changes invalidate affected evidence; record why rather than erase history. Read/status commands revalidate governing-source identity and expose effective stale authorisation without rewriting historical task state. A progressing command must revalidate at its transition boundary and refuse stale authority. Source observations are timestamped snapshots, not an instantaneous filesystem-monitoring guarantee. A reviewed amendment/re-admission binds a new governing revision and preserves the previous custody/events. Uncommitted work is identified by a content/patch digest and cannot become promotable evidence until bound to an immutable candidate.

State and append-only events update atomically. Duplicate deliveries cannot repeat a durable transition. On restart reconcile actual processes, Git and artifacts before retrying. An expired reservation does not prove a writer has stopped: unknown custody blocks replacement. Use one forward writer unless the roadmap authorises disjoint work. No distributed fencing claim follows from a local database lease.

## Model routing and resource admission

Routing is a decision attached to each cognitive task, not a fixed model for an entire agent role. Start with deterministic tooling where it suffices. Proposed capability classes are bounded extraction/classification, ordinary coding/debugging, specification/design reasoning, and independent consequential review. Economic tiers are a policy choice; price or model agreement does not establish competence.

The owner-approved task admission binds cognitive class and required capabilities. Route assessments derive these bindings from the task and cannot downgrade or override them; classification changes require explicit reviewed re-admission or a linked replacement task. A cognitive attempt records task class/risk, required capabilities, approved provider/data destination, actual model identity/configuration, selected route and reason, resource envelope and escalation rule. Runtime defaults are not proof of the model actually used. No concrete model/provider or numeric budget is selected here.

Select only from an owner-approved route policy whose candidates are qualified for the task class. Missing capabilities or unqualified routes block dispatch or remain an explicitly supervised path. Escalation requires a declared trigger and stays inside approved destinations and allowance; no silent provider/model fallback. New paid capacity or increased authority requires approval.

Record actual usage/cost when reliably available and unknown values explicitly. Subscription limits differ from metered spend; token estimates are not cash enforcement. Unknown billable state blocks additional paid dispatch. Native processes with unrestricted credentials can bypass advisory limits, so version one does not claim hard spend/permission isolation without separately qualified host controls.

Qualify routes on representative Nemosyne tasks using accepted outcomes, independently found defects, retries, latency, actual cost/usage and owner intervention. Freeze evaluation/acceptance before trials. Do not install providers or run paid benchmarks from this RFC alone.

## Tool building and token economics

Here token economics means the operational cost of model context, output, retries and coordination; it is not a cryptocurrency or token-incentive scheme. Adopt the following principles without selecting numeric allowances or new providers.

- **Reuse before build:** inspect repository and approved vendor tooling before proposing a replacement. A repeated mechanical task, repeated context reconstruction or expensive ambiguous handoff is a candidate for a small deterministic tool, not an automatic reason to build a framework.
- **Bounded investment:** a tool-building task identifies the authorised outcome, recurring operation, expected reuse, current manual/model baseline, build/qualification/maintenance cost, failure modes and stopping condition. Compare expected total lifecycle cost and accepted quality with continuing the baseline. Future savings are estimates until demonstrated; tool count or code volume is not value. For a small helper, keep this rationale in the existing task/PR; do not require a new ADR, standalone review plan or benchmark campaign merely to justify building it. Owner approval is needed for new scope, capacity, dependencies or authority outside the existing mandate.
- **Tool contract:** explicit typed inputs/outputs, declared effects/capabilities, bounded resources/time, deterministic or provenance-bearing behaviour, reproducible failure diagnostics and a supported invocation. Return compact structured results and stable references/digests to full artifacts; preserve material errors and evidence rather than hiding them to meet an output cap.
- **Independent qualification:** test known-correct, known-invalid and boundary cases through the actual entry point and owning production path. A generated tool, self-written test or model opinion does not become an oracle by self-registration. Pin the admitted tool revision; relevant changes invalidate qualification. Rust/WASM retains canonical scientific and scale-sensitive computation; a cheap helper must not become shadow analytics.
- **Maintain or retire:** retain ownership, usage and failure observations. Revisit expected reuse and retire unused/unsafe tooling instead of paying indefinite maintenance/context cost. Retirement preserves relevant obligations and evidence.
- **Context economy:** select only the required shared skills/source spans; use source-revision-aware manifests and cached deterministic derivations where valid. Avoid repeated complete histories, unchanged-status model wakes and duplicate reviews without distinct failure classes. Required exact-head checks/reviews remain binding; caches cannot bypass their invalidation rules.
- **Progressive investment:** screen ideas cheaply, then use bounded experiments before production implementation. Choose the cheapest qualified route for the admitted task; escalate only on declared triggers within approved allowances. Refusal or stopping is preferable to repeatedly spending on an unchanged blocker.

Account per task, phase and attempt for input/output usage, provider-reported cached/reasoning usage where available, model/tool calls, retries, latency, metered cost, subscription allowance and owner intervention. Separate provider-reported, locally estimated and unavailable observations; unknown values are not zero. Do not price subscriptions as per-call cash or assume that the highest price tier reduces total cost. Preserve the rate/source/revision used for any monetary calculation and avoid double-counting provider totals and breakdowns.

A usage observation binds task/attempt/route identity, observation source/time, units, provenance/measurement class and optional reported quantities/cost. Missing dimensions remain explicitly unknown. Core v1 can validate/import fixture observations; actual native collection, reservation and enforcement require later adapter qualification. No paid benchmark or actual spend is authorised by a fixture.

Before claiming efficiency, compare representative accepted outcomes against a frozen baseline with equivalent acceptance and assurance. Report total observed usage/cost, owner effort, rework/defects and quality outcomes; show predicted future avoided work separately from measured net savings. A tool's estimate of avoided whole-file reads is not end-to-end economic evidence. Numeric ceilings, escalation allowances and acceptable trade-offs remain owner decisions before execution.

## Foreground execution and result contract

An explicit run command stays in the foreground and supervises one phase attempt at a time. It advances an already-admitted task through authorised phases until candidate-ready or a real blocker. Ordinary phase transitions need no repeated owner confirmation; new outcomes and unapproved external effects remain outside scope. The owner can start, resume or cancel the bounded run. No detached worker/daemon in version one.

A supported adapter emits or collects a versioned structured result: task ID, attempt ID/generation, starting source identity, proposed outcome, candidate commit where applicable, summary, blocker/continuation and artifact references/digests. Missing, malformed, mismatched or stale output blocks result validation. Exit zero or conversational 'done' is not acceptance.

Worker output is a claim. The controller checks its own admitted identity, real Git candidate/scope and artifact identity, then runs authorised verification commands separately from worker self-reports and obtains applicable review. Worker output cannot choose new commands, change budgets/permissions or set delivered. Host-level tamper resistance is unqualified; initial operation remains supervised.

## Context and status projections

Prepare a compact task/role context view from the exact contract, specification, relevant ADRs, selected shared skills and evidence pointers. Record revisions/freshness; do not duplicate editable policy or put full histories in every prompt. Manual shared-skill reading remains valid where native discovery is unavailable.

A deterministic status view shows outcome, custody owner, candidate/specification revisions, state, blocker/continuation, next permitted action, evidence/review disposition, usage or unknown values and last reconciliation. Roadmap priorities remain owner-controlled. Any generated operational sections retain source/reconciliation identity; task state never automatically closes roadmap milestones or findings.

## OpenRig retirement and rollback

Inventory and preserve necessary Nemosyne obligations and evidence references without copying credential stores or publishing transcripts. The observed blocked obligation `qitem-20261017192731-f4207d3e` waits on `external:owner-provider-choice`; its prior rate-limit observation does not establish current provider health. Re-read source state at migration time.

Import linked custody and verify read-back before quiescing/cancelling the old obligation. Prepare an exact manifest of affected sessions, hooks, managed blocks, projections, source hashes and configuration preimages. Prevent reinjection before applying cleanup. Existing prepared patches are not migration execution.

Some OpenRig hooks reside in user-level Codex settings and main-checkout Claude local settings. Remove only proven Nemosyne wiring; shared daemon/kernel, vendor installations and other-project effects need separate scope/approval. Do not infer permission to delete `.openrig`, uninstall the CLI or stop running sessions. Rollback restores preimages and reconciles custody without resuming two writers.

## High-risk implementation contract and acceptance

- **Invariant:** only the currently authorised specification/task/attempt and authoritative evidence can advance work; worker self-report, stale identity, model confidence or queue completion cannot create delivery authority.
- **Authority/path:** existing repository governance owns decisions and promotion; the real coordinator CLI/store/runner owns local custody and validation. Tests must exercise those entry points.
- **Failure modes:** draft acceptance inferred; specification/head drift; duplicate result; crash between event/state writes; lost writer custody; worker-forged success; unqualified model route; budget/destination escalation; OpenRig obligation loss or reinjection.
- **Falsifiers:** real CLI and SQLite tests for rollback/reopen/concurrent claims; stale/forged envelopes and acceptance references; specification-change invalidation; unsupported route refusal; bounded fixture-runner failure/restart; exact migration read-back and rollback. Real native readiness remains separate from fixture evidence.
- **Non-goals:** no product/device/human completion claims, no security certification from local cooperative controls, no autonomous authority mutation or live migration from passing core tests.

Rollout: integrate the reviewed foundation; build/test custody and status; qualify the foreground runner with controlled fixtures; approve/qualify an actual provider adapter; run one owner-selected outcome; then review retirement and any background operation. A successful bounded trial does not establish general factory autonomy.

## Consequences and resulting ADR

A local store adds migration/backup/recovery obligations but removes the need for an LLM to maintain task/status bookkeeping. Traceable specifications and routes reduce ambiguity while preserving independent acceptance. Upfront contracts and qualification cost effort; keep small changes proportionate and avoid duplicate status documents.

Accepted bounded decisions are recorded below; implementation and qualification remain separate from acceptance. The first bounded implementation plan is [delivery core](../work/NEMOSYNE_DELIVERY_CORE_PLAN.md).

## Resulting bounded decision

[ADR0015](../architecture/decisions/0015-local-delivery-control-core.md) records the accepted control-core architecture. Future runner/retirement decisions remain separate.

**Prior art:** specification lifecycle informed by GitHub Spec Kit (`github2026speckit` in [references](../research/references.bib)); pinned footprint evaluation is in the core plan. No upstream code incorporated or framework installed.

[ADR0016](../architecture/decisions/0016-foreground-fixture-runner.md) and the [runner plan](../work/NEMOSYNE_FIXTURE_RUNNER_PLAN.md) extend the closed core with fixture-only transitions and explicit schema migration. They do not authorise native agents, provider budgets or production delivery promotion.
