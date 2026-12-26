# Moneta and Forma repair plan

The [26 December design review](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md) found that a correct calculation can lead to a misleading view. A researcher should be able to recover the required facts, distinguish observations from hypotheses and explain what changed after a critique.

[Live roadmap](../../ROADMAP.md#next-work-and-ownership) · [Verification cases](VERIFICATION.md) · [Investigation repairs](../investigation-repair/README.md) · [Engineering contract](../../../AGENTS.md)

## Architectural judgement

Keep one representation compiler with two responsibilities under [ADR-0013](../../architecture/decisions/0013-minimum-nemosyne-architecture.md). Moneta determines which facts the investigation requires. Forma proves how a particular view conveys those facts. Use the existing snapshot, admission, plan and investigation history. A second analytical authority or a new renderer would leave these failures in place.

| Owner | Required handoff | Reject or limit the result when |
|---|---|---|
| Investigation and Atlas | Committed question revision, purpose, perspective, measure, dataset and current activation | A reply belongs to an earlier selection or a restored runtime. |
| Rust/WASM | Bounded observations, typed domain, method, omissions and evidence | An observation, coordinate or source is unsupported. |
| Moneta | Required facts and allowable loss, checked against source and candidate before scoring | Support for a critical fact is unknown. Expose the missing fact and remedy. |
| Forma | Perceptual mapping, status, exact target and inverse lookup for each delivered element | Loss, adaptation or conjecture contradicts the admitted mapping. |
| Presentation and history | Accessible target, interaction, disclosed change and attribution | The user cannot identify the target or a supposed alternative changes only metadata. |

Keep the description of the scene and its permitted interactions independent of the rendering engine. WebXR remains the primary client. Moving analysis to a host leaves tracking, input and drawing on the headset. No platform migration, network service or Mac dependency enters these repairs.

## What changed inside a stable whole?

**Proposed FM3 investigation.** Give the researcher one dataset and ask, “What changed, what stayed the same, and how can you tell?” Hide individual row marks. Keep accessible equivalents, labels and exact inspection available. The [vision](../../SEMANTIC_EMBODIMENT_VISION_CLARIFICATION.md) calls for a dataset whose structure people can interrogate. All six repairs could pass while that experience remains absent.

Use two separate datasets with identical overall distributions. Each cell below gives counts in the low and high bands of the same measure. Each period is a fresh sample.

| Dataset | Period | Group A low / high | Group B low / high | Whole low / high |
|---|---|---|---|---|
| Reversal | Earlier | 80 / 20 | 20 / 80 | 100 / 100 |
| Reversal | Later | 20 / 80 | 80 / 20 | 100 / 100 |
| Stable control | Earlier | 80 / 20 | 20 / 80 | 100 / 100 |
| Stable control | Later | 80 / 20 | 20 / 80 | 100 / 100 |

Moneta must preserve both the overall distribution and the change in each group's distribution across periods, with independent support for each claim. Forma must give the researcher a way to perceive their relationship. One possible mapping follows.

1. **Open the whole.** Keep the combined outline in place. Pull its two constituent layers apart along a shared scale to see how each group contributes. Separating means grouping the same observations. It changes no data.
2. **Switch periods.** Keep both groups anchored. In the reversal case, each group's dominant band flips while the outline holds. In the control, neither flips. Do not imply paths taken by individuals, intermediate measurements or a cause.
3. **Challenge the conclusion.** Withhold one group-period and recompute all affected claims from the remaining evidence. Expose incomplete coverage and withhold the unsupported comparison. A missing group is never zero. Any permitted conjecture stays distinct from the observations.
4. **Verify and return.** Inspect one contribution down to its source records, then rejoin the layers. A critique opens a separate alternative. Restore the original question, place, period, selection and evidence through the Memory Palace.

The mapping is illustrative. Other forms qualify if the researcher can discover the same relationship before consulting exact counts. Preserve the same analytical operations through desktop and accessible controls. A scripted animation specific to these numbers cannot demonstrate the capability.

**When to apply it.** Use both cases to frame MF01. After MF04 trace the first comparison from import through admitted evidence to the rendered experience. If either claim lacks support, name the missing relation and keep FM3 open. After MF06 include adaptation, critique and restoration in the [FM3 decision](../../roadmap/P1_FULL_MONETA_INCREMENTAL_CAPABILITY_PLAN.md). Revisit the evidence before expanding FM7 search. This example leaves the [full dataset criteria](../../architecture/MONETA_DATASET_FIRST_SEMANTIC_EMBODIMENT.md) and [DSE6 qualification](../DSE6_QUALIFICATION_BATTERY.md) in force.

**How to judge it.** Software checks can verify the counts, invariant total, missing evidence and reversibility. Under [study governance](../../study/README.md), compare discovery against linked 2D views with the same data and operations. Keep case names hidden. Predeclare acceptable error and time margins. Record missed reversals, false alarms on the control, confidence on incomplete evidence and recall after returning. If the spatial mapping misleads or adds unacceptable effort, revise it or retain the simpler view. Keep human benefit and physical Quest performance open until measured separately.

## Delivery order

One implementation at a time. The [roadmap](../../ROADMAP.md) governs scheduling. Each link below describes a proposed change with its own tests, exit conditions and owner role. The last column records technical dependencies. Planning leaves every repair open.

| Order | Finding | Outcome | Needs |
|---|---|---|---|
| [T01–T04](../investigation-repair/README.md#first-batch) | Investigation integrity | Pass the existing 11 cases and combined journey before the Moneta batch. | Existing sequence |
| [MF01](MF01-critical-goals.md) | BLOCKER A | Require positive evidence for each critical property. | T01–T04 |
| [MF02](MF02-ordered-geometry.md) | BLOCKER B | Preserve typed interval order and recover every count. | MF01 |
| [MF03](MF03-exact-bindings.md) | BLOCKER C | Bind a proposal to the correct leaf and question revision. | MF02 |
| [MF04](MF04-alternative-identity.md) | BLOCKER D | Distinguish a decision, a delivered view and a feedback event. | MF01–MF03 |
| [T05](../investigation-repair/T05-measure-selection.md) and [T06](../investigation-repair/T06-detail-paging.md) | Measure and inspection | Confirm the field and page through exact membership. | Original task prerequisites |
| [MF05](MF05-final-variant.md) | DEFER E | Check what each device profile actually delivers. | MF02–MF04 |
| [MF06](MF06-critique-targets.md) | DEFER F | Identify, critique and revisit the same interval. | T05, T06, MF03–MF05 |
| [T07–T14](../investigation-repair/README.md#delivery-order) | Existing follow-ups | Resume the previous order. Retain the separate T13 measurement and T14 policy decision. | Original task prerequisites |

MF01–MF04 block reliance on the affected representations and feedback for research. MF05 and MF06 address the remaining adaptation and usability gaps. Each can close only its own claim. The earlier Chromium journey, FM5 assessment and open [DSE6 qualification](../DSE6_QUALIFICATION_BATTERY.md) retain their existing scope.

## Decisions before implementation

- **Partial views.** Treat a direct distribution requested during individual inspection as supplementary. Show that it omits row identity and exact values. Preserve the active decision. If the consumer cannot convey those limits, withhold the preview. Confirm the policy against [RFC 0010](../../rfcs/0010-moneta-semantic-snapshot-and-forma-admission.md) before changing eligibility.
- **Compatibility.** Preserve the meaning of existing IDs and archived data. Review the [T04 file contract](../investigation-repair/T04-portable-restore.md) and [RFC 0011](../../rfcs/0011-dual-epistemic-embodiment-and-preservation.md) before changing persisted mappings. Use the [RFC process](../../RFC_PROCESS.md) for material scientific, trust, format, platform or interaction changes. This plan approves no format or policy change.
- **Evidence.** Run each task’s failing case and its passing control through the named production entry point. Follow the high-risk review requirements for implementation. Attach results to the reviewed revision. If the target is missed, keep that task open and retain the last verified behaviour. Never waive a refusal or infer human or physical performance from software probes.
