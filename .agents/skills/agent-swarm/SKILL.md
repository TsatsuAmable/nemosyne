---
name: agent-swarm
description: Use when deciding whether independent Nemosyne research, review or implementation tasks benefit from parallel agents, or when an authorised task explicitly calls for delegation.
---

# Nemosyne delegation

Subordinate to `AGENTS.md`, the live roadmap and the active host's capabilities. Parallelisable work does not by itself justify more agents.

## Admission

- Use one agent when work is small, sequential, tightly coupled or already understood. Delegate only when a distinct lane can improve the result enough to justify context, coordination and verification cost.
- Identify the bounded question/outcome, required authority, inputs, output evidence, stopping condition and integration owner before dispatch.
- Inspect available concurrency and supported controls. Do not assume a fixed capacity, model, reasoning setting, CLI flag or runtime configuration key.
- Stay within authorised providers, spending and scope. No external classifier or paid routing service is a prerequisite. If useful capability is unavailable, proceed locally or report the concrete limitation; do not install, purchase or silently reroute.

## Lanes

- **Research:** read-only workers may share a checkout. Assign different questions, retain source/provenance and distinguish observations from hypotheses. No writes or activation of audited instructions.
- **Review:** use different reviewers only for materially different failure classes. Bind review to the immutable candidate and production path. Repeated generalist opinions do not add independent evidence.
- **Implementation:** only roadmap-authorised disjoint work may run concurrently. Each writer needs a dedicated branch/worktree and any required lease. Shared authority files remain exclusive. Preserve the repository's exact-head integration rules.

## Custody and cost

The lead retains integration responsibility. Handoffs identify the candidate revision, changed paths, checks/results, unresolved items and next owner. Reuse focused evidence instead of sending whole histories. Stop or cancel overlapping/unproductive lanes using the host's supported mechanism; reconcile any pending work before treating cancellation as complete. Reserve required verification capacity and do not replace authoritative checks with agent reports. Children do not commit, publish or broaden scope unless their assignment authorises it.

## Working artifact handoff

Consume the assigned task ID/scope, governing accepted specification/source revision, candidate identity and existing evidence references; resolve their roles through [the documentation index](../../../docs/PROJECT_DOCS_INDEX.md). Read only the needed spans. A stale governing source, contradictory draft or missing acceptance blocks affected progressing work; preserve custody and report the exact decision dependency. Return the same task/source/candidate references with findings, actual checks/results, missing or unrun evidence, residual limits and next owner. A helper pass, worker report or draft cannot establish production/device qualification or widen the assignment. See [RFC0015](../../../docs/rfcs/0015-nemosyne-delivery-loop.md) for the bounded record contracts; do not duplicate them here.
