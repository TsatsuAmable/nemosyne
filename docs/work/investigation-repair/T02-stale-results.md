# T02 · Reject stale work before publication

An old request must never create a new preview, grant critique rights or overwrite the live export carrier. Checking the UI after publication is too late.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F02 · Blocker | Atlas and direct compiler | FM2 | [T01](T01-discovery-intent.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/atlas/AtlasCore.ts`
- `src/atlas/domain/InvestigationAggregate.ts`
- `src/app/investigation/DesktopDirectLoopControls.ts`
- `src/session/NemosyneSession.ts`

**Create**

- `src/atlas/domain/DirectCompileTicket.ts`

**New regression or diagnostic tests**

- `tests/smoke/direct-compile-turnover.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/fm2-worker-direct-distribution-wasm.test.ts`
- `tests/fm2-rust-direct-distribution-binding-wasm.test.ts`
- `tests/fm2-desktop-direct-critique.test.ts`
- `tests/smoke/fm2-browser-direct-loop.spec.ts`

## Interfaces and invariants

T01 supplies a single active commitment. Capture `atlas.getActiveContextBinding()` and verify it with `atlas.assertCanAdopt(binding)`. Add a separate sequence check for two requests made under one activation.

- `AtlasCore._beginDirectCompile(request: DistributionEmbodimentRequestV1): DirectCompileTicket`
- `AtlasCore._assertDirectCompileCurrent(ticket: DirectCompileTicket): void`
- AtlasCore.compileDirectDistributionEmbodiment(request, options) retains its existing public signature

A context ID alone cannot distinguish a return to A or two requests on A. Take an immutable copy of the request and compare both activation and issuance order. Keep worker registration and acquisition free of publication. Require the final check immediately before changing any capture reference. Guard the failure path by request ownership too. A cancelled or refused operation must settle so the browser can distinguish it from a slow operation. In the browser test release the actual held reply, await that terminal state and assert zero new critiques plus no active export carrier for the obsolete request. Checking that Compile is enabled alone is insufficient.

## Work checklist

- [ ] **1 · Write the regression**

  Hold the real distribution reply for A. Save B, then release A. The browser currently records one critique. Repeat with A → B → A, two requests under A in reverse order, and a dataset reload with an identical fingerprint.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const pending = compileWithHeldReply()
await changeQuestionAndReturnToA()
releaseOriginalReply()
await expect(pending).rejects.toThrow()
expect(atlas.getActiveDirectCompileResult()).toBeUndefined()
expect(critiqueCount()).toBe(0)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts tests/fm2-rust-direct-distribution-binding-wasm.test.ts tests/fm2-desktop-direct-critique.test.ts
npm run test:smoke -- tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/direct-compile-turnover.spec.ts
```

- [ ] **3 · Bind the request**

  Capture the current ContextBinding, request sequence, dataset version and replacement epoch, port, generation, kernel identity and exact measure request before the first await. Require a current binding for the governed preview.

- [ ] **4 · Stage the reply**

  Split acquisition from publication. Registration and worker execution return a staged candidate. Recheck after each await and immediately before the synchronous publish. Use assertCanAdopt and a latest-request check. Keep the public standalone capture contract for session export.

- [ ] **5 · Guard both outcomes**

  Issue a candidate snapshot only in the guarded commit. On failure revoke only the candidate owned by this request. Never reinstall a previous snapshot under a changed activation or overwrite a newer success. Clear only the affected pending UI and explain the refusal.

- [ ] **6 · Challenge the result**

  Force A → B → A, then publish the new A before the old A fails. Confirm the newer result and export still work. Repeat with an equal-content reload, a new worker port, an identical request issued twice, and a standalone export interleaved with a pending preview.

- [ ] **7 · Rerun the checks and record the result**

  Changed intent yields zero new critiques, captures and alternatives. An unchanged request still allows exactly one critique. Release an older failure after a newer success and verify the newer preview, binding and exported carrier are unchanged. Cover port replacement and restart.

> **Recovery if verification fails**
>
> Keep the last valid result only when its entire binding still matches. Otherwise clear the preview and offer a fresh compile. A stale reply cannot trigger automatic recomputation.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(atlas): refuse direct results from obsolete activations"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Capture 565–614](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L565-L614) · [Request and rollback 2167–2229](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L2167-L2229) · [Live check 2036–2058](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts#L2036-L2058) · [Compiler 1094–1119](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationAggregate.ts#L1094-L1119) · [Control 147–168](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/DesktopDirectLoopControls.ts#L147-L168) · [Coverage 66–80](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/smoke/fm2-browser-direct-loop.spec.ts#L66-L80)
