# T03 · Restore the selected investigation locally

A checkpoint must restore what the next analysis will use, including the selected discovery. Restoring panel text alone can hide an empty working context.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F03 · Blocker | Session and investigation | PT5D / FM1 | [T01](T01-discovery-intent.md), [T02](T02-stale-results.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/session/NemosyneSession.ts`
- `src/atlas/domain/InvestigationAggregate.ts`
- `src/atlas/domain/CommittedInvestigationContext.ts`
- `src/atlas/AtlasCore.ts`
- `src/vr/coordinators/WorldSessionController.ts`
- `src/app/investigation/InvestigationContinuityController.ts`
- `src/app/investigation/DiscoveryReasoningService.ts`
- `src/app/investigation/DesktopInvestigationJourney.ts`
- `src/vr/ui/InvestigationJourneyPanel.ts`
- `tests/config/test-groups.ts`

**Create**

- `src/investigation/InvestigationResume.ts`

**New regression or diagnostic tests**

- `tests/investigation-resume-wasm.test.ts` · `test:wasm`
- `tests/smoke/investigation-resume.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/discovery-session-adoption.test.ts`
- `tests/nemosyne-session.test.ts`
- `tests/pt5d-investigation-continuity.test.ts`
- `tests/rf062e-session-production-path.test.ts`

## Interfaces and invariants

T01’s exact selection and T02’s invalidation rules. Reuse the current context canonicaliser and the normal dataset loader. Never revive an old ticket.

- `NemosyneSessionJSON.resume?: InvestigationResumeV1`
- `InvestigationAggregate.captureResume(): InvestigationResumeV1 | null`
- `InvestigationAggregate.restoreResume(record: InvestigationResumeV1): CommittedContextActivation`

Keep the durable projection separate from the live context identity. Include schema version, session and discovery IDs, node ID, logical revision, original and working fingerprints, dataset version, applicable scope, canonical intent, explicit epistemic purpose, perspective and optional field. Cross-check those fields against the restored branch. Issue a new local activation and clear pending authority. A checkpoint-only addition must not leak into a file that declares the historical schema.

## Work checklist

- [ ] **1 · Write the regression**

  Save a checkpoint for A, switch datasets, restore and compile. The episode still contains A, but the live context contains only its schema version. Test autosave, manual save and a new Atlas instance as separate entry points.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const old = atlas.getActiveContextBinding()!
const saved = session.serialize()
expect(await controller.restoreSnapshot(saved)).toBe(true)
expect(atlas.aggregate.captureResume()).toEqual(saved.resume)
expect(atlas.canAdopt(old)).toBe(false)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/discovery-session-adoption.test.ts tests/nemosyne-session.test.ts tests/pt5d-investigation-continuity.test.ts tests/rf062e-session-production-path.test.ts
npm run test:wasm -- tests/investigation-resume-wasm.test.ts
npm run test:smoke -- tests/smoke/investigation-resume.spec.ts
```

- [ ] **3 · Define durable fields**

  Define a versioned resume record. Capture selected discovery, lineage node, logical revision, session, original and current dataset identities, version, purpose, canonical intent, perspective and optional measure. Exclude runtime generation, activation epoch and live handles.

- [ ] **4 · Validate the history**

  Read into temporary state. Validate graph membership, discovery provenance and its relationship to the current dataset through recorded operations. Legitimate filters change the current fingerprint. Refuse an unrelated branch. Reconcile research metadata from the validated selection while preserving study fields.

- [ ] **5 · Activate after restore**

  Make restore a staged transition. After the normal dataset load and graph restoration, install the durable selection with a fresh activation before rebuilding the surface or emitting history events. Restore the previous valid session on failure. Keep the new local field out of legacy portable writes until T04.

- [ ] **6 · Challenge the result**

  Restore a filtered branch that is valid through its recorded history. Substitute a sibling branch with the same label. The first must restore and the second must leave the existing session intact. Include an old session with no reliable selection and a failed restore followed by autosave.

- [ ] **7 · Rerun the checks and record the result**

  Restore A after B and repeat with identical question labels. Match the pre-save semantic projection and the next compile. Reject the pre-save binding. Reject inconsistent records without changing the previous session. Legacy histories without a reliable selection require an explicit choice before compilation.

> **Recovery if verification fails**
>
> Keep a copy of the original snapshot. Roll back the writer independently of the reader. If recovery fails, keep the existing investigation active and report the failure without overwriting its last good checkpoint.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(session): restore validated intent with a fresh activation"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Save 293–340](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/NemosyneSession.ts#L293-L340) · [Restore 800–824](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/NemosyneSession.ts#L800-L824) · [Controller 142–184](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/coordinators/WorldSessionController.ts#L142-L184) · [Aggregate 803–853](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L803-L853) · [Rollback 349–368](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/InvestigationContinuityController.ts#L349-L368) · [Ledger 349–385](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/CommittedInvestigationContext.ts#L349-L385)
