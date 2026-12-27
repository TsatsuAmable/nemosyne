# MF03 · Keep a hypothesis on its intended target

[BLOCKER C](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#04-one-hypothesis-spreads-to-every-bin) · [C1–C4, K05 and K06](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Forma admission and investigation context. Start after [MF02](MF02-ordered-geometry.md). Preserve the grounded and conjectural separation required by [RFC 0011](../../rfcs/0011-dual-epistemic-embodiment-and-preservation.md).

## Decision and scope

Resolve each mapping once against its exact evidence and the current question revision. A property such as `count` is shared by many bins. Matching only that property cannot authorise an override.

| Path | Responsibility |
|---|---|
| `src/moneta/forma/FormaAdmission.ts` | Resolve a grounded leaf by snapshot, source, producer identity and property. Check its declared status. Validate proposal, element, status and full context for conjecture. |
| `src/moneta/forma/ConjecturalProposal.ts` | Preserve the proposal’s per-element status, supporting references and disclosure. |
| `src/moneta/forma/FormaSpatialCompiler.ts` and `src/moneta/representation/DirectFeedbackLoop.ts` | Use the same resolved leaf for geometry, reverse explanation and disclosure. |
| `src/atlas/domain/CommittedInvestigationContext.ts` | Use the existing full live binding and revision comparison. Keep historical identity rules intact. |

## Delivery checklist

- [ ] In exploratory mode compile the eight-bin case. Bind one `HYPOTHESIZED` proposal element to the first node’s `count`. Repeat with the seven grounded siblings explicitly supplied. Observe the eight affected meshes on the old path.
- [ ] Count distinct nodes at admission, on the slice and in the reverse explanations. Vary the source, property, target and declared status one at a time. Test a second source with the same property, conflicting proposals for one leaf and missing targets.
- [ ] Replace property-only fallback with a single unambiguous resolution. Reject mismatches before publication. For sparse proposals retain validated grounded mappings for untouched leaves. Do not infer an observed status from an absent match.
- [ ] Revise the question on the same investigation node. Reject the old proposal, including one addressed only by that stable node ID. Preserve read-only historical display. Keep the current snapshot and active decision on refusal.
- [ ] Run the suites in both purposes. Compare the exact changed target, trace and wireframe with the seven untouched siblings. Commit only with evidence from both the inline and Worker paths.

```bash
npm run test:integration -- tests/forma-admission.test.ts tests/forma-spatial-compiler.test.ts tests/dse3-dual-mode-feedback.test.ts tests/fma-08-10-dual-epistemic.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts tests/fm2-replay-governed-direct-distribution-wasm.test.ts
```

**Exit** · Eight distinct targets survive. One proposal changes one target. Claim-bearing mode still rejects conjectural material. Stop on unresolved source, ambiguous legacy mappings, or any need to treat a historical record as a live capability. MF04 consumes this resolved mapping.
