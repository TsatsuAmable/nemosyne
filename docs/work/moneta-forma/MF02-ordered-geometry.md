# MF02 · Recover the distribution from its geometry

[BLOCKER B](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md#03-the-distribution-loses-its-axis) · [B1 and K02–K04](VERIFICATION.md) · [Delivery order](README.md#delivery-order)

**Owner** · Semantic representation and Forma. Start after [MF01](MF01-critical-goals.md). Use the [existing Rust distribution contract](../FM2_RUST_DIRECT_DISTRIBUTION_BINDING_V1.md).

## Decision and scope

Keep deterministic storage order. Derive spatial order from the measure and interval domain. The view must reveal which observations each mark represents and which summaries it omits. Keep reductions and statistical facts in Rust.

| Path | Responsibility |
|---|---|
| `src/moneta/representation/SemanticSnapshotV1.ts` | Preserve the source identity, producer bin, measure, ordinal, bounds, upper inclusion and count as a typed projection. |
| `src/moneta/forma/FormaSpatialCompiler.ts` | Map the domain to a disclosed axis. Provide the inverse mapping to each bin and its evidence. |
| `src/moneta/embodiment/FormaSpatialEmbodiment.ts` | Expose the same position, scale, count and trace on the delivered mesh. |
| `src/moneta/embodiment/ScalableTopologyEmbodiment.ts` | Retain the ordered histogram as a reference and reuse its mapping where compatible. |

## Delivery checklist

- [ ] Add the rising eight-bin fixture to the suites below. Join each trace to its Rust bin by producer ID and reconstruct order from the declared spatial axis. Record the original two of seven grid adjacencies. Compare against the ordinary adapter.
- [ ] Change an unrelated field, reverse row order and exercise equal counts, empty bins, the maximum endpoint and a nonuniform count pattern. Validate intervals independently of count. Never sort by height or parse the display label.
- [ ] Retain typed bin data from the admitted source through to the emitted plan. Keep public snapshot identities stable or follow the [format decision process](../../RFC_PROCESS.md) before changing their meaning. Model omissions of cumulative points and quantiles explicitly. Refuse a view that would omit a required summary.
- [ ] Run both desktop and constrained profiles inline and through the Worker. Confirm exact inverse lookup, coverage and truthful scale for each profile even when layouts differ.
- [ ] Rerun the suites and commit the mapping and regression cases together. Retain the source and recovered interval tables in the PR.

```bash
npm run test:integration -- tests/moneta-semantic-snapshot.test.ts tests/forma-spatial-compiler.test.ts tests/dse2-semantic-resolution.test.ts
npm run test:wasm -- tests/fm2-rust-direct-distribution-binding-wasm.test.ts tests/fm2-worker-direct-distribution-wasm.test.ts
```

**Exit** · All eight intervals, counts and seven ordered neighbour relations are recoverable. Supply the exact producer and property references to MF03. Stop on a missing coordinate, contradictory interval or receipt mismatch. No headset claim follows from software geometry.
