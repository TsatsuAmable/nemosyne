# Repair verification

Use the [delivery order](README.md#delivery-order) to select the change. Test it against the production entry point where the failure occurred. Preserve historical readers, model identities, existing positive controls and the original failure assertions.

## Test setup

Record `git rev-parse origin/main` and `git rev-parse HEAD` after fetching main. Use a clean implementation worktree and the [repository scripts](../../../package.json). For local browser checks make sure port 4173 has no unrelated preview server.

```bash
npm ci
npm run wasm:dev
npm run test:smoke:install
```

Each task lists the old tests and the new cases to add. Register new real-WASM tests in `WASM_TESTS` in [test-groups.ts](../../../tests/config/test-groups.ts). Integration cases run in the default jsdom configuration. Keep Playwright cases in `tests/smoke/`. Run new scripts only after creating them.

Recreate the cases below in the named tasks. On the pre-fix path require the original assertion to fail and its control to pass. Port cases as their owning changes land. Keep each merged suite green without marking regressions as expected failures or skipping them. After T05, explicitly choose a measure for multi-field fixtures. Preserve the identity checks.

## Baseline cases

The 25 December diagnostic rerun at [`547be990`](https://github.com/TsatsuAmable/nemosyne/commit/547be990009dbc69e231991999add803546e11ca) used Node 24, software Chromium and a [CI WASM build](https://github.com/TsatsuAmable/nemosyne/actions/runs/51820443674) with unchanged kernel source. These are review probes to implement in the repository. The current CI suite does not yet include all eleven.

For the controller cases load a numeric column `x` with values 1, 2, 3 using the real WASM bridge. Bind the production investigation NIL handlers and create two discoveries A and B from one notice where needed. In Chromium, load the sample and drive the visible investigation controls. Hold the actual worker response for `directDistributionBinding` when testing delayed results.

| Case | Task | Before | Required observation |
| --- | --- | --- | --- |
| Context B | T01 | Pass | Create A then B. Target B. The question, hypothesis and episode agree. |
| Context A | T01 | Fail | Create A then B. Target A. Its hypothesis belongs to A and leaves B unchanged. |
| Rejected edit | T01 | Fail | Submit a second hypothesis for B. Refuse it with no change to the graph, episode, context, sequence or preview. |
| New question | T01 | Fail | Give A a hypothesis, then ask B. B starts without one. |
| Active selection | T01 | Pass | In Chromium, save A and its hypothesis. A completed compile has both and a nonempty digest. |
| Reselection | T01 | Fail | In Chromium, create A then B, select A again and save its hypothesis. The next compile uses A. |
| Current request | T02 | Pass | Hold and release a reply without changing the question. Record one attributable critique. |
| Stale request | T02 | Fail | Hold A, save B and release A. Await a settled refusal. Zero new critiques, previews, alternatives or export captures. |
| Snapshot | T03 | Fail | Serialize the session and restore through the world session controller. Recover the committed intent with a new activation. |
| Checkpoint | T03 | Fail | Checkpoint A, change datasets and restore. The next compile retains A and its hypothesis. |
| Portable file | T04 | Fail | Export A, load other data, open the file and compile. The question and hypothesis still match. Repeat in a fresh browser context. |

## Combined journey

Keep the read-only diagnostic hook confined to a disposable test build. Await a ready message and a nonempty digest for successful compiles. On refusal, await an explicit settled state. Never accept a timeout, a disabled shell alone or a missing test file as evidence.

Then combine the cases. Start A, delay its result, switch to B, return to A, complete a new request and release the old result last. Save, reopen in a clean browser and verify field, episode, purpose, hypothesis, active plan, critique count and evidence. Try a changed file and verify that the previous workspace survives.

## Runtime comparison protocol for T09

Use 1k, 10k and 100k rows for projection counts. Repeat Q3C on 1k, 8k and 32k rows with the same Rust sort. Use five alternating pairs per size as an initial diagnostic, record warm and cold samples separately and retain raw data, medians and ranges. Increase repetitions if results conflict. Separate bytes, CPU, heap, geometry and frame time.

See the [current browser path](../../../tests/smoke/fm2-browser-direct-loop.spec.ts), [Q3C measurement workflow](../../../.github/workflows/q3c-same-operation-materialization-pilot.yml) and [governed Quest baseline](../quest-compute/QCA0_BASELINE.md). Keep measurements from software Chromium separate from physical-device results.

## Release decisions

A code change closes only the behaviour it proves. Keep hardware, study, deployment and remote-compute decisions visible so a green local test cannot settle them by accident.

| Decision | Evidence to accept | Hold or recovery action |
|---|---|---|
| Local investigation | T01–T04 pass all eleven baseline cases, new boundary tests, the combined journey and the repository’s required checks. | Hold resumable-workflow claims on a wrong question, stale capture, partial write, ambiguous restore or broken archive. Keep history available. |
| Mac loopback | [PR #1097](https://github.com/TsatsuAmable/nemosyne/pull/1097) proposes comparing the same Rust worker on synthetic data. Verify 256 + 244 IDs, a one-row refusal at 1,001, reversed delivery and restart. | Only encode permitted fields. Verify that the wire bytes exclude memos, rows, paths and handles. Keep live integration out until T01–T09, A1 parity and the protocol review support it. |
| Quest and people | Repeat QCA0 with a valid governed build. For UXR4/5 and DSE6 capture input, frame pacing, sustained panel reading, Home, resume, motion and comfort. | Pair the same scene, build, dataset and action. Test controller and hand input seated and standing. Keep synthetic performance and human evidence separate. |
| Science and release | Retain frozen research behaviour, the failed FM5 value gate and owner-deferred production status. Reassess each only with its own evidence. | No automatic promotion of advice or new scoring. Deployed governance, signalling and live-source tests remain separate obligations. |

## Integration checks

Refresh main and reserve the affected files before coding. Each high-risk change records the invariant, production owner, plausible failure, falsifying test and exclusions. Recheck after implementation with a different order or input. Attach base and head, commands, results, skipped tests, rollback and residual risk. Update the appropriate evidence record only after verification.

Use the current [CI workflow](../../../.github/workflows/ci.yml) for the required checks. Run focused tests during development. At integration, recreate a normal production build, run the relevant project checks and verify the combined paths. The following ordinary checks supplement the per-task commands. Use a clean shell without instrumentation or a stale local preview server.

```bash
npm run typecheck
npm run lint
npm run architecture:boundaries
npm run architecture:boundaries:test
npm run build
npm run test:all
NEMOSYNE_SMOKE_PREBUILT=1 npm run test:smoke -- tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/analyst-journey.spec.ts
git fetch origin main
git rev-parse origin/main
git rev-parse HEAD
```

Run `npm run docs:check` when documentation or evidence records change. If a migrated finding genuinely changes disposition, edit `governance/review-findings.json` and regenerate its projection with `npm run governance:findings:write`. Keep the live roadmap short. Use it for owner, dependency, sequencing or status changes only.

### Verify coverage after a retry

When a shard times out, keep the first report. Run its affected test with coverage and the same limits, then compare the failing and passing observations. A passing shard alone cannot establish the combined result.

If the aggregate still reports the original failure, compare the artifact ID in the successful upload step with the ID in the aggregate download log. Two attempts can publish reports with the same name. A mismatched ID means the aggregate evaluated a different report. Record the discrepancy and obtain a clean run for the reviewed commit. Keep the original thresholds and require the combined check to pass.

### Evidence for the pull request

| Record | Required content |
|---|---|
| Scope | Task and finding, roadmap reference, base and reviewed head, responsible role, risk tier and excluded claims. |
| Before | Exact failing input, current control, command, trace or measurement, and the production entry point. |
| After | Same input and control, observed state before and after, new failure mode tested, CI at the same head, any skips and their consequences. |
| Compatibility | Archive and replay fixtures, changed consumer or format, decision reference, rollback and retained reader where applicable. |
| Review | A separate post-change challenge. Classify findings as BLOCKER, DEFER or SUGGESTION. Resolve every blocker before integration. |
| Handoff | Evidence location, residual risk, deployment or device limits, next unblocked task and worktree owner. |

If the reviewed head moves, obtain new evidence. If main changes a shared interface or invalidates the comparison, reconcile the change and rerun the affected checks. Attach the results to the existing task record and add the concise historical entry prescribed by the [roadmap](../../ROADMAP.md#agent-update-protocol).

### Decision when work is blocked

If the portable contract is held after T03, keep the compatible reader and mark F03 open. T06 and T07 can each follow T02 when selected. T10 is independent. T11 and T13 can gather evidence without authorising T12 or T14. Maintain a single active implementation change. A hardware, policy or scientific decision should hold only the claim it governs.

**Completion rule**

Close F01 with T01 and F02 with T02 after the production tests and review pass. Close F03 only after both recovery paths meet their contract. Close F04–F09 individually when each named observation is fixed. For F10 and F11, the recorded decision and its supporting evidence determine whether a product change is needed. Keep unresolved consumers, policy questions, hardware results and product-value claims open.
