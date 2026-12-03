# ADR 0015: Local delivery control core

**Status:** Accepted for the bounded control core by project owner, 1 December 2026.
**Authority:** [RFC0015](../../rfcs/0015-nemosyne-delivery-loop.md) and the owner instruction to implement and raise a PR after detailed review.
**Scope:** Local engineering custody/context/route records only.

## Decision

Use a foreground Node CLI and built-in SQLite with explicit repository and external state-directory identity. Closed owner-attested records bind accepted sources by immutable Git blob and SHA-256; current worktree source checks fail closed. Task state, events and idempotency receipts commit atomically with expected-revision comparison. Status reports effective stale/unknown authority without erasing historical custody. Readmission preserves original scope and obligations.

The store is subordinate to existing vision, AGENTS, specifications/decisions, roadmap and evidence authorities. Engineering evidence records are not Rust-issued scientific receipts. Route assessment derives task class/capabilities from admission, requires source-bound owner policy/qualification, and grants no execution permission.

## Alternatives and consequences

OpenRig replacement is the owner-selected direction; retaining its live sessions during preparation preserves custody. A distributed/background organisation is deferred until local execution is qualified. No new runtime package/service dependency is introduced. Explicit SQLite schema compatibility and real disk/CLI tests are required; same-UID tamper resistance, distributed fencing and arbitrary filesystem-write exclusion are not claimed.

Native launch, model/provider/numeric policy selection, billing enforcement, live OpenRig retirement, publication and delivery promotion are outside this decision. A working control core does not establish factory autonomy or product completion. Amend this decision before extending these authority boundaries.
