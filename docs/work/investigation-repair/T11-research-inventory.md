# T11 · Separate execution from explanation

Determine which research functions actually ship and which readers still need them. The direct compiler ran without search during the review. Static exports and a live invocation are different evidence.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F10 · Deferred | Architecture and Moneta | ADR-0013 / #1026 | Independent | Evidence first |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Create**

- `scripts/report-moneta-reachability.mjs`

**New regression or diagnostic tests**

- `tests/moneta-execution-boundary.test.ts` · `test:integration`

**Existing tests to extend or rerun**

- `tests/fm7-searching-synthesizing-moneta.test.ts`
- `tests/fm8-full-moneta-adaptive-intelligence.test.ts`
- `tests/fm8-rfc0013-evidence-binding.test.ts`
- `tests/composed-representation-validation.test.ts`
- `tests/dse1-direct-compile.test.ts`

## Interfaces and invariants

The production build entry graph, current barrel exports, historical reader fixtures, explicit lab invocation and the default direct preview path.

- `node scripts/report-moneta-reachability.mjs emits a JSON inventory from the actual production build graph`
- Record module path, importer, import kind, entry, emitted bytes and runtime calls separately. Record known package consumers outside the bundle in the PR.

Record module, importer, entry, dynamic or static edge, emitted bytes, observed execution, remaining consumers and disposition. Examine type-only dependencies separately. If execution is already absent from shipping code, keep the guard and explain any intentionally retained public research API. Avoid unconditional deletion.

## Work checklist

- [ ] **1 · Build a diagnostic with a positive control**

  Inspect the application entry, production bundle module list, public exports, Atlas facade, test imports and archived readers. A concrete dependency remains in the explanation path, where the aggregate calls FullMonetaEngine to explain an existing result.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
expect(productRun.searchCalls + productRun.adaptCalls).toBe(0)
expect(researchControl.searchCalls).toBeGreaterThan(0)
expect(reopened.explanation).toEqual(frozenExplanation)
```

- [ ] **2 · Establish the starting result**

  Run the focused cases and record the unmodified product outcome. Prove the diagnostic detects its control. Record a null result if the suspected downstream effect cannot be shown.

```bash
npm run test:integration -- tests/fm7-searching-synthesizing-moneta.test.ts tests/fm8-full-moneta-adaptive-intelligence.test.ts tests/fm8-rfc0013-evidence-binding.test.ts tests/composed-representation-validation.test.ts tests/dse1-direct-compile.test.ts tests/moneta-execution-boundary.test.ts
node scripts/report-moneta-reachability.mjs
```

- [ ] **3 · Classify references**

  Inventory each reference as execution, explanation, validation, type, test or archive reader. Include re-exports from Moneta, explicit Atlas search and adaptation calls, the genome handoff and the version-one semantic graph validator. Identify supported downstream users before removal.

- [ ] **4 · Observe actual execution**

  Instrument the Vite production module graph externally. Capture entry, dynamic imports, emitted bytes and path to each research executor. Observe initial load and four previews with model, adaptation, search and off-origin request counters. Run one explicit research action as a positive control.

- [ ] **5 · Freeze reader examples**

  Create golden examples for legacy explanation, accepted and rejected evidence, stored alternatives, direct critique lineage and a research result. Define the narrow input needed for explanation. Separate the output of this audit from any proposed removal.

- [ ] **6 · Challenge the result**

  A direct preview must not issue a search. An explicit research run must increment its counter. Include a saved explanation that still requires the reader and a fixture that fails validation.

- [ ] **7 · Rerun the checks and record the result**

  Deliver a consumer table with a test for each retained contract and a list of modules present in the actual product bundle. Zero calls on the default path are expected. The positive control must fire. If already absent, keep that assertion and remove no extra code.

> **Recovery if verification fails**
>
> If a consumer cannot be classified, retain its adapter and mark that part of T12 blocked. Keep the four existing subsystems and the project’s archive readers.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "test(moneta): inventory research execution and archive consumers"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[ADR 22–39](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/architecture/decisions/0013-minimum-nemosyne-architecture.md#L22-L39) · [Exports 14–18](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/index.ts#L14-L18) · [Search 1022–1034](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L1022-L1034) · [Adaptation 1394–1409](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L1394-L1409) · [Explanation 1484–1489](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L1484-L1489) · [Validator 52–61](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/ComposedRepresentationValidation.ts#L52-L61)
