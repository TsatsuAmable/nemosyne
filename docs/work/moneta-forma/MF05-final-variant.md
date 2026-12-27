# MF05 · Validate the view that reaches the device

[DEFER E](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#06-device-limits-need-an-output-check) · [E1–E2, K09 and K10](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Forma and runtime performance. Requires [MF02](MF02-ordered-geometry.md), [MF03](MF03-exact-bindings.md) and [MF04](MF04-alternative-identity.md). Schedule after T05–T06. Physical qualification remains under [DSE6](../DSE6_QUALIFICATION_BATTERY.md).

## Decision and scope

A lower-cost view may omit optional detail only if every mandatory fact remains recoverable. Decide admission against the delivered mapping. The selected budget describes constraints, while the final view supplies evidence.

| Path | Responsibility |
|---|---|
| `src/moneta/representation/DirectEmbodimentCompiler.ts` | Handle capacity before making a copy that would lose Atlas authority. |
| `src/moneta/forma/FormaResolutionBroker.ts` | Compare actual channels, shapes, opacity, required leaves and costs with the request and omissions. |
| `src/moneta/forma/FormaSpatialCompiler.ts` and `src/moneta/embodiment/FormaSpatialEmbodiment.ts` | Expose the final mapping, including any visible emphasis and inverse lookup. |

## Delivery checklist

- [ ] Set the expansive profile to two channels. Compare the reported removed surface with actual voxels and the elevation grid. Request scatter explicitly. Compare point and distribution emphasis using geometry and material attributes in addition to the rationale.
- [ ] With the 100-row table, request 49, 50 and 51 bins on both profiles. Reproduce the missing-capability error at 51 constrained bins. Include an actually stale snapshot as a refusal control.
- [ ] Keep the runtime-issued snapshot intact. Return a specific capacity refusal when the full view cannot fit. Only accept a coarser view if Rust issues a new authorised result with disclosed losses and the required correspondence. No arbitrary prefix truncation.
- [ ] Reconcile declared channels with the final encoding. Explain any permitted substitution. Refuse unsupported mandatory shapes, missing leaves and unsupported foregrounding. Do not advertise changes that only affect labels.
- [ ] Separate plan cost from actual allocation. In the original eight-sphere case a 2,175-byte plan cap failed and 2,176 passed. The distinct Three.js geometry arrays held 97,024 bytes alone. Test each budget against its own scope. Keep GPU and headset performance claims open.
- [ ] Run the suites and commit the final-view checks with a per-profile record of delivered channels, omissions, cost scope and refusals.

```bash
npm run test:integration -- tests/dse2-semantic-resolution.test.ts tests/forma-resolution-broker.test.ts tests/fm3-4-composition-resolution.test.ts tests/fm1-perspective-product.test.ts
npm run test:wasm -- tests/fm2-worker-direct-distribution-wasm.test.ts
```

**Exit** · Both profiles preserve required facts or return a truthful refusal. Stop on any need to transfer a runtime handle, relax admission, silently change coverage or present plan estimates as device measurements.
