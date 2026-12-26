# T08 · Release detail records with their dataset

The runtime should retain exactly the records needed to inspect live datasets. Preserve the existing exact decision checks for density queries.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F07 · Deferred | WASM bridge and lifecycle | QCA2 / DSE6 | [T07](T07-worker-residency.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/wasm/runtime/SemanticEmbodimentBridge.ts`
- `src/wasm/runtime/DatasetHandleBridge.ts`
- `src/wasm/runtime/RuntimeState.ts`
- `src/atlas/ports/analytical.worker.ts`
- `tests/config/test-groups.ts`

**Create**

- `src/wasm/runtime/EmbodimentAuthorityStore.ts`

**New regression or diagnostic tests**

- `tests/embodiment-lifetime-wasm.test.ts` · `test:wasm`

**Existing tests to extend or rerun**

- `tests/wasm-runtime.test.ts`
- `tests/semantic-drill-down.test.ts`
- `tests/density-semantic-detail-authority-fence.test.ts`
- `tests/p1r-density-m2-builder-wasm.test.ts`

## Interfaces and invariants

The T07 replacement signal and the runtime’s existing generation and dataset-handle lifecycle. Include inline WASM, where worker messages are absent.

- `EmbodimentAuthorityStore.releaseHandle(generation: number, handle: number): void`
- `EmbodimentAuthorityStore.releaseGeneration(generation: number): void`
- The test fixture can count retained entries without exposing requests to the browser UI

Keep the record index in one runtime-owned module with no dependency on the UI or the dataset bridge. Teardown must be idempotent. Exercise unsuccessful build and disposal separately. Count retained entries and transferred bytes independently of heap samples.

## Work checklist

- [ ] **1 · Write the regression**

  Build 100 density decisions on separate handles and destroy each handle. The review and rerun both left 100 records after invalidation. The 61,471-byte figure measures serialised entries. Actual heap usage remains unknown.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const start = retainedCount()
await cycleDensityHandles(1000)
expect(retainedCount()).toBe(start)
expect(await inspect(neighbour)).toEqual(expectedNeighbour)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:wasm -- tests/wasm-runtime.test.ts tests/semantic-drill-down.test.ts tests/embodiment-lifetime-wasm.test.ts
npm run test:integration -- tests/density-semantic-detail-authority-fence.test.ts tests/p1r-density-m2-builder-wasm.test.ts
```

- [ ] **3 · Index live authority**

  Move retention into a runtime-owned table indexed by generation, handle, representation family and decision. Keep a reverse index by handle or nested maps for bounded cleanup. Store only validated build requests. Deny lookups from retired generations.

- [ ] **4 · Retire old records**

  On handle destruction, replacement or a mutation invalidating the underlying data, release the affected requests. Clear the outgoing generation during runtime teardown, restart and failed initialisation. Make repeated cleanup harmless. Keep the owner module free of circular imports.

- [ ] **5 · Isolate failed builds**

  Stage entries until the build succeeds. Drop abandoned candidates and superseded work. A failed build must preserve unrelated live records. Use test-only counts at the owner boundary instead of patching the global Map constructor in permanent tests.

- [ ] **6 · Challenge the result**

  Destroy a handle, reuse its numeric value on another generation, and issue the old decision. Require a refusal. A live neighbour must still serve its own datum through every cleanup.

- [ ] **7 · Rerun the checks and record the result**

  After 100 and 1,000 cycles, retired entries return to the starting count. Keep a second handle alive throughout and verify exact detail. Repeat with cancellation, refusal, reused numeric handle and runtime invalidation. Verify both the inline and worker paths. Record heap trends separately.

> **Recovery if verification fails**
>
> Disable the affected detail path if ownership becomes uncertain. Rebuild a valid live request on demand. Never weaken the decision match or clear an unrelated live dataset to meet the count.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(wasm): retire detail authority on handle and runtime teardown"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Retention 90–171](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/wasm/runtime/SemanticEmbodimentBridge.ts#L90-L171) · [Destroy 337–350](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/wasm/runtime/DatasetHandleBridge.ts#L337-L350) · [Generation 63–86](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/wasm/runtime/RuntimeState.ts#L63-L86) · [Worker disposal 80–102](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/analytical.worker.ts#L80-L102)
