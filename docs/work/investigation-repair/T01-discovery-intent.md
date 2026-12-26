# T01 · Commit the intended discovery

Save the question, hypothesis and graph lineage as one operation. A rejected edit must leave the investigator exactly where they were.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F01 · Blocker | Investigation and NIL | FM1 / PT5C | Independent | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/atlas/domain/InvestigationAggregate.ts`
- `src/atlas/domain/CommittedInvestigationContext.ts`
- `src/atlas/domain/InvestigationGraph.ts`
- `src/investigation/DiscoveryEpisodeStore.ts`
- `src/atlas/AtlasCore.ts`
- `src/app/investigation/DiscoveryReasoningService.ts`
- `src/app/investigation/InvestigationJourneyController.ts`
- `src/app/investigation/InvestigationJourneyNilRuntime.ts`
- `src/interaction/nil/AtlasNilBindings.ts`
- `src/app/investigation/DesktopInvestigationJourney.ts`
- `src/vr/ui/InvestigationJourneyPanel.ts`
- `tests/config/test-groups.ts`

**Create**

- `src/atlas/domain/InvestigationIntentTransition.ts`

**New regression or diagnostic tests**

- `tests/intent-target-atomicity-wasm.test.ts` · `test:wasm`
- `tests/smoke/investigation-selection.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/pt5c-investigation-journey.test.ts`
- `tests/pt5c-xr-investigation-panel.test.ts`
- `tests/atlas-nil-bindings.test.ts`
- `tests/investigation-discovery-nil-replay.test.ts`
- `tests/smoke/fm2-browser-direct-loop.spec.ts`

## Interfaces and invariants

Current `observe`, `ask` and `hypothesise` commands, the selected episode ID and the aggregate’s graph and ledger. Keep existing verb shapes for recorded commands.

- `InvestigationJourneyController.selectDiscovery(discoveryId: string): Promise<void>`
- `DiscoveryReasoningSnapshot.activeDiscoveryId: string | null`
- `InvestigationAggregate.commitIntentTransition(change: InvestigationIntentTransition): CommittedContextActivation`

Use a discriminated transition for question, hypothesis and selection. A question carries an observation ID and question text. A hypothesis carries its target discovery ID and hypothesis text. A selection carries the target ID and resolves its last committed revision. For a baseline without a controller selection method, call the existing targeted hypothesis command and use the desktop selector for the browser case. For the proposed selection, send `FOCUS` with one target and `parameters.kind = "discovery"` on this journey executor. Reject ambiguous targets before mutation. The existing executor advances only after a successful handler. Move fallible preparation before the commit and keep the post-commit UI notification outside command acceptance.

## Work checklist

- [ ] **1 · Write the regression**

  Create A and B from one notice. Select A, save its hypothesis and compile. Today the episode says A while the active question says B. Also try starting B after A has a hypothesis and submitting a second, invalid hypothesis for B.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
await journey.selectDiscovery(aId)
await journey.hypothesise(aId, 'HA')
expect(atlas.getActiveInvestigationContext()?.intent).toMatchObject({
  researchQuestion: 'A?', hypothesis: 'HA'
})
expect(atlas.aggregate.discoveries.get(bId)?.hypothesis).toBeUndefined()
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/pt5c-investigation-journey.test.ts tests/pt5c-xr-investigation-panel.test.ts tests/atlas-nil-bindings.test.ts tests/investigation-discovery-nil-replay.test.ts
npm run test:smoke -- tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/investigation-selection.spec.ts
npm run test:wasm -- tests/intent-target-atomicity-wasm.test.ts
```

- [ ] **3 · Route selection by ID**

  Have the desktop and XR panels read the active discovery ID from the journey snapshot. Route selection through the shared controller. Use the existing FOCUS verb with a discovery target in this executor. Keep unrelated focus actions unchanged.

- [ ] **4 · Validate the target**

  Make the production NIL handler pass the target to the aggregate before it commits. Resolve the observation for a question and the exact episode for a hypothesis. Stage the graph and episode updates, validate their lineage, then canonicalise intent. A new question starts without a hypothesis.

- [ ] **5 · Publish once**

  Publish the staged changes in one synchronous commit. Keep graph and store object identities stable. Allocate the revision only after checks succeed. Invalidate the old preview, advance the command sequence once and notify after success. Remove the second write from the notification callback.

- [ ] **6 · Challenge the result**

  Create two questions with equal text. Focus the first by ID. Attempt a second hypothesis and a command against a previous dataset. Compare episode snapshots, graph, binding, sequence, events and preview before and after each refusal. Cancel an XR prompt and check that no command was sent.

- [ ] **7 · Rerun the checks and record the result**

  The selected A and normal B cases agree in panel, episode and compiler. A refused edit preserves the graph, episode, active binding, preview and sequence and emits no success event. Repeat with duplicate question text, stale dataset and cancelled XR entry.

> **Recovery if verification fails**
>
> Keep history readable. Disable the affected cross-discovery action if the transaction cannot guarantee target agreement. Never fall back to the last item in the list.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(investigation): commit discovery and intent atomically"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[NIL 429–490](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/interaction/nil/AtlasNilBindings.ts#L429-L490) · [Second write 23–50](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/InvestigationJourneyNilRuntime.ts#L23-L50) · [Episode 254–297](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/DiscoveryReasoningService.ts#L254-L297) · [Graph 71–92](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/domain/InvestigationGraph.ts#L71-L92) · [Selection 215–236](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/DesktopInvestigationJourney.ts#L215-L236) · [XR 166–198](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/ui/InvestigationJourneyPanel.ts#L166-L198) · [Sequence 67–83](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/interaction/nil/NilExecutor.ts#L67-L83)
