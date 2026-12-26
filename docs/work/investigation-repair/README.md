# Nemosyne repair plan

Start with [T01](T01-discovery-intent.md). A researcher who returns to question A after creating B must be able to save a hypothesis for A and see it used in the next analysis. The same question must survive a delayed worker reply, a restored checkpoint and a reopened file.

This is the engineering plan for the 25 December 2026 review at [`547be990`](https://github.com/TsatsuAmable/nemosyne/commit/547be990009dbc69e231991999add803546e11ca). The [roadmap](../../ROADMAP.md#next-work-and-ownership) controls sequencing. F01–F11 identify findings in this review only. T01–T14 identify the proposed changes. Neither set of identifiers changes the [RF ledger](../../../governance/review-findings.json).

## First batch

The review reproduced eight failures across three blockers. Three controls passed. The [eleven cases](VERIFICATION.md#baseline-cases) define the cumulative targets below. Each repair also needs its own boundary tests, review and required checks.

| Task | Change | Proof required |
|---|---|---|
| [T01](T01-discovery-intent.md) | Commit the discovery and question together. **Target 7/11.** | Switch from B back to A. A receives its own hypothesis and B stays untouched. |
| [T02](T02-stale-results.md) | Refuse stale results before publication. **Target 8/11.** | An old reply cannot enable critique, replace a newer preview or enter a saved session. |
| [T03](T03-checkpoint-restore.md) | Restore the question from a local checkpoint. **Target 10/11.** | The next preview uses the saved meaning. The restored session receives a new activation. |
| [T04](T04-portable-restore.md) | Verify the selection on reopening a portable file. **Target 11/11.** | A fresh tab recovers the same question and evidence. An inconsistent file leaves the current session intact. |

T01–T04 protect attribution. Keep the previous [FM1/FM2 Chromium exit](../FM1_FM2_EXIT_QUALIFICATION.md) limited to its successful journey. Require the [combined journey](VERIFICATION.md#combined-journey) before extending that claim to switching, delayed work and recovery. Human comprehension, Quest evidence, the FM5 value gate and production readiness keep their separate requirements.

## Delivery order

T01–T04 remain first within P1-TEC/FM0. The [Moneta and Forma plan](../moneta-forma/README.md#delivery-order) inserts MF01–MF04 after T04 and MF05–MF06 after T06. Keep T07–T14 in order after those tasks. The table below lists dependencies within this review. The [roadmap](../../ROADMAP.md#next-work-and-ownership) controls selection and ownership across both plans.

| Task | Finding | Delivery | Needs |
|---|---|---|--- |
| [T01](T01-discovery-intent.md) | F01 | Activate the intended discovery and commit edits atomically | — |
| [T02](T02-stale-results.md) | F02 | Reject obsolete direct results before publishing state | T01 |
| [T03](T03-checkpoint-restore.md) | F03 | Restore committed intent from local checkpoints | T01, T02 |
| [T04](T04-portable-restore.md) | F03 | Verify portable intent and retain historical readers | T03 |
| [T05](T05-measure-selection.md) | F04 | Require a visible, confirmed distribution measure | T02, T03, T04 |
| [T06](T06-detail-paging.md) | F05 | Navigate every admitted page with exact membership | T02 |
| [T07](T07-worker-residency.md) | F06 | Reconcile worker data and protect pending readers | T02 |
| [T08](T08-handle-lifetime.md) | F07 | Retire decision records with their runtime owner | T07 |
| [T09](T09-row-projections.md) | F08 | Eliminate repeated row projections on warm compiles | T07, T08 |
| [T10](T10-panel-pose.md) | F09 | Preserve world pose across reference frames | — |
| [T11](T11-research-inventory.md) | F10 | Prove which research code ships and who consumes it | — |
| [T12](T12-research-boundary.md) | F10 | Isolate confirmed research execution after migration | T11 |
| [T13](T13-source-effects.md) | F11 | Measure ranking and disclosure under controlled sources | — |
| [T14](T14-evidence-policy.md) | F11 | Document or version the approved scientific policy | T13 |

### Decisions and stop conditions

- Prepare the portable compatibility decision while T01 proceeds. [T04](T04-portable-restore.md) requires agreement on the versioned file contract before enabling writes. If held, keep F03 open and let the owner select another unblocked task. A verified history can remain readable while requiring the researcher to select the working question.
- [T10](T10-panel-pose.md) fixes transform preservation. A new Follow control remains subject to [RFC 0014](../../rfcs/0014-stationary-workspace-and-explicit-home.md) and wearer evidence.
- Use [T11](T11-research-inventory.md) to establish which code ships and [T13](T13-source-effects.md) to measure the effect on final decisions. Require evidence before removing an API or changing scientific meaning. Either investigation can justify retaining current behaviour with tests and a recorded rationale.
- The [Mac proposal](https://github.com/TsatsuAmable/nemosyne/pull/1097) is separate. Local synthetic comparison can be assessed independently. Keep live integration conditional on [parity, timing and recovery evidence](VERIFICATION.md#release-decisions).

## Shared design

Keep the four subsystems in [ADR-0013](../../architecture/decisions/0013-minimum-nemosyne-architecture.md). Rust/WASM owns analytical computation. TypeScript coordinates commands, persistence and rendering on desktop and WebXR.

InvestigationAggregate owns the selected research question. Atlas owns the lifetime of pending work. The session records what the researcher meant. Each interface displays the same committed selection.

```mermaid
flowchart TD
    E["Edit or select"] --> T["Commit graph, episode and intent"]
    R["Open checkpoint or file"] --> V["Validate selection and evidence"]
    T --> A["Issue fresh activation"]
    V -->|Valid| A
    V -->|Ambiguous legacy data| H["Show history and ask for selection"]
    H --> E
    V -->|Inconsistent| X["Keep prior workspace"]
    A --> P["Stage preview result"]
    P --> B{"Binding still current?"}
    B -->|Yes| C["Publish and permit critique"]
    B -->|No| D["Discard this candidate"]
```

*On a normal edit, commit the episode and its context together. On reopen, validate those same facts first. Both paths issue a fresh activation before the next preview.*

### Keep three identities separate

| Identity | Fields and owner | When it changes |
|---|---|---|
| Research meaning | Discovery, node, committed revision, canonical intent, purpose, perspective and chosen measure. | A successful edit creates a revision. Selecting a known revision reuses its meaning. Compare the canonical fields after recovery. |
| Live activation | ContextBinding, activation epoch, request ID, worker generation, port and dataset replacement epoch. | Every switch, including A → B → A, receives a fresh activation. Reissue after restore. Never restore live handles, requests or permission to critique. |
| Analytical evidence | Dataset fingerprint and version, exact request, kernel, model, decision, reference and receipt where required. | Rust/WASM supplies the analytical result. Revalidate admission and provenance before use. Preserve descriptive versus conjectural status. |

> **Compatibility detail**
>
> The current context identity can include runtimeGeneration. Keep its historical semantics. Compare durable fields across launches through a separately versioned projection and compare the full live binding within a launch. Never loosen the runtime check to make replay pass.

**Source evidence**

[Context 36–74](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/CommittedInvestigationContext.ts#L36-L74) · [Identity 204–225](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/CommittedInvestigationContext.ts#L204-L225) · [Compatibility 227–268](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/CommittedInvestigationContext.ts#L227-L268) · [Ledger 349–425](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/CommittedInvestigationContext.ts#L349-L425) · [Admission 108–128](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/forma/FormaAdmission.ts#L108-L128) · [Digest 225–251](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/investigation/InvestigationDigest.ts#L225-L251)

## Handoff

Read the [engineering contract](../../../AGENTS.md), [owner map](../../OWNERSHIP.md), [test setup and integration criteria](VERIFICATION.md) and the selected task. Each task lists proposed interfaces, files, tests, acceptance criteria and recovery actions. Treat sketches as test intent. Preserve assertions when adapting them to the real application.

Record ownership, base, branch and exclusive worktree in the configured queue. One writer owns a worktree. Keep the linked task updated with evidence when a change lands. Change the roadmap only when status, sequence, dependency or ownership changes. Follow the [decision process](../../RFC_PROCESS.md) before material changes to scientific meaning, public formats, runtime identity or XR interaction.
