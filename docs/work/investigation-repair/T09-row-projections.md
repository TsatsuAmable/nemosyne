# T09 · Remove redundant full-row work

Make an unchanged direct compile reuse the canonical identity that Atlas has already verified. Preserve the baseline and working datasets as independently mutable copies.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F08 · Deferred | Atlas and performance | RF-035 / QCA | [T07](T07-worker-residency.md), [T08](T08-handle-lifetime.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/atlas/AtlasCore.ts`
- `src/atlas/domain/InvestigationAggregate.ts`
- `src/atlas/domain/AnalyticalState.ts`
- `tests/config/test-groups.ts`
- `tests/smoke/q3c-same-operation-materialization.spec.ts`

**New regression or diagnostic tests**

- `tests/direct-projection-budget-wasm.test.ts` · `test:wasm`

**Existing tests to extend or rerun**

- `tests/rf035-worker-resident-registration.test.ts`
- `tests/rf051-worker-registration-ntc1.test.ts`
- `tests/analytical-state-row-identity.test.ts`
- `tests/rf048-dataset-identity-wasm.test.ts`
- `tests/fm2-worker-direct-distribution-wasm.test.ts`
- `tests/dse1-direct-compile.test.ts`

## Interfaces and invariants

The T07 authoritative residency record and the T08 invalidation path. Treat a cache miss as a real cost. Keep correctness independent of reuse.

- AnalyticalState.getFingerprint(provider) remains the controlled identity source
- `InvestigationAggregate._requireCurrentFingerprint(): string`
- AtlasCore._workerRegistrationPayload() remains the single lazy builder for a missing registration

Use the direct projection test as the primary performance criterion. Run the separate Q3C comparison using the repository workflow on both immutable heads. Keep its sort identical and preserve every output directory. The current Q3C test always runs compact then full. For the counterbalanced diagnostic, add a test-only order option to the harness and run five paired trials per size, alternating which mode comes first. Preserve the default order. Do not infer a Quest speedup from Chromium.

## Work checklist

- [ ] **1 · Write the regression**

  For each of 1,000, 10,000 and 100,000 rows, run one load and four identical direct compiles. The inline probe observed two clones and three JSON projections at load, then one full projection per compilation.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
await warmDirectCompile()
jsonSpy.mockClear()
const plans = await compileSameRequest(4)
expect(jsonSpy).toHaveBeenCalledTimes(0)
expect(new Set(plans.map(p => p.planId)).size).toBe(1)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/rf035-worker-resident-registration.test.ts tests/rf051-worker-registration-ntc1.test.ts tests/analytical-state-row-identity.test.ts tests/rf048-dataset-identity-wasm.test.ts tests/dse1-direct-compile.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts tests/direct-projection-budget-wasm.test.ts
```

For the Q3C diagnostic, follow the [instrumented build and identity steps](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/.github/workflows/q3c-same-operation-materialization-pilot.yml#L35-L68) first. Use the source SHA and the hashes of the measured bundle and WASM in the environment. This command exercises the standard order. The counterbalanced run needs the additional test-only option described above.

```bash
NEMOSYNE_Q3C_ROW_COUNTS=1000,8000,32000 NEMOSYNE_SMOKE_PREBUILT=1 NEMOSYNE_Q3C_RESOURCE_PROBE=1 npm run test:smoke -- tests/smoke/q3c-same-operation-materialization.spec.ts --retries=0
```

- [ ] **3 · Reuse the verified fingerprint**

  Resolve the fingerprint from the validated analytical state once per dataset version. Pass that scalar to direct compilation, variant, critique and alternative paths. Invalidate on mutation, reset, replay, handle loss and replacement, including equal-content reloads.

- [ ] **4 · Build payloads on demand**

  Clear the cached registration payload on turnover. Construct row JSON only when the current worker lacks the dataset. Retain typed registration for typed data and complete row payloads for generic operations. Never change a supported operation just to save a copy.

- [ ] **5 · Measure equivalent work**

  Measure a warm preview separately from preparation and transfer. Keep the existing prepared-result read and release protocol. Track row projections, bytes, heap, plan ID, snapshot digest, refusal and frame information. Compare identical work on the same host.

- [ ] **6 · Challenge the result**

  Change exactly one row while retaining the schema. Replay and reload equal data in a fresh generation. Force one registration miss. Assert a fresh identity or fresh registration where required and zero stale plans. Keep an independent copy-mutation test.

- [ ] **7 · Rerun the checks and record the result**

  Zero new Dataset.toJSON calls over four warm unchanged compiles and zero registration serialisations on the resident path. A missing worker registration causes at most one payload build per current identity. Match row IDs, plans, null semantics and refusals. Require the [measurement protocol](VERIFICATION.md#runtime-comparison-protocol-for-t09).

> **Recovery if verification fails**
>
> Revert identity reuse and lazy registration separately. If the cached identity cannot be proven current, require fresh authoritative registration or refuse the request. Retain the two defensive copies.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "perf(atlas): reuse validated dataset identity on warm direct requests"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Dataset 267–268](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/data/Dataset.ts#L267-L268) · [Identity 157–179](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/AnalyticalState.ts#L157-L179) · [Payload 252–271](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L252-L271) · [Registration 353–384](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L353-L384) · [Compile 1094–1113](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L1094-L1113) · [Prepared result 3–31](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/wasm/runtime/PreparedResultBridge.ts#L3-L31)
