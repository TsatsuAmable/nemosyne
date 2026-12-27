# MF06 · Let the researcher recognise the target

[DEFER F](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#07-a-critique-needs-a-recognisable-target) · [F1 and K11](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Interaction, accessibility and investigation. Requires [T05](../investigation-repair/T05-measure-selection.md), [T06](../investigation-repair/T06-detail-paging.md), [MF03](MF03-exact-bindings.md), [MF04](MF04-alternative-identity.md) and [MF05](MF05-final-variant.md).

## Decision and scope

A researcher should be able to select an interval, see the corresponding mark, ask for a change and recover that target later. A branch records an attempt. The researcher decides whether the change helped.

| Path | Responsibility |
|---|---|
| `src/moneta/representation/DirectLoopViewModels.ts` | Project a stable target, measure, interval, count, status and evidence from the admitted view. |
| `src/app/investigation/DesktopDirectLoopControls.ts` | Keep the stable key as the option value. Show the human description and announce selection changes. |
| `src/app/investigation/installInvestigationJourney.ts` and `src/app/dataset/SemanticDatumInspector.ts` | Bind the intended measure and exact selection to the existing inspection and critique path. |

## Delivery checklist

- [ ] Repeat the [captured desktop journey](../../review-plans/moneta-forma-rail-2026-12-26.png). Open Review & Recovery, compile the sample, choose two different bins and compare visible and accessible descriptions. Demonstrate the old identical surrounding text.
- [ ] Use the verified interval and endpoint inclusion to generate the description. For the rising fixture, the final bin contains eight observations from 70 through 80 inclusive. Show units only when supplied. Use a text cue for conjecture.
- [ ] Bind the visible selection and the highlight to the same producer identity. Confirm keyboard and pointer parity. Keep a direct preview distinct from the active world. Disable target-specific critique if the target cannot be inspected.
- [ ] Submit a boundary critique and compare the actual before and after mappings. If only device detail changes, disclose that the boundary concern remains unresolved. Keep adoption explicit.
- [ ] Save and reopen. Verify the exact target on a new activation. Reorder unrelated columns, change the question and replace the dataset. A stale target must produce no critique, branch or promotion.
- [ ] Run the suites and commit the accessible projection and journey. Record the equivalent XR selection task for physical qualification without inferring it from Chromium.
- [ ] Carry the [whole-dataset investigation](README.md#what-changed-inside-a-stable-whole) forward to FM3. Record whether the comparison, incomplete evidence and original state survive device adaptation, critique and return. Keep any unsupported step explicit.

```bash
npm run test:integration -- tests/fm2-desktop-direct-loop-rail.test.ts
npm run test:wasm -- tests/fm2-desktop-direct-critique.test.ts
npm run test:smoke -- tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/fm2-desktop-direct-loop-rail.spec.ts
```

**Exit** · Two bins have distinct, accurate descriptions. Critique, detail and replay identify the same leaf. Stop if a dashboard ID is the only explanation, a missing field triggers substitution, or a preview silently changes the active decision. Investigator understanding and physical Quest interaction require their own evidence.
