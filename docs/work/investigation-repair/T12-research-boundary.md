# T12 · Remove research execution from the product

Keep the ability to explain and validate a result. Isolate search, adaptation and genome evolution from the shipping browser graph wherever T11 confirms they remain reachable.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F10 · Deferred | Moneta and build | ADR-0013 / FM7–8 | [T11](T11-research-inventory.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

If T11 finds no research execution to isolate, keep its regression guard, record the outcome and stop. Otherwise use the following migration plan.

## File scope

**Candidate edits after T11**

- `src/atlas/domain/InvestigationAggregate.ts`
- `src/atlas/AtlasCore.ts`
- `src/moneta/index.ts`
- `src/moneta/search/index.ts`
- `src/moneta/adaptation/index.ts`
- `src/moneta/adaptation/FullMonetaEngine.ts`

**Create if needed for the accepted design**

- `src/moneta/representation/ExplainSynthesis.ts`
- `tools/moneta-research/index.ts`

Reuse `scripts/report-moneta-reachability.mjs` introduced by T11. Keep only the execution boundaries confirmed by that inventory in scope.

**New regression or diagnostic tests**

- `tests/moneta-product-imports.test.ts` · `test:integration`

**Existing tests to extend or rerun**

- `tests/fm7-r7-search-synthesis-qualification.test.ts`
- `tests/fm7-searching-synthesizing-moneta.test.ts`
- `tests/fm8-full-moneta-adaptive-intelligence.test.ts`
- `tests/fm8-rfc0013-evidence-binding.test.ts`
- `tests/dse1-direct-compile.test.ts`
- `tests/dse3-dual-mode-feedback.test.ts`
- `tests/forma-admission.test.ts`

## Interfaces and invariants

The classified consumer inventory, golden examples and build graph from T11. Require supported callers to have a tested migration path.

- `explainSynthesis(result: FullMonetaSynthesisResult, preference?: ObjectivePreference): string`
- tools/moneta-research/index.ts owns explicit search and adaptation exports. Bind callers to their existing SearchOptions and AdaptationOptions types.
- T11 report script checks the shipping entry and all emitted dynamic chunks

Apply the inventory to the minimum confirmed set of importers. Put the CI assertion in the tracked integration test using the T11 inventory. Reuse the existing runner. Keep public API decisions and supported lab consumers explicit. When no executable consumer remains to migrate, record a no-change disposition and stop.

## Work checklist

- [ ] **1 · Write the regression**

  Use the T11 inventory as the scope. A removed export can break archive readers even if the browser never invokes search. Resolve any material public API change under the repository decision process before retiring it.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
expect(product.executors).toEqual([])
expect(explainSynthesis(savedResult)).toBe(expectedText)
expect(replay.admission).toEqual(before.admission)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/fm7-r7-search-synthesis-qualification.test.ts tests/fm7-searching-synthesizing-moneta.test.ts tests/fm8-full-moneta-adaptive-intelligence.test.ts tests/fm8-rfc0013-evidence-binding.test.ts tests/dse1-direct-compile.test.ts tests/dse3-dual-mode-feedback.test.ts tests/forma-admission.test.ts tests/moneta-product-imports.test.ts
npm run architecture:boundaries
npm run architecture:boundaries:test
node scripts/report-moneta-reachability.mjs
```

- [ ] **3 · Extract the reader**

  Extract the bounded explanation function and its type-only dependencies. Give the research engine and aggregate the same reader. Retain objective trade-offs, visible disclosures, compatibility validation and local evidence admission. Do not instantiate a search engine to render a saved explanation.

- [ ] **4 · Move confirmed callers**

  Expose execution through a separate research entry for the lab and migrate callers and explicit tests. Remove confirmed execution imports from the product barrel and aggregate. Keep validated, inert import contracts. Avoid lazy browser imports that still ship the research implementation.

- [ ] **5 · Enforce the boundary**

  Compare product outputs against T11 fixtures. Include a negative build fixture that deliberately imports an executor. Keep the production guard in CI. Retire a compatibility wrapper only after all supported callers have moved and old files still replay.

- [ ] **6 · Challenge the result**

  Temporarily introduce an execution import into a dynamic browser chunk. Require the build check to catch it. Restore the import boundary and confirm archive parity and the dedicated research entry point.

- [ ] **7 · Rerun the checks and record the result**

  The built browser graph has no executable search, adaptation or genome generation path. The research entry still runs its positive case. Archive explanation, direct plans, deterministic and exploratory boundaries, recorded links and refusal decisions are preserved. Record the measured bundle change without claiming a speedup.

> **Recovery if verification fails**
>
> Revert the entry-point cutover if a reader, evidence check or supported consumer changes. Keep the inventory and passing compatibility cases. Do not delete a validator because it shares an old type name.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "refactor(moneta): isolate search execution from product readers"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Atlas 2003–2027](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L2003-L2027) · [Adaptive API 2084–2090](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L2084-L2090) · [Engine 218–310](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/adaptation/FullMonetaEngine.ts#L218-L310) · [Explanation 581–621](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/adaptation/FullMonetaEngine.ts#L581-L621) · [Search exports 5–9](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/search/index.ts#L5-L9) · [Admission 108–128](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/forma/FormaAdmission.ts#L108-L128)
