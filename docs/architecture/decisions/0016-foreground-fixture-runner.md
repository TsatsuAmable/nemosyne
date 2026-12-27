# ADR 0016: Foreground fixture runner

**Status:** Accepted for the fixture-only tranche by project owner, 4 December 2026.
**Authority:** [RFC0015](../../rfcs/0015-nemosyne-delivery-loop.md), the owner's instruction to proceed with rollout step 1, and [bounded runner contract](../../work/NEMOSYNE_FIXTURE_RUNNER_PLAN.md).
**Scope:** Extends [ADR0015](0015-local-delivery-control-core.md) with controlled fixture subprocesses; native/provider execution remains excluded.

## Decision

A serial foreground supervisor may launch only the bundled fixture worker with a closed behaviour selector, minimal environment and private temporary working directory. It validates generation-bound results, actual Git candidate/scope and current governing source before each phase/result. Execution, verification and review are separate fixture invocations; success ends at `fixture-ready`, with production evidence still unverified.

Persist run/attempt custody and task/event changes transactionally. Keep stdin open as the bundled child's lifetime channel, record PID before request release, and retain uncertain custody after an interrupted supervisor. Explicit recovery refuses live/unknown supervisor or child identity, including conservative PID-reuse refusal; no blind replacement or killing old recorded PIDs. Resume preserves immutable run bindings and cumulative per-task/phase attempt allowances.

Schema v2 adds fixture run/attempt tables. Existing v1 stores require explicit transactional migration for runner operations; core commands remain available on v1 and unknown schemas refuse. This task migrates only disposable test stores. Fixture safety bounds are executable limits, not provider budget decisions.

## Alternatives and limits

Arbitrary executable adapters, inherited environment/cwd, detached scheduling and optimistic PID recovery add unqualified authority and are excluded. Node/SQLite reuse keeps the state surface small. Same-UID tamper resistance, filesystem locks, distributed fencing, native routing/spend, provider competence, production promotion and live OpenRig retirement remain unqualified and require separate decisions. No factory-autonomy or product capability claim follows from fixture-ready.
