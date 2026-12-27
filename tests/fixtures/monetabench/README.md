# MonetaBench public aggregate calibration fixture

`aggregate-smoke.csv` is an exact byte copy of the project-generated synthetic
fixture in [nemosyne-data@c5682db](https://github.com/TsatsuAmable/nemosyne-data/blob/c5682db2fd64dad1845018ca39cda47b2323de31/data/synthetic/aggregate-family/smoke.csv).
SHA-256: `fdf00e605fa243afe557b2043fddb63cf899081d2f108aed491d13e05a1500e1`.
Governed dataset ID `synthetic.aggregate-family`, content digest
`sha256:9bbd62297c428644f7614201e137acb4aebeeda9fc30cddf568620edb60e67d5`.
Source of truth is the lab catalogue, not this regression copy.
Source ID is explicitly used as durable row ID on JSON ingestion.

MBI-02 uses forced candidate and fixture facts, actual isolated analytical
Worker/Rust/WASM, production representation surface/Three.js artifact and
selection callbacks, detail overlay and exact inspection API. Headless
diagnostic chrome and device input dispatch are test seams. It is not a
test of automatic representation selection, GPU rendering/readability,
physical Quest/Mac, real network or human comprehension. Full governed
per-row source provenance is unavailable in the current inspection contract;
test checks dataset/decision/element/observation lineage and explicit
UNAVAILABLE instead of fabricating it. See #1106.

## MBI-03 source-relationship graph calibration

The offline test helper `tests/helpers/knownAnswerGraphFixture.ts` reproduces
the exact generated JSON bytes from the governed public lab catalogue,
pinned at [nemosyne-data@f5af45a](https://github.com/TsatsuAmable/nemosyne-data/tree/f5af45a081d95dc6366371a9bb0f14ae2a4e8969).
It verifies the SHA-256 of the serialized input before parsing it for Worker
registration, avoiding runtime network access or three large generated copies.

| Source | SHA-256 |
|---|---|
| [smoke.json](https://github.com/TsatsuAmable/nemosyne-data/blob/f5af45a081d95dc6366371a9bb0f14ae2a4e8969/data/synthetic/relationship-graph-family/smoke.json) | `6aebc2e12af54a0e2f81d08dac185270ce168c1060459113e5f9a7a758efb348` |
| [row-permuted.json](https://github.com/TsatsuAmable/nemosyne-data/blob/f5af45a081d95dc6366371a9bb0f14ae2a4e8969/data/metamorphic/relationship-graph-family/row-permuted.json) | `8787dc1b564569bbf8a6272826b5adfc60da010f505108c85701b2327324ba2f` |
| [irrelevant-column.json](https://github.com/TsatsuAmable/nemosyne-data/blob/f5af45a081d95dc6366371a9bb0f14ae2a4e8969/data/metamorphic/relationship-graph-family/irrelevant-column.json) | `6cb9a3415e9ec1aef2ea2f5d688486ea14edabd3b1ce09a690a02b92460f20bc` |

The oracle is 1,000 nodes, 1,000 directed unit-weight edges, four disjoint
250-node cycles and in/out degree one. The regression checks exact
source topology and durable semantic IDs across variants, all instance/line
endpoints in the Three.js scene, the production registered selection callbacks
for node-0000, its actual edge and node-0001, bounded exact datum UI and return
to the unchanged original graph. The cross-cycle edge node-0000→node-0250
does not exist in the scene; a direct, validly encoded missing-edge target
query must return DELETED_TARGET from Rust. That direct query is an authority
control, not a user navigation feature.

The test fixes the candidate and supplies presentation facts; it does not
exercise automatic arbitration, the full dataset-loader UI, physical
ray/controller input, GPU readability, or a human's ability to discover a
particular outgoing edge. Plain line segments and ordered endpoint IDs do
not by themselves visibly distinguish source from target; the inspector also
does not compute/display weak-component membership as a graph result. No
full source-row provenance is fabricated: the inspector verifies dataset,
decision, family, element and observation lineage and explicit UNAVAILABLE.
MBI-03 remains unqualified until the supported directional/relationship
interaction and human/device evidence are obtained. See #1110.
