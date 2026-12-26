# T13 · Measure whether a heuristic changes the winner

The existing bootstrap model gives an outlier flag a 0.35 increase in one component under the test fixture. Determine whether that difference changes a final decision or an investigator-facing explanation.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F11 · Deferred | Scientific review and Moneta | TEC3-MA2 / FM0 | Independent | Evidence first |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `tests/config/test-groups.ts`

**New regression or diagnostic tests**

- `tests/source-ranking-qualification-wasm.test.ts` · `test:wasm`

**Existing tests to extend or rerun**

- `tests/tec3-ma2-fitness-model-controls.test.ts`
- `tests/tec3-ma2-decision-layer-controls.test.ts`
- `tests/tec3-statistical-null-controls-wasm.test.ts`
- `tests/moneta-hypothesis-hard-constraints.test.ts`
- `tests/fma-08-10-dual-epistemic.test.ts`
- `tests/fm5-value-proxy-gate.test.ts`

## Interfaces and invariants

The version-five fixtures, evidence source labels, actual profiling path and full arbitration output. Compare one input dimension at a time.

- Test fixture compareSourcePair(fixture, sourceA, sourceB) returns both complete decisions and component breakdowns
- Exercise RepresentationState.arbitrateRepresentation and arbitrateRepresentationFromEvidence separately. Use MonetaHypothesisEngine.arbitrate for the final comparison.

For each pair, record the real or forced source, observed value, model and treatment, purpose, input profile, candidates, component scores, weighted totals, winner, runner-up, margin, exclusions, claim eligibility and rendered explanation. A failed value gate can be the expected outcome of a passing test.

## Work checklist

- [ ] **1 · Build a diagnostic with a positive control**

  Preserve bootstrap-fitness-v5 and fitness-treatment-v5. Reproduce the existing structure scores of 0.43 for no signal, 0.43 for heuristic high variance and 0.78 for heuristic outliers. These are raw component scores.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
expect(control.structure).toBeCloseTo(0.43, 12)
expect(outlier.structure).toBeCloseTo(0.78, 12)
expect(pair.changedInputs).toEqual(['distribution.hasOutliers.source'])
expect(pair.decisions).toHaveLength(2)
```

- [ ] **2 · Establish the starting result**

  Run the focused cases and record the unmodified product outcome. Prove the diagnostic detects its control. Record a null result if the suspected downstream effect cannot be shown.

```bash
npm run test:fast -- tests/tec3-ma2-fitness-model-controls.test.ts tests/tec3-ma2-decision-layer-controls.test.ts
npm run test:wasm -- tests/tec3-statistical-null-controls-wasm.test.ts tests/source-ranking-qualification-wasm.test.ts
npm run test:integration -- tests/moneta-hypothesis-hard-constraints.test.ts tests/fma-08-10-dual-epistemic.test.ts tests/fm5-value-proxy-gate.test.ts
```

- [ ] **3 · Classify the source**

  Exercise the profile adapter and ordinary dataset path independently. Record the real source labels and which code produced each. Add controlled copies differing only in source classification. Label forced fixtures explicitly so unreachable combinations cannot be mistaken for observations.

- [ ] **4 · Pair the fixtures**

  For outliers, high variance and cluster presence, compare absent, unknown, heuristic, measured and derived evidence. Include all-missing, constant, small-sample and mixed-validity data. Keep requirements, candidate set, device budget and model fixed within each pair.

- [ ] **5 · Compare final outcomes**

  Run full arbitration with both research purposes. Record eligibility, raw and weighted scores, margin, runner-up, winner, refusal and explanation. Separate a score shift from a winner change and a change in claim eligibility. Include one known measured effect as a positive control.

- [ ] **6 · Challenge the result**

  Force only a source label to vary, then repeat on real profiles. Keep a measured positive effect. Compare winner, exclusion, margin and rendered reason. Report unreachable source combinations explicitly.

- [ ] **7 · Rerun the checks and record the result**

  Deliver a per-source comparison with observed and forced paths separated. Route a real decision change or misleading disclosure to T14. A null result is useful. Preserve the known mismatch as a documented rule or unresolved question until the scientific owner decides.

> **Recovery if verification fails**
>
> If the scorer cannot be reached from a production source, report that limit and keep the test as a diagnostic. A changed score alone cannot justify adjusting a treatment or promoting a model.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "test(science): measure evidence source effects on final rankings"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Existing fixture 124–187](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/tec3-ma2-fitness-model-controls.test.ts#L124-L187) · [Sources 225–244](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/DatasetEvidenceSignature.ts#L225-L244) · [Scoring 245–305](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/FitnessModel.ts#L245-L305) · [Arbitration 342–421](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/RepresentationState.ts#L342-L421) · [Scientific controls 21–37](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/audits/TEC3_MA2_CONTROL_HARNESS_2026-10-02.md#L21-L37)
