# MF04 · Make alternatives reflect what changed

[BLOCKER D](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#05-history-can-misidentify-a-change) · [D1–D3, K07 and K08](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Atlas, Moneta and persistence. Requires [MF01](MF01-critical-goals.md), [MF02](MF02-ordered-geometry.md) and [MF03](MF03-exact-bindings.md). Preserve the [T04 compatibility decision](../investigation-repair/T04-portable-restore.md).

## Decision and scope

Use three comparisons for three questions. A new question can justify a new decision even when the view looks identical. A new attempt may leave both unchanged.

| Question | Compare | Owner |
|---|---|---|
| Was the same decision made? | Durable question revision, purpose, source, requirements, policy and admitted mapping | `src/moneta/representation/MonetaHypothesisEngine.ts` and `src/moneta/representation/DirectEmbodimentCompiler.ts` |
| Was a different view delivered? | Final geometry, channel meaning, target, status, omissions and disclosures | `src/moneta/forma/FormaResolutionBroker.ts` and `src/moneta/representation/DirectFeedbackLoop.ts` |
| What did the researcher do? | Attempt, parent, critique, target, decision and outcome | `src/atlas/domain/InvestigationAggregate.ts` |

## Delivery checklist

- [ ] Record a critique requesting a change in mark shape. Rename only the desktop budget. Then restore its name and restrict `allowedShapes` to spheres. Reproduce the two reversed outcomes through `resolveDirectAlternativeFromCritique`.
- [ ] Hold the data fixed while changing the question on the same node and while adding one valid conjectural binding. Compare decision, content and event identity separately. Include the ordinary and direct paths.
- [ ] Bind the decision to its durable inputs. Compare delivered content and the targeted difference for novelty. Exclude timestamps, profile names and regenerated IDs from visual novelty. Keep those facts in provenance. Do not equate a changed view with successful remediation.
- [ ] Save and reopen an alternative. Restore the same parent, target and explanation without automatic adoption. Revalidate live authority separately. Check legacy readers and a new runtime activation. Seek a format decision before changing stored identity semantics.
- [ ] Run the suites, then the combined A1–D3 journey. Commit the comparison change with the replay and refusal tests.
- [ ] Trace the [reversal and stable control](README.md#what-changed-inside-a-stable-whole) through the application. Record where the two cases first become indistinguishable if the experience cannot support the comparison. Report that gap to FM3 separately from the identity fix.

```bash
npm run test:integration -- tests/dse3-dual-mode-feedback.test.ts tests/fm2-alternatives-road-not-taken.test.ts tests/fm1-fm2-exit-qualification-direct.test.ts tests/forma-resolution-broker.test.ts
npm run test:wasm -- tests/fm2-replay-governed-direct-distribution-wasm.test.ts
```

**Exit** · Renaming does not branch. A valid shape change can branch. A mixed proposal and a grounded decision remain distinguishable. Repeated identical decisions survive replay. Stop if existing IDs would need silent reinterpretation, an old file loses attribution, or a preview promotes itself.
