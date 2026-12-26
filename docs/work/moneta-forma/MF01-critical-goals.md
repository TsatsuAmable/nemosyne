# MF01 · Enforce critical facts before ranking

[BLOCKER A](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#02-critical-goals-can-disappear) · [A1, K01 and K08](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Moneta and scientific review. Start after [T01–T04](../investigation-repair/README.md#first-batch). Share the scoring files exclusively with this task while it is active. Keep the [T13](../investigation-repair/T13-source-effects.md) heuristic experiment and [T14](../investigation-repair/T14-evidence-policy.md) policy decision separate.

## Decision and scope

Require positive support for each critical property. A close ranking or a high score cannot compensate for a missing fact. Unknown support remains a reason to withhold the candidate. If none qualify, explain what the researcher must supply or change. Any change in the scientific meaning of eligibility needs the [existing decision process](../../RFC_PROCESS.md).

| Path | Responsibility |
|---|---|
| `src/moneta/representation/RepresentationRequirements.ts` | Derive the requirements from the committed task and variables. |
| `src/moneta/representation/MonetaHypothesisEngine.ts` and `src/moneta/representation/FitnessModel.ts` | Keep unsupported critical facts out of the scoring stage. Preserve the treatment of preferences. |
| `src/app/dataset/LoadDatasetUseCase.ts` and `src/moneta/representation/ActionableNil.ts` | Compare the returned source contract with the choice before publication. Expose the missing fact and remedy. |
| `src/moneta/representation/DirectEmbodimentCompiler.ts` | Carry the same requirements into direct compilation. A partial preview must disclose its losses and keep the active decision unchanged. |

## Delivery checklist

- [ ] Extend the loader and hard-constraint tests below using the 100-row fixture. Make chronology critical, then edge connectivity. Confirm that the current histogram still wins. Add a case with two critical goals where the candidate satisfies only one.
- [ ] Show the failure through the Worker and loader. Test a candidate declaration that the returned source cannot support. Assert that a ready payload alone cannot replace the current view.
- [ ] Resolve each goal as preserved, lost or unknown before ranking. Reject both lost and unknown critical goals. Require matching source evidence at adoption. Avoid giving partial credit for an unproved critical fact.
- [ ] Apply the [stable whole example](README.md#what-changed-inside-a-stable-whole). Both overall histograms are identical. When the question requires comparison by group and period, reject a total alone and state which evidence is missing.
- [ ] Exercise individual inspection followed by a direct histogram. Require a disclosed supplementary view or a refusal. Keep the ordinary decision, question and evidence intact.
- [ ] Rerun the commands below. Confirm the ordinary distribution remains eligible, explicit exact values still exclude a histogram and a missing critical fact produces an actionable reason. Commit the change with the failing and passing evidence.

```bash
npm run test:integration -- tests/moneta-hypothesis-hard-constraints.test.ts tests/moneta-requirements-contract.test.ts tests/actionable-nil-ambiguity.test.ts tests/stream-m-m3-distribution-production-cutover.test.ts
npm run test:fast -- tests/tec3-ma2-decision-layer-controls.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts
```

**Exit** · Selection, adoption and partial preview agree about the required facts. Pass the supported facts and explicit omissions to MF02. Stop if a change to model weights or a fabricated source assertion is needed to force the expected winner.
