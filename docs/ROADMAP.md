# Nemosyne Roadmap

> **Canonical implementation-status and execution index.** Product/research direction remains governed by [Nemosyne Definitive Vision and Roadmap](Nemosyne_Definitive_Vision_and_Roadmap.md). This file deliberately contains only current state, dependency order, ownership constraints and links to bounded work documents. Historical detail lives in the [roadmap historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md).

## Roadmap hygiene contract

1. Keep `docs/ROADMAP.md` below **20,000 characters**. CI enforces the cap.
2. New non-trivial work gets a focused file under `docs/work/` (or an existing scoped programme/RFC document) containing purpose, scope, evidence, exit/STOP criteria and dependencies. The roadmap gets one concise row linking to it.
3. Do not paste PR changelogs, incident narratives, experiment transcripts, implementation detail, completed checklists or historical rationale into this file.
4. When work completes, update its task/spec with final evidence, reduce/remove its live roadmap row, and append a concise completion record to the single [historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md). Do not create another roadmap-history file.
5. A roadmap status line states only **status + next dependency/action + link**. Mutable review-finding status remains generated from its ledger.
6. Agents must read this contract before editing the roadmap. If detail does not change sequencing or current status, it belongs in the linked document, not here.
7. Prefer small task documents, normally one concern and well under 150 lines. Split work when a file starts mixing independent experiments or promotion gates.

Engineering rules: [AGENTS.md](../AGENTS.md). The historical ledger preserves the pre-compaction roadmap verbatim.

## Status snapshot - 26 December 2026

**Review bases** · Investigation `main@547be990` and Moneta `main@05c5f2fa`. The Chromium exit covers the normal journey. Switching, late replies and recovery remain open.

