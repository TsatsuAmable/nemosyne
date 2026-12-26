# Software reuse architecture — an evidence-governed assembly, not a new platform

26 December 2026 | Proposed design accompanying [PR #1100](https://github.com/TsatsuAmable/nemosyne/pull/1100). [Audit/matrix](SOFTWARE_REUSE_AUDIT.md) and [prototype plan](../work/SOFTWARE_REUSE_PROTOTYPES.md). Subordinate to [governing vision](../Nemosyne_Definitive_Vision_and_Roadmap.md), [Full Moneta](FULL_MONETA_SEMANTIC_EMBODIMENT_ARCHITECTURE_PLAN.md), [layered world design](LAYERED_GENERATIVE_DATASPHERE.md), [DC programme](../work/DISTRIBUTED_COMPUTE_CAPABILITY_EXPANSION.md) and [interchangeable transport RFC](../rfcs/0016-interchangeable-compute-transport.md). No runtime, public schema, implementation dependency or service approval in this proposal.

## Design principle

Nemosyne is not a general scientific-visualization toolkit, game engine, distributed scheduler, database or neural-network library. Its differentiated value is the scientific transformation of data into a navigable, explainable and evolving datasphere with investigator-directed discovery. Reuse mature components for standard mechanics and methods. Build the smallest Nemosyne-owned domain glue that makes independent components obey a coherent epistemic contract. Prefer configure → adapter → extend upstream → fork as last resort → bespoke only for a proven gap. Do not replace working commodity libraries merely for uniformity.

## Four authority owners; replaceable machinery

```text
                    InvestigationAggregate / NIL / intent / branch / evidence lineage
                                      |                         ^
Data ingest -> Rust canonical analytical kernel -> L0 receipts   |   findings/admission
             [shared Rust native/WASM, qualified algorithms]    |
                             |                                  |
        L1 procedural -------+--------------------+             |
         [VTK / Rust geometry adapters]           |             |
        L2 semantic [Moneta/RepresentationGraph] -+--> L4 learned proposal
        L3 simulation [explicit model/solver] ----+    [MLX/ONNX/PyG/etc]
                             |                         |
                             +--- Forma admission -----+
                                      |
                  typed perceptual plan / admitted world projection
                                      |
           +--------------------------+-------------------------+
           |                          |                         |
       local WebXR             native OpenXR candidate    offline Rerun/ParaView
     (existing renderer)        (Godot first)             (observer/oracle only)
```

Execution backend (inline/worker/native static/Ray/Dask), transport (loopback/WS/WebRTC/WebTransport/native) and embodiment (three.js/Godot/other) are independent selections. Host-side OpenUSD may compose or exchange derived scene assets; it is not the representation graph, transport protocol, authoritative world contract or semantic store. Rerun is an observer, not a fifth product subsystem. VTK/TTK may generate candidate geometry or serve independent reference; no external Python/C++ result becomes canonical analytical evidence without the Rust-owned versioned operation contract, parity, receipt and approval. A new canonical scientific kernel in another language requires separate explicit architecture decision, not implicit adapter substitution. No TS scientific fallback. No duplicate dataset identity, semantic authority, model registry, Memory Palace or investigation aggregate.

### Proposed adapter surface (logical, not new schemas)

| Seam | Reuse candidate | Nemosyne retains |
| --- | --- | --- |
| AnalyticalExecutionPort / shared Rust operations | Rust native execution, mature Rust algorithm crates; external reference tools | Canonical operation/algorithm ID, semantics, typed results and receipts; runtime-local handles never travel |
| Job execution placement | Static process/worker; optional Ray/Dask backend | Versioned job spec, capability, locality/allowlist, cancellation and result admission; no scheduler-owned truth |
| Transport | Existing WebRTC/WS, compare WebTransport and native adapters | Message envelopes, authentication, reliable control, bulk chunk integrity, lossy ephemeral pose, generation/revision/branch fences and budgets |
| Geometry/scene interchange | VTK mesh/filter, USD composition, glTF assets | Layer identity, correspondence, coordinate system, units, evidence links, revision and provenance; asset cache not state authority |
| Embodiment | Current WebXR, alternative native runtime | Existing admitted plan, stable picking, intent mapping and local safety/comfort |
| Model proposal and simulation | ONNX/MLX/PyG, SciPy/Mesa/DoWhy | Learner/model/solver identities, intervention assumptions, materialized outcomes, validation/refusal, grounded vs conjectural |
| Observation | Rerun, Perfetto, OpenTelemetry | Consent, minimization, trace evidence identity and qualification; derived local recordings disposable |

### Layered interchange and scientific invariants

Start with one governed dataset and distinct layer IDs. L0 is immutable evidence; no USD prim, material or model latent overwrites it. L1 consumes explicit operations; L2 binds meaning to existing snapshot/graph; L3 includes scenario, time, solver/version and intervention inputs; L4 must consume all L1–L3 as structured references and can propose alternative layout, navigation, metaphor and relations but cannot silently update L0–L3. Every visible data-bearing property resolves back to admitted semantic binding or labeled conjecture and exact version. Optional decorative geometry must never be presented as evidence.

USD experiment: one prim path per *projection* with durable domain ID attribute or sidecar; allow many projections per entity. Separate authored layers and scenario variants; preserve stable namespaces across updates. Validate composition output against domain dependency/revision and explicit conflict policy **before** emitting transactional snapshots/deltas. USD strength order is an authoring rule, not epistemic precedence. Units and transforms explicit; incompatible frames juxtapose/refuse, never imply common axes. Preserve epistemic status when overlays toggle, including uncertainty. LOD/mesh decimation cannot delete mandatory semantics. Export positions, topology, IDs and content-addressed assets via a minimal typed manifest; compare glTF + manifest versus USD + manifest under exact same workload. Do not ship full host scene graph, raw source data or Python environment to headset.

### Timing, locality and resilience

Quest owns immediate sensor sampling, pointer/hand interaction, head pose, local rendering, comfort, cancellation UI and cached admitted content. Host handles asynchronous bounded jobs (CPU, GPU, model, solver, geometry); static dispatch initially. Distinguish transport latency, scheduling wait, compute, materialization, transfer and client adoption; do not subtract unsynchronized clocks to claim one-way latency. Trace job ID across components, local monotonic spans, ping-pong RTT and measured goodput. Prioritize control and pose over bulk, coalesce latest ephemeral state, backpressure reliable queues, bound in-flight bytes/objects, cancel obsolete generations, atomically swap accepted snapshots. Disconnect leaves last admitted state visibly stale and local input operational; no invented facts or implicit acceptance. Local host must not rely on Mac or Quest being available to run contract tests. Ray resource tags are placement hints, not security or hard memory quotas; no untrusted pickle/jobs or public dashboard; static/job sandbox boundaries still required.

## Security, licensing and ownership

Nemosyne stays MIT. Before any dependency PR pin release, hash and feature flags, generate license/NOTICE/SBOM and review transitive packages, model weights and training data independently. Verify no unapproved paid/cloud service, telemetry, remote dataset upload, credential exposure, native binary ambiguity, or restrictive redistribution obligations. TOST differs from Apache-2.0; GUDHI's modules may pull GPL/LGPL; Unity/Epic use conditional proprietary terms. Treat commercial databases, hosted orchestrators, cloud inference and paid licenses as out of scope. No external model requests or data egress in prototypes; local synthetic/public fixtures only. Restrict process privileges and network binding, validate all external outputs as untrusted (including binaries, model JSON/scene and archives). Do not blindly execute generated code or engine scripts.

Research-only adapters live outside production import graph until reviewed; no production-readiness state mutation in this docs-only PR. A candidate introducing a runtime service must register its deployment/testing obligations under the existing production-readiness governance, regenerate projection, and satisfy RFC/ADR process before implementation. Lane dependencies and owner-approved forward tranche remain in ROADMAP. Keep feature-flag rollback/fallback to previously qualified path, no fallback to alternate ungoverned analytics.

## Decision criteria and counterexamples

Hard failures: missing evidence link, identity/replay drift, unbounded memory or queue, stale result adopted after branch/intent change, unsupported analytical/causal claim, no device-local interaction during remote loss, data/credential egress, incompatible license or paid resource. Stop even if speed/beauty improves. Scientific parity is method-specific, not tolerance for changing method. Document exact or numerical equivalence and independently validated tolerances; non-equivalent method = separate version/semantics and qualification. A candidate may provide new capability rather than same functionality, but must demonstrate held-out task utility and resource cost; appearance alone is insufficient.

Compare against the incumbent and the simplest alternative; score only after hard gates. Proposed weighted secondary rubric: 30% investigator/scientific value, 25% total maintenance and removable owned code, 20% end-to-end performance/resource cost, 15% portability/operational burden, 10% maturity/support. Score 0–4 with measured or explicitly unknown evidence, not arbitrary numeric ranking now; missing critical data prevents ADOPT. Use the smallest adequate dependency and no permanent forks by default. Report negative results and preserve baselines. All adoption decisions require exact-head independent review and applicable existing FM/TEC/MF/T/DSE, QCA/UXR, study and device gates; no new shortcut.

## Highest-value recommended assembly to test first

Existing Rust/WASM + Arrow and current WebXR + IWSDK/UIkit/three-mesh-bvh; host OpenUSD/glTF scene projection; VTK/TTK/KeplerMapper as scientific geometry/reference tooling; Rerun local spatial debug; existing worker/static dispatcher vs Ray/Dask only when needed; SciPy/Linfa references; explicit simulation (SciPy/Mesa) plus small local structured learned proposer (MLX/ONNX/PyG or llama.cpp). Godot is native embodiment challenger, not a selected replacement. Reassess with real hardware after repair; no claim that M1 can run full world model or that any native engine beats current WebXR.
