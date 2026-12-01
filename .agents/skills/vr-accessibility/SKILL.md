---
name: vr-accessibility
description: Use when building or reviewing WebXR spatial UI in Nemosyne — panel placement, explicit Follow and bring controls, targeting, feedback, legibility, input parity, or accessibility verification.
---

# Nemosyne spatial UI and accessibility

Subordinate to `AGENTS.md`, the governing vision, and current accepted interaction policy. Read [RFC 0014](../../../docs/rfcs/0014-stationary-workspace-and-explicit-home.md) for stationary workspaces and explicit Home/Resume. A target policy is not evidence that the runtime already implements or qualifies it.

## Placement and control

- Persistent reading and precision panels default to `WORLD_LOCKED`. Place once when first opened; later gaze, lean, turn and locomotion do not move or billboard them. Reopening preserves placement.
- `Follow` is explicit, visibly indicated and off by default for new panels. Follow uses the body-frame policy, not rigid head lock. Grabbing freezes following and commits a stationary placement; disabling Follow preserves world pose.
- Keep Close, Move and Bring controls reachable. Bring is an explicit operation, preserves open/closed state and leaves panels stationary afterwards. Preserve dimensions and world pose across frame changes.
- Dataset annotations stay attached to their objects/semantics. The command wheel is summoned on demand and stable during selection. A newly opened panel must not intercept the selection release.
- Reserve head-locked presentation for brief critical comfort/system alerts. Keep Go Home, Bring workspace here and tracking recenter distinct; none mutates analytical state.
- Respect single-owner press/grab capture. Defer placement changes or cancel capture cleanly; handle tracking loss and reference-space resets without fabricated anchor continuity.

## Accessibility and feedback

Inspect the real supported input paths and treatment configuration before changing targeting, dwell, feedback, typography or geometry. Do not infer an implemented API or a validated default from an illustrative example.

- Check supported controller, hand and desktop paths for equivalent semantic actions and reachable recovery controls.
- Where dwell selection is supported, check progress, cancellation, focus changes and single activation through the production dispatcher. Read timing from executable configuration; do not prescribe a universal threshold here.
- Use available visual, audio and haptic feedback with the user's settings and device capabilities. Missing audio/haptics must not erase the visible outcome or explanation.
- Check contrast, clipping, scrolling, target reachability, occlusion and accessibility scaling. Exact distances, sizes and comfort claims need the appropriate physical/human evidence.
- Do not introduce collection or transmission of interaction telemetry through a skill example; follow existing consent and governance boundaries.

## Verification

Use the [verification scenarios](docs/examples.md) and the RFC's falsifiers. Discover applicable commands from `package.json`; exercise real panel opening, registry, input and persistence paths. Distinguish software checks from device and human qualification. Preserve the declared treatment identity and frozen study conditions; this skill does not authorise a treatment rollout or package-format change.

## Working artifact handoff

Consume the assigned task ID/scope, governing accepted specification/source revision, candidate identity and existing evidence references; resolve their roles through [the documentation index](../../../docs/PROJECT_DOCS_INDEX.md). Read only the needed spans. A stale governing source, contradictory draft or missing acceptance blocks affected progressing work; preserve custody and report the exact decision dependency. Return the same task/source/candidate references with findings, actual checks/results, missing or unrun evidence, residual limits and next owner. A helper pass, worker report or draft cannot establish production/device qualification or widen the assignment. See [RFC0015](../../../docs/rfcs/0015-nemosyne-delivery-loop.md) for the bounded record contracts; do not duplicate them here.
