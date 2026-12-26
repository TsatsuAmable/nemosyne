# T07 · Track the dataset the worker actually holds

After a mutation, the host must know which fingerprint the worker can actually serve. A lost registration is recoverable. It must not poison the independent local kernel.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F06 · Deferred | Worker port and Atlas | RF-035 / QCA2 | [T02](T02-stale-results.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/atlas/ports/AnalyticalExecutionPort.ts`
- `src/atlas/ports/analytical.worker.ts`
- `src/atlas/ports/WorkerAnalyticalPort.ts`
- `src/atlas/AtlasCore.ts`
- `src/vr/coordinators/DataOperationController.ts`
- `tests/config/test-groups.ts`

**New regression or diagnostic tests**

- `tests/worker-residency-order-wasm.test.ts` · `test:wasm`

**Existing tests to extend or rerun**

- `tests/rf035-worker-resident-registration.test.ts`
- `tests/worker-backpressure.test.ts`
- `tests/rf051-worker-registration-ntc1.test.ts`
- `tests/fm2-worker-direct-distribution-wasm.test.ts`
- `tests/tec1-governed-capture-worker-runtime.test.ts`

## Interfaces and invariants

The T02 runtime and replacement identities, the existing analytical port and worker acknowledgement path. Keep the registration transport and result admission distinct.

- `WorkerResidencyV1 = { generation: number, revision: number, fingerprint: string | null }`
- `WorkerAnalyticalPort._applyResidency(update: WorkerResidencyV1): void`
- AtlasCore.applyAnalysisAsync keeps the existing result contract and releases the mutation gate in a finally block

Maintain separate state for the dataset a worker can serve and the dataset the application has adopted. Apply a worker acknowledgement before resolving its promise. A later Atlas refusal invalidates the cache but leaves the host source intact. Re-register only through the existing authorised path. Cover empty residency, worker disposal, a delayed old generation, the worker error path and a bounded queue.

## Work checklist

- [ ] **1 · Write the regression**

  Register A, filter it into B, pause before Atlas adopts B and issue an A read. The worker owns only B while the port reports both. Also queue a second mutation and inject an adoption failure.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
await acceptMutationReplyWithoutAtlasAdoption()
expect(port.hasRegisteredDataset(generation, A)).toBe(false)
expect(port.hasRegisteredDataset(generation, B)).toBe(true)
expect(globalKernelFailures).toHaveLength(0)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/rf035-worker-resident-registration.test.ts tests/worker-backpressure.test.ts tests/rf051-worker-registration-ntc1.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts tests/tec1-governed-capture-worker-runtime.test.ts tests/worker-residency-order-wasm.test.ts
```

- [ ] **3 · Report replacement**

  Keep single-dataset residency. Include the authoritative current fingerprint or null and a monotonic residency revision on registration and replacement acknowledgements. Scope each revision to the worker instance and generation. A handle stays in its owning runtime.

- [ ] **4 · Reconcile in order**

  On a valid acknowledgement, replace the known set before settling promises. Ignore old workers and older revisions. During a mutation, serialize conflicting writes and delay dependent reads until Atlas accepts or rejects the new state. Include a bounded cancellation path on supersession or disposal.

- [ ] **5 · Recover after refusal**

  If Atlas refuses adoption, clear uncertain residency and re-register the exact still-current dataset when next needed. Retry at most once for a safe current read. Never replay a mutation, capture or critique automatically. Detail needs a new authorised embodiment if its request record was lost.

- [ ] **6 · Challenge the result**

  Hold the host between worker acknowledgement and adoption. Refuse adoption and try a read. Use ordered, reversed and duplicate acknowledgements across a worker restart. Check that the valid host dataset can still be read and that exactly one mutation was committed.

- [ ] **7 · Rerun the checks and record the result**

  Under both delivery orders A is absent immediately after B is acknowledged. One committed filter on 20 rows retains 15 rows. Every pending promise settles once. A rejected adoption restores valid A access. Recycle, same fingerprint with new version and queue saturation preserve existing limits.

> **Recovery if verification fails**
>
> Clear the uncertain local registration and use the explicit registration path. Refuse a stale read. Retain the previous authoritative Atlas state and the original typed failure reason.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(worker): reconcile acknowledged residency before promise settlement"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Replacement 96–102](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/analytical.worker.ts#L96-L102) · [Registration 140–181](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/analytical.worker.ts#L140-L181) · [Results 837–848](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/WorkerAnalyticalPort.ts#L837-L848) · [Fence 233–266](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/WorkerAnalyticalPort.ts#L233-L266) · [Adoption 1177–1227](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L1177-L1227) · [Contracts 108–140](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/AnalyticalExecutionPort.ts#L108-L140)
