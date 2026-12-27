# RFC 0018 — Interchangeable compute transport

**Status:** Proposed technical contract; owner-approved direction (26 December 2026). No implementation or performance qualification claimed.

## Context and decision
The Mac M1 and Quest 3S are complementary compute nodes. Physical connectivity and protocol choice must not determine analytical semantics, representation identity or interaction grammar. Preserve the four canonical subsystems and existing Rust analytical authority; introduce a transport port at their existing runtime boundary, not a fifth domain authority.

The narrower [RFC 0017](0017-mac-assisted-analysis.md) and [QCA6-A1 plan](../work/quest-compute/QCA6_MAC_ASSISTED_ANALYSIS.md) govern the next scheduled QCA batch: direct versus Node worker loopback with the same WASM density operation, no headset, remote networking, export or production interface. This proposal does not change that scope or schedule; physical DC0 is not an A1 prerequisite.

## Contract
- Domain requests/results use versioned typed envelopes independent of adapter, with request ID, session/generation, dataset fingerprint, operation/version, provenance and explicit outcome. Runtime-local handles never cross as durable identity.
- Separate logical channels: reliable commands/results; latest-wins ephemeral poses; bounded, chunked bulk assets; optional media. Adapters declare capabilities (ordering, reliability, message size, flow control, security); reject unsupported requirements rather than silently weakening semantics.
- Local XR tracking, rendering and immediate manipulation must not await remote round trips. Reconcile authoritative changes asynchronously; reject stale generations and replies.
- Apply bounded queues, backpressure, cancellation, prioritisation, content-addressed caching and incremental scene updates. Bulk traffic must not starve control. Do not assume transport multiplexing alone guarantees isolation.
- Reconnect or switch adapters using explicit session recovery, durable identity and idempotency/deduplication; no silent duplicate mutation or lost evidence. Offline operation is limited to qualified local capabilities; unavailable operations report explicit refusal.
- Pair and authenticate peers, authorize operations, encrypt sensitive traffic, validate lengths/schema and resource limits; local network is not a trust boundary. No raw sensor export without permission and purpose.
- Preserve deterministic or provenance-bearing scientific outcomes across qualified adapters. Native Rust host must share analytical implementation and parity tests with WASM; no shadow analytical authority.

## Options
WebSocket binary is a simple baseline; WebRTC data channels offer browser-compatible reliability modes; QUIC is a native candidate; WebTransport is conditional on browser support. USB/ADB forwarding is a development baseline, not an assumed production interface. Wi-Fi, Ethernet and USB are link choices, not domain APIs. Reject a single hardwired protocol and remote-only rendering as mandatory architecture. No protocol, engine, serialization library or hardware purchase is selected.

## Verification and sequencing (DC0–DC2)
DC0: profile actual Mac and Quest, browser capabilities, link rates, RTT p50/p95/p99, jitter, loss, goodput, CPU/memory and XR frame pacing under concurrent bulk traffic. Compare available Wi-Fi, wired Mac/router and USB paths. Initial exploratory targets: LAN RTT p95 <=10 ms, remote acknowledgement p95 <=50 ms, 90 Hz frame budget 11.1 ms where supported; not acceptance claims until calibrated against QCA/UXR evidence.
DC1 (conditional after A1 evidence, physical DC0 and authority preflight): one existing Rust operation via a native host, parity against authoritative WASM including refusals and provenance. Keep existing local production path intact.
DC2 (conditional after parity and acceptance of the applicable RFCs): one real Quest interaction -> remote operation -> representation update, with two adapters demonstrating identical semantic outcomes. Inject loss, delay, reorder, disconnect, duplicate, stale reply, malformed payload and bulk saturation; verify local interaction, recovery and bounded resources. Stop on semantic drift, unsafe exposure, unbounded queues or frame pacing regression. Record negative results and retain local fallback where qualified.

Coordinate physical evidence with QCA/UXR and respect TEC/FM0 and investigation repair dependencies. No promotion of FM/DSE claims from transport benchmarks. Further distributed compute, generative Forma and graphics migration require separately scoped evidence and roadmap decisions.

## Resulting ADR
Pending technical review and qualified architecture implementation; this RFC records the approved direction without asserting implementation.
