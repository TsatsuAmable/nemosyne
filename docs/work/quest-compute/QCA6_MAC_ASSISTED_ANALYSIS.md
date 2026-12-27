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

## A1 local candidate evidence — 27 December 2026

[Claim #1102](https://github.com/TsatsuAmable/nemosyne/issues/1102).
Run `npm run wasm:dev` then
`npm run test:wasm -- tests/qca6-a1-loopback-wasm.test.ts tests/tec1-governed-capture-worker-runtime.test.ts --reporter=verbose`.
The two suites passed all 9 tests, including the existing real-worker governed
capture/replay tests. The new experiment uses two distinct Node worker runtimes
running the unchanged analytical Worker and Rust/WASM; the HTTP host binds only
to 127.0.0.1. The fixed test model bypasses product choice, **not** Rust analysis.
No device, cloud compute rental, network-dependent fixture retrieval or product
transport is needed. The original source bytes and hashes are listed in the
[fixture record](../../../tests/fixtures/qca6/README.md).

Build (local Linux x86-64, Node 24.24.0, Rust 1.101.0, wasm-bindgen 0.2.131;
development profile; release build compiled but the Binaryen optimiser download
failed, so the successful dev build was used instead):

- WASM SHA-256: `2018e774d1ed4b3a5f177b4076a27117e68adaa98fd0798851ccc8af9e0ca9cd`
- JS glue SHA-256: `baee896ea18e6a14afb73bb91cb6b97628c990c2ca2f71d46bfec8ccb0f74857`
- Worker source SHA-256: `dd30f5df2d0ddd1927236d0f965b243400685626359c42e674d1475f6469e265`
- Kernel version: `0.2.1`; density algorithm: `bivariate-binned-density-columnar-v1`.
- Decision: `qca6-a1-forced-density`; fixed test model
  `qca6-a1-test-only-fixed-density-v1`, SHA-256
  `6253338a5c419c53a96b81dce1a5092025948914fc9e6879acba616afe99005a`. Grid: x/y, 10 × 10.
  This is a test-only model descriptor, not a promoted fitness artefact.

| Fixture | Rust dataset fingerprint |
| --- | --- |
| smoke.csv | `44b800ed56350927611ae4507af0db34f05faf7b7240fb626d1b4ef2a74e1f6f` |
| row-permuted.csv | `ab963004d968bf225a42e492f63ea96cdd95ed9c6818a929c5dbdceacd599ddf` |
| irrelevant-column.csv | `0d82f7addff8c5accdda34928237d6e57338cbacd3cc4f21a6b9829429eb0347` |
| resource-limit-1001 | `481448bc9570dd40d115066c9bef6f51197d48383b5760d598a07d8515675205` |

The full density envelopes matched within each file. All three grids have
exactly two occupied cells, 500 per cell, with 100 cells including empty cells.
For each of six occupied-cell investigations the two pages matched the direct
worker in order, counts and IDs and the pinned fixture membership (256 + 244).
The irrelevant control field was present in direct Rust compact views but
absent from the wire. All response paths require the exact bounded schema.

One 21-request sample from the local development build follows; the test logs
emit individual selection/request/epoch identities, build and disposition,
without recording member IDs or row contents. Bytes are actual UTF-8 JSON body
bytes, excluding HTTP headers, TCP framing and registration. Queue is measured
from admission to dispatch. Kernel is the existing Worker diagnostic around
the Rust bridge (includes ABI work, not pure Rust CPU cycles). RTT is the client
request-to-complete-response time, including host and transport. These are
single-run observations, **not** Wi-Fi, Quest/Mac, frame-time, capacity, or
comparative transport benchmarks. Rejections have no queue/kernel measurement
because they did not dispatch.

| Request | Cell / offset | Req B | Resp B | Queue ms | Host kernel ms | Direct kernel ms | RTT ms | Disposition |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| smoke.csv | 0-9 / 0 | 369 | 2700 | 0.035 | 2.548 | 3.676 | 17.218 | parity |
| smoke.csv | 0-9 / 256 | 371 | 2744 | 0.004 | 1.623 | 2.294 | 9.463 | parity |
| smoke.csv | 9-9 / 0 | 369 | 2812 | 0.002 | 1.669 | 1.527 | 3.862 | parity |
| smoke.csv | 9-9 / 256 | 371 | 2743 | 0.002 | 3.248 | 1.754 | 5.443 | parity |
| ABA-B | 9-9 / 0 | 369 | 2810 | 0.002 | 2.005 | — | 3.908 | adopted |
| ABA-A2 | 0-9 / 0 | 369 | 2702 | 0.003 | 1.318 | — | 3.681 | adopted |
| ABA-first-A | 0-9 / 0 | 369 | 2702 | 0.003 | 4.431 | — | 7.934 | discarded-stale |
| field-injection | 0-9 / 0 | 402 | 32 | — | — | — | 1.059 | rejected |
| same-connection-replay | 0-9 / 0 | 369 | 32 | — | — | — | 1.416 | rejected |
| changed-decision | 0-9 / 0 | 354 | 32 | — | — | — | 0.988 | rejected |
| restart-old-binding | 0-9 / 0 | 369 | 32 | — | — | — | 1.570 | rejected |
| restart-current | 0-9 / 0 | 369 | 2700 | 0.003 | 1.298 | — | 2.575 | adopted |
| row-permuted.csv | 0-9 / 0 | 369 | 2810 | 0.005 | 1.313 | 1.548 | 4.450 | parity |
| row-permuted.csv | 0-9 / 256 | 371 | 2633 | 0.007 | 1.596 | 1.185 | 3.524 | parity |
| row-permuted.csv | 9-9 / 0 | 369 | 2811 | 0.001 | 1.110 | 1.536 | 2.385 | parity |
| row-permuted.csv | 9-9 / 256 | 371 | 2743 | 0.002 | 1.440 | 1.260 | 2.918 | parity |
| irrelevant-column.csv | 0-9 / 0 | 369 | 2702 | 0.002 | 2.236 | 2.034 | 4.419 | parity |
| irrelevant-column.csv | 0-9 / 256 | 371 | 2743 | 0.001 | 1.644 | 1.474 | 3.074 | parity |
| irrelevant-column.csv | 9-9 / 0 | 369 | 2812 | 0.002 | 1.672 | 1.714 | 3.223 | parity |
| irrelevant-column.csv | 9-9 / 256 | 371 | 2744 | 0.002 | 2.693 | 2.585 | 4.188 | parity |
| resource-limit-1001 | 9-9 / 0 | 367 | 1353 | 0.002 | 0.789 | 1.066 | 3.048 | kernel-refusal |

**Candidate decision:** the local evidence supports continuing to review A1;
it does not itself authorise A2 or change the physical qualification gates.
The 1,001-member cell returned the actual Rust `RESOURCE_LIMIT` with HTTP 200
and page limit 1, not a transport error. The first A response (identical
selection except request ID) was delivered to the test adoption fence after B
and the newer A and discarded. On restart the previous binding was rejected
before dispatch, and its held reply did not change the new view. Changed
decision, field injection and duplicate request were rejected before dispatch.
The fence also rejects mismatched result generation and provenance.
The test host uses a pre-established binding and test-only view fence, not
production pairing, authentication, a real network, or production Atlas
adoption. Preserve TEC/FM0 priority, RFC 0017 review, QCA0 physical rerun,
and existing promotion requirements. Independent review and exact-head CI
are required before integration.

## After A1

Only A1 is scheduled. Review its evidence and resolve RFC 0017 before integrating a remote client or service. Keep A2 and A3 on synthetic data and loopback until pairing and recovery are verified. A4 requires a corrected QCA0 run and matched physical conditions. S1 and S2 remain conditional under the [delivery plan](../../architecture/MAC_QUEST_ARCHITECTURE.md#section-12).
