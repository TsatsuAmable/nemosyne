# T06 · Make every admitted observation reachable

Keep the 256-row page and the 1,000-member Rust limit. Add navigation so the first page never becomes an accidental sample of the whole group.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F05 · Deferred | Detail inspector and runtime | DSE6 / A4 | [T02](T02-stale-results.md) | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/app/dataset/SemanticDetailTransition.ts`
- `src/app/dataset/SemanticDatumInspector.ts`
- `src/vr/scalability/SemanticMaterialisationGovernor.ts`
- `src/app/bootstrap.ts`
- `tests/config/test-groups.ts`

**New regression or diagnostic tests**

- `tests/semantic-paging-wasm.test.ts` · `test:wasm`
- `tests/smoke/semantic-paging.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/stream-a-a4-pagination-offset.test.ts`
- `tests/stream-a-a4-exact-datum-inspection.test.ts`
- `tests/stream-a-a4-semantic-datum-inspector.test.ts`
- `tests/density-semantic-detail-authority-fence.test.ts`
- `tests/stream-a-a3-explicit-return-navigation.test.ts`

## Interfaces and invariants

The T02 stale-publication rule, existing detail admission, Rust drill-down API and the current focus identity. Apply that rule to page and datum requests using their own request IDs.

- `SemanticDetailTransition.goToPage(offset: number): Promise<void>`
- `SemanticDetailTransitionSnapshot.offset: number`
- SemanticDetailTransition.inspectObservation(observationId: string) verifies absolute membership on the active page

Page starts are zero based. For 500 members, check offsets 0 and 256, counts 256 and 244, and final exact index 499. For 1,000, the last offset is 768 and the last count is 232. The interface must not fetch all pages to report a total. The test harness can traverse a known fixture and compare complete membership.

## MonetaBench starting evidence

The MBI-01 known-answer cases in `tests/semantic-drill-down.test.ts` reuse the pinned QCA6 density fixtures (original, permuted rows and irrelevant column). They exercise the real Worker/WASM authority, density instance geometry, registered cell selection, first-page exact datum inspector and return control for each 500-member cell. A separate direct Worker request checks the remaining 244 IDs against the fixture; it does **not** count as product page navigation. This calibration does not complete the T06 regression, T02 prerequisite, or MBI-01 qualification. Reuse the fixture and harness when implementing the full forward/reverse traversal and stale-response checks below.

## Work checklist

- [ ] **1 · Write the regression**

  Open a 500-member cell. The kernel can return 256 then 244 IDs, but the panel currently offers only the first 256. Reversing source order changes 244 visible IDs. The existing offset test inspects source text.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const ids = await traverseForward(cell500)
expect([ids.length, new Set(ids).size]).toEqual([500, 500])
expect((await inspectFinalMember()).offset).toBe(499)
expect((await query(cell1001, 0, 1)).refusal.code).toBe('RESOURCE_LIMIT')
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/stream-a-a4-pagination-offset.test.ts tests/stream-a-a4-exact-datum-inspection.test.ts tests/stream-a-a4-semantic-datum-inspector.test.ts tests/density-semantic-detail-authority-fence.test.ts tests/stream-a-a3-explicit-return-navigation.test.ts
npm run test:wasm -- tests/semantic-paging-wasm.test.ts
npm run test:smoke -- tests/smoke/semantic-paging.spec.ts
```

- [ ] **3 · Own page navigation**

  Give the transition one page request path for first, previous, next and return. Carry the offset, reported total, target, decision, generation and binding. Reject invalid offsets. Cancel or ignore the old page and exact-read callbacks when focus changes.

- [ ] **4 · Render the bounded range**

  Render Previous, Next and a range such as 257–500 of 500. Disable unavailable actions, preserve focus and announce loading or refusal. Replace the active page and release its materialisation. Obtain membership from Rust and retain the existing registration requirement.

- [ ] **5 · Verify exact membership**

  Resolve an exact read using absolute offset plus page index and verify returned identity. If the total exceeds 1,000, offer a narrower filter or subdivision. Keep the typed resource refusal. Never concatenate pages into an unbounded client-side list.

- [ ] **6 · Challenge the result**

  Delay the exact reply for page two. Navigate back, select a different cell and release the reply. Keep the new cell and its count. Repeat at the last row, the cap and one beyond it. Compare the set of IDs against a known fixture, including missing values.

- [ ] **7 · Rerun the checks and record the result**

  Visit 256, 257, 500 and 1,000 members. Forward traversal yields each ID once. The last pages have 256, 1, 244 and 232 IDs respectively. Check reverse navigation, the final datum, an empty result and a delayed page after switching cells. A 1,001-member cell still refuses a one-row request.

> **Recovery if verification fails**
>
> Return to the parent overview. Keep the total and partial range visible, even if paging is disabled. Clear a stale selection before enabling exact reads again.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(detail): navigate bounded semantic pages with exact membership"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Selection 519–607](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticDetailTransition.ts#L519-L607) · [Exact read 362–425](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticDetailTransition.ts#L362-L425) · [Inspector 185–224](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticDatumInspector.ts#L185-L224) · [Rust limit 243–299](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/wasm/src/moneta/drill_down.rs#L243-L299) · [Current test 1–14](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/stream-a-a4-pagination-offset.test.ts#L1-L14)
