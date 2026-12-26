# RFC 0017 — Mac-assisted analysis for Quest WebXR

**Proposed · 25 December 2026**

[Roadmap](../ROADMAP.md#next-work-and-ownership) · [QCA6-A1 work item](../work/quest-compute/QCA6_MAC_ASSISTED_ANALYSIS.md) · [Full design](../architecture/MAC_QUEST_ARCHITECTURE.md)

## Context

Nemosyne runs analysis, interaction and rendering on the headset. The [QCA0 engineering run](../work/quest-compute/QCA0_BASELINE.md) recorded a heavily loaded scene but did not establish which work limited it. Moving analysis off the headset could improve the time to inspect data or allow a larger dataset. It cannot by itself reduce the cost of drawing the same scene.

## Decision requested

Should Nemosyne offer an optional, read-only mode in which a paired Mac holds one dataset revision, runs the existing Rust/WASM analysis and sends a bounded representation and selected detail to the Quest browser? The Quest would continue to own interaction, tracking and stereo rendering.

The next batch tests this premise on loopback with synthetic data. Merging the proposal schedules that comparison only. A product connection, durable wire format or change to a trust boundary requires an explicit decision under the [RFC process](../RFC_PROCESS.md).

## Options considered

| Option | Benefit | Constraint |
| --- | --- | --- |
| Standalone WebXR | Works offline and provides the comparison case. | The headset carries both workloads. Keep this as the default. |
| Mac-assisted WebXR | Reuses the browser scene and analytical kernel. No network round trip in the head-tracking loop. | Adds dataset binding, transport, privacy and recovery obligations. Test first. |
| Mac stereo rendering through OpenXR | Could relieve a measured rendering bottleneck. | Requires an image and pose timing bridge plus a headset receiver. Test unchanged OXRSys only if a useful bounded scene still misses its frame budget. |

A WebXR video receiver would need a separate gateway. Any OXRSys change needs a demonstrated limitation of the external adapter or gateway. Neither streaming experiment is in the next batch.

## Consequences

- Keep [analytical authority](../architecture/decisions/0001-rust-wasm-analytical-authority.md) in Rust/WASM and [numeric handles](../architecture/decisions/0002-runtime-local-handles-and-durable-identity.md) in their originating runtime. A worker restart invalidates the binding.
- Preserve dataset identity, model and decision provenance, losses and typed refusals. Exclude governed export until a fresh runtime can verify and replay the evidence.
- Keep the last verified view usable during short outages. Reject stale detail. Rebinding or reopening a local file requires an explicit action.
- Before exposing a service, review pairing, field permissions, revocation, retention, message limits and failure recovery. Record any adopted service and its verification obligations in the [readiness registry](../../governance/production-readiness.json) and regenerate its projection in the implementing change.

## Verification plan

Start with [A1](../work/quest-compute/QCA6_MAC_ASSISTED_ANALYSIS.md). Require exact deterministic parity and no unauthorised payloads. Stop on a discrepancy. After a decision to proceed, test the browser path and recovery, then compare matched local, USB and wireless trials against a corrected physical baseline. Follow the [measurement plan](../architecture/MAC_QUEST_ARCHITECTURE.md#section-11). Desktop results cannot establish Quest performance.

## Resulting ADR

None yet. If accepted and implemented, link the decision record here with the permitted scope and evidence.