- Architecture 2027 foundation contracts are integrated (#936–#938); accepted contracts alone do not promote product capabilities.
- **P1-TEC / FM0 remains active**. Governed replay/consumer-policy work is substantially landed; remaining evidence-identity, calibration/qualification and downstream evidence-reference closure must remain fail-closed. See [RFC 0009](rfcs/0009-persisted-governed-evidence-replay.md).
- **UXR0-UXR3 are at bounded software exits. UXR4/UXR5 remain physical-evidence open.** See [UXR programme](roadmap/P1_UXR_SEMANTIC_EFFICIENCY_UX_RUNTIME_AND_VERIFICATION.md) and [Quest validation operations](roadmap/P1_QV_QUEST_VALIDATION_OPERATIONS.md).
- **Full Moneta remains IMPLEMENTATION PARTIAL.** FM1/FM2 headless and Chromium direct-loop implementation landed (#1020, #1069); human/device validation is open. FM5 failed its proxy value gate (#1024), and DSE6 synthetic evidence cannot establish physical/human/resource claims.
- **Quest Compute Acceleration** runs in parallel when disjoint. QCA0’s operator-accepted Quest 3S baseline remains a governed `INVALID_RUN`. Repeat on hardware. QCA1–QCA4 attribution and comparisons remain open. [QCA index](work/quest-compute/README.md).
- **Memory Palace authority cleanup is complete:** ADR-0012/#964 retired the duplicate store; the palace projects `InvestigationAggregate`.
- **scriptc is parked for Quest/WebXR.** It may be reconsidered only for a real native CLI/sidecar/tool deployment with measured benefit. See [scriptc evaluation](roadmap/SCRIPTC_NATIVE_TYPESCRIPT_EVALUATION.md).

Current order:

```text
P1-TEC / FM0 finite evidence closure
  -> applicable grounded-evidence gates for each downstream claim
ADR-0013 accepted minimum architecture; DSE1-DSE3 implementation landed
  -> DSE6 real production/device/resource/human qualification remains open
FM1/FM2 next -> T01–T04 investigation integrity -> MF01–MF04 semantic repairs
  -> T05–T06 -> MF05–MF06 -> T07–T14 follow-ups. Human/device qualification remains open.
FM5 value gate failed -> advisory design reassessment before renewed value qualification
conditional only: DSE4 multi-dataset / DSE5 runtime intelligence
parallel when disjoint: UXR4/5 physical qualification + QCA physical attribution/controlled probes
  QCA6-A1 in the next QCA batch (loopback only, independent of the device gates)
then: P1-WP -> P1-WQ -> PT9/PT10
```

**DC0–DC9 / LGD** — planned; QCA6-A1 next QCA batch; DC0 physical baseline; early DC8a. [DC](work/DISTRIBUTED_COMPUTE_CAPABILITY_EXPANSION.md), [LGD](work/LAYERED_DATASPHERE_ROADMAP.md), [SR](work/SOFTWARE_REUSE_PROTOTYPES.md) (disjoint IEG→SR11→SR2→SR3).

## Forward dependency spine

| Work | Status | Next action / dependency | Detail |
| --- | --- | --- | --- |
| **P1-TEC / FM0 trustworthy evidence** | **ACTIVE** | Finish finite evidence identity/calibration/consumer qualification required by claim-bearing downstream work. | [RFC 0009](rfcs/0009-persisted-governed-evidence-replay.md), generated RF table below |
| **FM1 perspective/context** | **INTENT PATH LANDED / SELECTION OPEN** | T01 must commit the selected question and hypothesis together. Comprehension and broader perspectives remain open. | [Exit evidence](work/FM1_FM2_EXIT_QUALIFICATION.md) |
| **FM2 alternative-aware / Road Not Taken** | **DIRECT LOOP LANDED / CONTINUITY OPEN** | #1069 covers the normal Chromium path. T02–T04 must reject stale replies and restore intent locally and from files. Human and Quest checks remain open. | [Exit evidence](work/FM1_FM2_EXIT_QUALIFICATION.md), [ADR-0012](architecture/decisions/0012-memory-palace-graph-authority.md) |
| **FM3 Forma / L2-FORMA-1** | **STATIC SLICE LANDED / EMBODIMENT OPEN** | #960/#961 cover static adoption and replay. Keep MF02–MF03 fidelity checks. Test a [whole-dataset investigation](work/moneta-forma/README.md#what-changed-inside-a-stable-whole) at the FM3 decision. | [Incremental plan](roadmap/P1_FULL_MONETA_INCREMENTAL_CAPABILITY_PLAN.md) |
| **FM3/4 composition and resolution / L2-FORMA-2 + L4-RUNTIME-BUDGET** | **IMPLEMENTATION LANDED / QUALIFICATION OPEN** | #962 covers broker identity and generation guards. MF04–MF05 address direct alternatives and emitted channels. Device evidence remains open. | [Incremental plan](roadmap/P1_FULL_MONETA_INCREMENTAL_CAPABILITY_PLAN.md) |
| **FM5 System-1 assistance** | **STAGE 1 VALUE GATE FAILED / ADVISORY DESIGN REASSESSMENT** | #1024 pins zero positive utility deltas on the pilot cases; #1025 adds report-only scaled exploration, not a passing gate. Reassess advice/objective coupling before seeking renewed proxy, investigator and target-device value evidence. | [Value qualification](work/FM5_VALUE_QUALIFICATION_PLAN.md) |
| **FM6 human refinement / Forma knowledge** | **BOUNDED BATTERY LANDED** | #980 covers holdout gates, prior identity, frozen mode and rollback; no human outcome claim follows from this battery. | [Incremental plan](roadmap/P1_FULL_MONETA_INCREMENTAL_CAPABILITY_PLAN.md) |
| **FM7 searching / synthesizing Moneta** | **BOUNDED BATTERY LANDED** | #983 covers admissible graphs, advisory bypass, Pareto/handoff gates and Research Mode invariance; broader analytical/device claims need their own evidence. | [Incremental plan](roadmap/P1_FULL_MONETA_INCREMENTAL_CAPABILITY_PLAN.md) |
| **FM8 full Moneta / controlled adaptive representation** | **IMPLEMENTATION PARTIAL / INTEGRATED QUALIFICATION OPEN** | FM1/FM2 Chromium integration (#1069) joined the dual-mode core. SHADOW-0017 original fallback verified fixed; closure still requires human comprehension, DSE6 device/production evidence, FM5 measured utility and integrated V3.1 exit. | [Full Moneta audit + dual-mode addendum](review-plans/FULL_MONETA_COMPLETENESS_AUDIT_2026-10-04.md) |
| **FM-DSE minimum dataset embodiment** | **DSE1–DSE3 LANDED / DSE6 QUALIFICATION OPEN** | The synthetic DSE6 battery exercises bounded plan compilation and mocked traversal; it does not establish physical Quest behavior, dataset-scale compute, measured memory/leak freedom, or human semantic recovery/accessibility. Acquire attributable production/device/human evidence before completion; DSE4/5 remain conditional. | [RFC 0012](rfcs/0012-minimum-nemosyne-architecture.md), [ADR-0013](architecture/decisions/0013-minimum-nemosyne-architecture.md), [DSE6 battery](work/DSE6_QUALIFICATION_BATTERY.md) |
| **UXR4/UXR5 device qualification** | **EVIDENCE ACQUISITION OPEN** | Capture attributable Quest interaction/render/resource/comfort evidence when hardware is available. | [UXR programme](roadmap/P1_UXR_SEMANTIC_EFFICIENCY_UX_RUNTIME_AND_VERIFICATION.md) |
| **P1-WP → P1-WQ** | **BLOCKED BY REQUIRED UXR/ASSURANCE CLOSURE** | Productionize web surfaces, then ordinary-browser investigator qualification. | [Product transition plan](roadmap/P1_PRODUCT_TRANSITION_PLATFORM_AND_LEARNING_PLAN.md) |
| **PT9/PT10 learned/private-preview work** | **DOWNSTREAM** | Requires WQ and finite evidence closure appropriate to the promoted claims. | [Product transition plan](roadmap/P1_PRODUCT_TRANSITION_PLATFORM_AND_LEARNING_PLAN.md) |

Use **one owner-controlled forward tranche**. Parallel work must be disjoint. High-risk changes require pre-implementation falsifiers and independent post-implementation review under [AGENTS.md](../AGENTS.md).

### FM-DSE delivery and remaining evidence

[ADR-0013](architecture/decisions/0013-minimum-nemosyne-architecture.md) governs the four subsystems despite RFC 0012’s proposed label. DSE1–DSE3 landed. Repair specific gaps without reopening those tranches.

DSE6 still needs production Worker, physical latency, budget, memory, endurance and investigator evidence for semantic recovery and accessibility. Synthetic `CONTINUE` is a development signal only. [Battery scope](work/DSE6_QUALIFICATION_BATTERY.md)

DSE4 multi-dataset comparison and DSE5 runtime proposal/search remain conditional: reopen only for a named blocking research task or measured incremental value, with separate authorization and evidence. Existing deployment/readiness obligations remain governed by their accepted contracts and registry.

### Next work and ownership

Roles guide routing only. Record assignment, branch/worktree, blockers and PR in the configured task queue with the roadmap ID and spec.

| ID / priority | Next bounded action and gate | Responsible role | Assignment |
| --- | --- | --- | --- |
| **TEC/FM0 — dependency first** | TEC1 [policy refusals](work/TEC1_REAL_KERNEL_REPLAY_REFUSALS.md), TEC3 [null cases](work/TEC3_REAL_WASM_STATISTICAL_NULL_CONTROLS.md), [Pearson guard](work/TEC3_PEARSON_UNDEFINED_RECEIPT_GUARD.md) landed. Typed capture-refusal diagnostics landed (#1054); wider calibration and governed consumer-scope decision remain open. | Evidence/runtime specialist | Unassigned |
| **FM8-BIND — LANDED** | [RFC 0013](rfcs/0013-fm8-composition-evidence-binding.md) strict binding (#1056) plus independent SHADOW-0017 original-defect verification (10 Nov) landed; broader assurance remains open. | Representation specialist | Unassigned |
| **DSE6 — evidence closure** | Replace synthetic-only completion evidence with the [production/device/human qualification](work/DSE6_QUALIFICATION_BATTERY.md); coordinate shared hardware with UXR/QCA. | Runtime + XR/research qualification specialists | Unassigned |
| **FM1/FM2 — next repair batch** | [T01 then T02–T04](work/investigation-repair/README.md). Require all 11 cases and the combined journey. [Binding](work/FM2_RUST_DIRECT_DISTRIBUTION_BINDING_V1.md) | Investigation, runtime, replay and XR research | Unassigned |
| **Moneta / Forma — planned** | After T04, [MF01–MF04](work/moneta-forma/README.md) block reliance on affected views and feedback. Then T05–T06, MF05–MF06 and T07–T14. [Review](review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md) | Representation and interaction | Unassigned |
| **FM5 — revise before promotion** | Reassess failed proxy results under the [value plan](work/FM5_VALUE_QUALIFICATION_PLAN.md); any behavior fix needs its own contract and owner-approved evaluation bar. | Representation + scientific-method specialist | Unassigned |
| **QCA6-A1 — next batch** | Compare direct and Mac-hosted density reads on [loopback](work/quest-compute/QCA6_MAC_ASSISTED_ANALYSIS.md). No headset required. | Analytical runtime specialist | Unassigned |
| **QCA0/QCA4 — parallel when disjoint** | Correct governed baseline attribution and compare landed rendering changes on physical Quest; use the [QCA handoff](work/quest-compute/QCA0_BASELINE.md). | Performance specialist + device operator | Unassigned |
| **UXR4/UXR5 — physical evidence** | Capture remaining attributable interaction/resource/comfort evidence under [Quest operations](roadmap/P1_QV_QUEST_VALIDATION_OPERATIONS.md). | XR qualification specialist + device operator | Unassigned |
| **UX-HOME — specification review** | Review the detailed stationary-workspace/Home specification under owner-approved [RFC 0014](rfcs/0014-stationary-workspace-and-explicit-home.md); runtime/device qualification is still open. | Product owner + interaction specialist | Unassigned |

The owner/lead records the selected tranche before coding. Listing a task grants no parallel execution rights. Follow [OWNERSHIP.md](OWNERSHIP.md). Promotion requires verification and review evidence regardless of queue state.

## Quest Compute Acceleration — individual tasks

Rust/WASM retains analytical authority. Standalone browser/WebXR remains the default.

| ID | Status | Dependency | Task |
| --- | --- | --- | --- |
| **QCA0** | **ENGINEERING BASELINE CAPTURED / GOVERNED RERUN OPEN** | Historical `INVALID_RUN` remains; exclude pre-fix dispatch-only load timings | [Quest performance baseline](work/quest-compute/QCA0_BASELINE.md) |
| **QCA1** | **HOTSPOT AUDIT FIRST** | Baseline does not establish a dominant eligible kernel; SIMD work requires attribution | [Rust/WASM SIMD128](work/quest-compute/QCA1_WASM_SIMD.md) |
| **QCA2** | **CORRECTED MEASUREMENTS REQUIRED** | Measure real load completion and main-thread costs before selecting offload | [Worker/main-thread offload audit](work/quest-compute/QCA2_WORKER_OFFLOAD.md) |
| **QCA3** | **BLOCKED_BY QCA2 MEASUREMENTS** | prove transfer/synchronization cost matters | [Transferable buffers, memory and WASM threads](work/quest-compute/QCA3_TRANSPORT_THREADS.md) |
| **QCA4** | **BOUNDED CHANGES LANDED / PHYSICAL COMPARISON OPEN** | Low-triangle markers (#979) and operator glyph hygiene (#986) merged; physical frame/legibility/selection benefit remains unqualified | [WebXR rendering fast wins](work/quest-compute/QCA4_WEBXR_RENDERING.md) |
| **QCA5** | **EXPERIMENTAL AFTER QCA0** | select one measured non-authoritative parallel workload | [WebGPU compute spike](work/quest-compute/QCA5_WEBGPU_COMPUTE.md) |

QCA1, QCA2 and QCA4 may run concurrently only when their files/ownership do not collide. No Quest performance claim closes from desktop/simulator evidence alone.

## Support loops

| Loop | Status | Authority / rules |
| --- | --- | --- |
| **Delivery fixtures** | **PR REVIEW** | [Serial runner qualification](work/NEMOSYNE_FIXTURE_RUNNER_PLAN.md) |
| **Adversarial Shadow Review (ASR)** | **READY / advisory** | Candidates require independent validation before becoming obligations. [Shadow governance](../governance/shadow/README.md) |
| **Recursive Falsification Laboratory (RFL)** | **READY / advisory** | Additive falsification only; no production repair/self-adjudication. [Iteration contract](../governance/rfl/iteration-contract.md) |

Validated critical/high findings pre-empt affected feature work. Candidate findings do not. Agents should inspect their assigned validated findings before selecting ordinary work.

## Parked / conditional paths

| Path | Status | Re-open only when |
| --- | --- | --- |
| **scriptc** | **DEFERRED FOR QUEST/WEBXR** | Native CLI/sidecar/tool target plus demonstrated T0-T2 parity and operational benefit. [Plan](roadmap/SCRIPTC_NATIVE_TYPESCRIPT_EVALUATION.md) |
| **Native Quest/Hexagon** | **UNSCHEDULED** | Browser/WASM/render optimization misses a measured requirement native could meet. [Quest SoC report](architecture/QUEST3_SOC_ARCHITECTURE_PERFORMANCE_REPORT.md) |
| **World-model substrate** | **UNSCHEDULED** | Named evidence-triggered problem beyond bounded Forma/System-1/System-2. MBI-04 offline reference (#1113), no L3 qualification. |
| **Forkable metaphors** | **PROPOSED / UNSCHEDULED** | [RFC 0016](rfcs/0016-forkable-metaphors.md): review governed visual authoring before scheduling implementation. |

## Completed / historical status

Only completion state belongs here; detailed archaeological material is in the [single historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md).

| Area | Status | Detail |
| --- | --- | --- |
| Progressive Disclosure / Stream A | **VERIFIED COMPLETE / STOP** | [Historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md) |
| Relationship Graph V1 / Stream B | **VERIFIED COMPLETE / STOP FOR FIRST FAMILY** | [Historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md) |
| Visible Investigator C1-C4 | **IMPLEMENTATION LANDED; physical qualification remains elsewhere** | [Historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md) |
| PT0-PT8 | **LANDED AT BOUNDED EXITS** | [Product transition plan](roadmap/P1_PRODUCT_TRANSITION_PLATFORM_AND_LEARNING_PLAN.md) |
| A27-0/A27-1 + L0/L1/L2 foundation contracts | **LANDED / ACCEPTED** | [Architecture 2027 review](architecture/ARCHITECTURE_2027_REVIEW.md) |
| Pre-compaction roadmap records, incidents, PR-by-PR history, old stream checklists | **ARCHIVED** | [Historical ledger](archive/ROADMAP_HISTORY_THROUGH_2026-10-03.md) |

## Mutable review-finding status

<!-- REVIEW_FINDINGS_STATUS:BEGIN -->
> **Generated review-finding disposition.** Mutable RF status is owned by `governance/review-findings.json`; edit the ledger, not this table.

| Finding | Severity | Status | Current disposition |
| --- | --- | --- | --- |
| RF-037 | Critical | `VERIFIED COMPLETE` | Single-replica live admission is verified; multi-replica replay safety remains the explicit RDO-007 deployment obligation. |
| RF-038 | High | `VERIFIED COMPLETE` | Exact role allow-list and production-path rejection evidence are verified. |
| RF-039 | High | `VERIFIED COMPLETE` | Production FileLoader -> Atlas -> Rust -> Dataset policy consolidation, pre-read gating, and adversarial live-path tests are verified. |
| RF-040 | High | `VERIFIED COMPLETE` | Client-wide TelemetryCollector and UXTraceRecorder default-off, revocation halt, and full-erasure contracts are verified; research study helper claims are honestly bounded. |
| RF-041 | Medium | `VERIFIED COMPLETE` | PR #619 removed the remote Three.js import-map/CSP trust and retained a production hygiene regression. |
| RF-042 | Low | `VERIFIED COMPLETE` | PR #647 neutralized C0/C1/ESC terminal control sequences and verified the regression on the promoted exact head. |
| RF-043 | High assurance gap | `VERIFIED COMPLETE` | Systematic hostile-input fuzz and property campaigns verify fail-closed parser and ABI boundary integrity with zero leaks or traps. |
<!-- REVIEW_FINDINGS_STATUS:END -->

## Agent update protocol

When an agent starts a task:

1. refresh `main` and state the exact base SHA in the task/PR;
2. claim one bounded task by roadmap ID in the task queue, recording the named assignee, branch/worktree and collision-sensitive files;
3. update the linked work document with implementation evidence, not the roadmap with narrative;
4. change the roadmap only when **status, sequencing, dependency or ownership** changes;
5. on completion, leave a short final evidence record in the task document and append one concise line to the historical ledger;
6. merge only with exact-head evidence appropriate to risk, then refresh before selecting the next task.

This keeps the roadmap small enough to coordinate humans and agents instead of becoming the project itself.
