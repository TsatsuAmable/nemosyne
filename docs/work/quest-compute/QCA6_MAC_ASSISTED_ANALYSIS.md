# QCA6 — Mac-assisted analysis

**Next batch · QCA6-A1 · No headset required**

[Roadmap](../../ROADMAP.md#next-work-and-ownership) · [RFC 0017](../../rfcs/0017-mac-assisted-analysis.md) · [Architecture and protocol](../../architecture/MAC_QUEST_ARCHITECTURE.md)

The first question is whether the same investigation survives a round trip to a host worker with its identity, evidence and refusals intact. Keep standalone WebXR as the control. The existing TEC/FM0 priority and the [QCA0 physical rerun](QCA0_BASELINE.md) remain in force.

## A1 — Compare one density investigation on loopback

**Owner role** — analytical runtime engineer, with a separate review of dataset identity and field access. Claim the work against current main before coding. Coordinate any shared worker or Atlas changes with the active owner. Keep A1 isolated from the production app.

1. Pin the worker build, dataset fingerprint, model, decision and 10 × 10 density plan. Verify the hashes of the [original and two variants](../../architecture/MAC_QUEST_ARCHITECTURE.md#section-07) before running them. Force density only in the test harness.
2. Use the existing [analytical worker](../../../src/atlas/ports/analytical.worker.ts) and [Rust detail implementation](../../../wasm/src/moneta/drill_down.rs) for both paths. Use the [Node harness](../../../tests/helpers/governedCaptureWorkerThread.ts) as a reference for loading WASM. Keep test shims out of production.
3. Compare a direct read with a test-only, loopback-only host using the same WASM build. Have the host open a fixed synthetic fixture. The client sends a binding and a selection. Return only the bounded view and member IDs. Exclude row maps, file paths, WASM handles and the original file from the wire.
4. Capture each request, response size, queue, kernel and round-trip durations, disposition and build identity without recording row contents. Keep connection-specific IDs separate from deterministic result comparisons.

## Evidence required in the implementation PR

| Test | Required outcome |
| --- | --- |
| Original fixture | Cells `0-9` and `9-9` each contain 500 members. Pages of 256 and 244 recover each set exactly, without gaps or duplicates. |
| Reordered rows and irrelevant field | Counts are unchanged. Compare ordered IDs and provenance to the direct path **for that same file**. The extra field never crosses the link. |
| Over limit | A separate 1,001-member cell returns `RESOURCE_LIMIT` even with a page limit of one. A transport error cannot stand in for a kernel refusal. |
| Stale response | Select A, B, then A. Deliver the first A last. Also restart the worker and replay an old binding. Neither result can update the current view. |

**Exit** — retain a repeatable command, fixture and build identities, parity results, refusal and stale-response tests, byte counts and timings. State whether the experiment supports continuing. No performance or product claim follows from loopback.

**Stop** — a mismatched result, leaked field or handle, stale commit, JavaScript analytical fallback or dependence on a live network invalidates the experiment. Preserve failure evidence and keep standalone unchanged.

## After A1

Only A1 is scheduled. Review its evidence and resolve RFC 0017 before integrating a remote client or service. Keep A2 and A3 on synthetic data and loopback until pairing and recovery are verified. A4 requires a corrected QCA0 run and matched physical conditions. S1 and S2 remain conditional under the [delivery plan](../../architecture/MAC_QUEST_ARCHITECTURE.md#section-12).
