# T14 · Make the evidence rule explicit

Close the source-policy gap with an attributable scientific decision. A versioned change is conditional on the T13 results. No silent adjustment to historical studies is proposed.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F11 · Deferred | Scientific owner and replay | TEC3 / FM0 | [T13](T13-source-effects.md) | Decision before affected change |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify only if the change is approved**

- `src/moneta/representation/FitnessModel.ts`
- `src/moneta/representation/MonetaHypothesisEngine.ts`
- `src/atlas/domain/RepresentationState.ts`
- `src/moneta/representation/DecisionPolicy.ts`
- `src/session/InvestigationReplayRunner.ts`

**Create if needed for the accepted design**

- `src/moneta/representation/StructureEvidencePolicy.ts`

**New regression or diagnostic tests**

- `tests/structure-source-policy.test.ts` · `test:integration`

**Existing tests to extend or rerun**

- `tests/tec3-ma2-fitness-model-controls.test.ts`
- `tests/moneta-fitness-model.test.ts`
- `tests/moneta-scoring-ownership.test.ts`
- `tests/fitness-model-registry.test.ts`
- `tests/fitness-model-promotion-gate.test.ts`
- `tests/investigation-representation-provenance-replay.test.ts`
- `tests/fma-08-10-dual-epistemic.test.ts`
- `tests/fm5-value-proxy-gate.test.ts`

## Interfaces and invariants

The T13 comparison data and a written scientific disposition. Keep the active version-five treatment pinned while the decision is pending.

- If a change is approved, evaluateStructureEvidence(input: StructureEvidenceInput): StructureEvidenceDecision
- The input carries signal, observed source, purpose and treatment identity. Return credit eligibility, display status and reason. Keep version five independently selectable for historical reads.

Allow two outcomes. Retention requires an explicit rule, rationale and a regression test. A change requires a separate approved treatment, historical compatibility fixtures and held-out comparisons. Change no promotion gate in either case. Log the decision and the relevant version IDs in the existing scientific record.

## Work checklist

- [ ] **1 · Record the decision**

  Decide which source classes may influence ranking and which may justify a claim. Recommend requiring eligible measured or derived evidence for claim-bearing credit. Keep heuristic signals available as clearly labelled exploratory hints. Obtain an accepted RFC before changing scientific meaning.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
expect(historicalReplay).toEqual(frozenV5)
expect(unapprovedClaimCredits).toEqual([])
expect(unexplainedWinnerChanges).toEqual([])
```

- [ ] **2 · Establish the starting result**

  Confirm the accepted option, permitted migration and fallback. If the decision is pending, run only existing compatibility and diagnostic cases. Execute the planned change checks below once accepted.

```bash
npm run test:fast -- tests/tec3-ma2-fitness-model-controls.test.ts tests/moneta-scoring-ownership.test.ts
npm run test:integration -- tests/moneta-fitness-model.test.ts tests/fitness-model-registry.test.ts tests/fitness-model-promotion-gate.test.ts tests/investigation-representation-provenance-replay.test.ts tests/fma-08-10-dual-epistemic.test.ts tests/fm5-value-proxy-gate.test.ts tests/structure-source-policy.test.ts
```

- [ ] **3 · Record the approved rule**

  Record a table for each signal and research purpose. If the current asymmetry is justified, retain version five, publish the rationale and pin the explanation. Otherwise approve the expected changes and fixed comparison cases before implementation.

- [ ] **4 · Version any change**

  For an approved change, introduce a distinct treatment and model identity. Route the same explicit source policy through the ranking and explanation paths. Keep old readers and frozen-study evaluation unchanged. Show which source earned credit and why a candidate was excluded.

- [ ] **5 · Check historical parity**

  Compare old and proposed rankings on the fixed controls plus held-out cases. Require every changed winner or refusal to match the approved table. Keep the new policy opt-in until the designated owner accepts it. Preserve the separate FM5 value gate.

- [ ] **6 · Challenge the result**

  Open a historical study under the new reader and compare it with the frozen version-five fixture. Reject unapproved claim credit, including cases where an exploratory hint could be mistaken for measured support.

- [ ] **7 · Rerun the checks and record the result**

  No unapproved source contributes claim credit. Every retained heuristic is labelled. Replay of prior treatment fixtures reproduces their original identity and outcomes. A written retention decision with tests can close the policy question without a new model.

> **Recovery if verification fails**
>
> Keep the prior treatment pinned. If provenance is incomplete, abstain from the affected claim. Do not relabel a heuristic as measured, alter frozen thresholds or count a passing negative-control test as product value.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with a subject such as `test(science): pin the approved version-five evidence rule`.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(science): apply the approved versioned source policy"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Treatment 34–76](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/FitnessModel.ts#L34-L76) · [Ranking 226–253](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/MonetaHypothesisEngine.ts#L226-L253) · [Registry 145–199](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/fitness/FitnessModelRegistry.ts#L145-L199) · [Replay 1160–1208](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/InvestigationReplayRunner.ts#L1160-L1208) · [Scientific decision 4–15](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/RFC_PROCESS.md#L4-L15) · [FM5 gate 33–45](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/fm5-value-proxy-gate.test.ts#L33-L45)
