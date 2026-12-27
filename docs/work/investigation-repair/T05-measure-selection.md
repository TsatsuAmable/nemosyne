# T05 · Make the measure a deliberate choice

Show what the distribution represents before anyone can critique it. Reordering two columns must not silently change the question being analysed.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F04 · Deferred | Moneta and desktop UI | FM2 | [T02](T02-stale-results.md), [T03](T03-checkpoint-restore.md), [T04](T04-portable-restore.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/app/investigation/installInvestigationJourney.ts`
- `src/app/investigation/DesktopDirectLoopControls.ts`
- `src/app/investigation/InvestigationJourneyController.ts`
- `src/atlas/AtlasCore.ts`
- `src/atlas/domain/InvestigationAggregate.ts`
- `src/app/investigation/DirectEvidenceReadiness.ts`
- `tests/smoke/investigation-selection.spec.ts`
- `tests/smoke/direct-compile-turnover.spec.ts`
- `tests/smoke/investigation-resume.spec.ts`
- `tests/smoke/portable-resume.spec.ts`

**New regression or diagnostic tests**

- `tests/smoke/direct-measure-selection.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/fm2-desktop-direct-loop-rail.test.ts`
- `tests/fm2-worker-direct-distribution-wasm.test.ts`
- `tests/fm2-rust-direct-distribution-binding-wasm.test.ts`
- `tests/smoke/fm2-browser-direct-loop.spec.ts`

## Interfaces and invariants

T02 tickets include the full request. T03 and T04 reserve an optional named measure in the durable selection. Populate it only after resolving it against the current schema.

- `InvestigationJourneyController.selectMeasure(field: string): Promise<void>`
- InvestigationResumeV1.measureField?: string from T03
- Build DistributionEmbodimentRequestV1 from the confirmed field, retaining the current quantile probabilities [0, 0.25, 0.5, 0.75, 1]

The schema supplies the choices. When a record previously named a missing field, require reselection even if another numeric field is the only one left. Update the multi-field test fixtures introduced by T01–T04. Keep one case that never chooses a field and confirms that compilation is unavailable for a genuinely ambiguous dataset.

## Work checklist

- [ ] **1 · Write the regression**

  Use a table with numeric row ID, amount and quantity. Put ID first. Repeat with reordered columns, then remove amount. The existing action chooses numericColumns[0] even if the investigator meant amount.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
await chooseMeasure('amount')
expect((await nextDistributionRequest()).measureField).toBe('amount')
expect(reopened.resume.measureField).toBe('amount')
expect(compileAllowedAfterRemovingAmount()).toBe(false)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/fm2-desktop-direct-loop-rail.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts tests/fm2-rust-direct-distribution-binding-wasm.test.ts
npm run test:smoke -- tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/direct-measure-selection.spec.ts
```

- [ ] **3 · Resolve eligible fields**

  Use the current dataset schema to list supported numeric fields. If only one is eligible, show it explicitly. With multiple fields, preselect only an unambiguous committed measure. Otherwise require a choice. Do not infer semantics from the spelling of a column.

- [ ] **4 · Show and send the choice**

  Bind the chosen schema field and its dataset identity to the request. Show its name, units when supplied, bin count and distribution settings. Preserve the existing eight bins, eight knots and probability vector. Send the exact field to the Rust producer.

- [ ] **5 · Persist the choice**

  Treat a change as a new selection. Invalidate pending work and the current preview. Record the measure in T03 and T04’s field. A missing, ambiguous or incompatible field requires reselection. Keep historical critique linked to its original measure.

- [ ] **6 · Challenge the result**

  Reverse the column order, select amount and save. Reopen, then remove or change the type of amount. No switch to a numeric identifier is allowed. A late result for quantity cannot become a result for amount.

- [ ] **7 · Rerun the checks and record the result**

  Assert the rendered label, worker request, verified binding and saved selection all say amount. Reordering in a new file requires a new data binding. No numeric field produces a clear refusal. Changing measure during a request cannot create a critique for the previous field.

> **Recovery if verification fails**
>
> Leave ordinary dataset exploration available. Disable direct compile for an unresolved field. Preserve the prior field and links only in their original history.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(moneta): bind direct distributions to the selected measure"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Current choice 73–85](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/installInvestigationJourney.ts#L73-L85) · [Controls 77–135](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/DesktopDirectLoopControls.ts#L77-L135) · [Ordinary load 189–209](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/LoadDatasetUseCase.ts#L189-L209) · [Request 113–124](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/SemanticEmbodimentPayload.ts#L113-L124) · [Verification 64–83](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/DirectDistributionBindingV1.ts#L64-L83)
