# Nemosyne delivery control core

Local engineering custody, not a model runner. Governing design: [RFC0015](../../docs/rfcs/0015-nemosyne-delivery-loop.md); closed schemas and transition matrix: [core plan](../../docs/work/NEMOSYNE_DELIVERY_CORE_PLAN.md). Package scripts own commands. No external packages, provider calls, background processes, publication, global configuration or live OpenRig changes.

## Use

Run from a trusted repository checkout with its exact configured origin URL as identity. State must be explicitly chosen **outside** the repository. The same database is bound to that real repository root and origin; do not share it between worktrees or hosts. One writer remains the operating rule; SQLite serialisation protects accidental competing mutations, not arbitrary source edits or a malicious same-UID process.

```sh
npm run delivery -- init --repository-root "$PWD" --repository-identity "$(git config --get remote.origin.url)" --state-dir /absolute/local/state
npm run delivery -- status --repository-root "$PWD" --repository-identity "$(git config --get remote.origin.url)" --state-dir /absolute/local/state --format human
npm run delivery:test
```

Direct `node tools/delivery-loop/cli.mjs ...` avoids npm's banner when stdout must contain only JSON. Every invocation requires all three location/identity flags. JSON is the default. Errors go to stderr and return nonzero. A blocked assessment is a successful read returning `decision: blocked`, not an execution failure.

All mutation commands take `--input /absolute/command.json` containing a closed `CommandEnvelope`:

```json
{
  "schemaVersion": 1,
  "repositoryIdentity": "EXACT_ORIGIN_URL",
  "idempotencyKey": "unique-owner-command-id",
  "expectedRevision": 1,
  "command": "block",
  "payload": {
    "taskId": "example",
    "reason": "Required evidence unavailable",
    "continuation": "Owner obtains attributable evidence"
  }
}
```

- `record-spec`: revision zero; payload `{ "receiptBytes": "EXACT_JSON_RECEIPT_TEXT" }`. Import an explicit owner attestation, not model-generated acceptance. Bytes are retained and SHA-256 identified, including whitespace. SourceRef binds exact origin, full commit, repository-relative regular-file path and SHA-256 of exact bytes. Immutable Git blob **and current worktree bytes** must match. Git replacement objects are ignored. This does not require the accepted source commit to equal the candidate head.
- `admit`: revision zero; payload is the complete TaskAdmission from the plan. Use the returned receipt digest. Implementation requires an implementation-kind receipt and coding class. Required capabilities, scope, owner, acceptance, stop condition and resource envelope cannot be omitted. Allowed action vocabulary is read/edit/verify/review; these are declarations, not OS enforcement. Resource envelope requires class, positive maximumPhaseAttempts, future UTC deadline, cancellationPolicy and accountingObservation.
- `block`: current revision and taskId/reason/continuation.
- `cancel`: current revision and taskId/reason; terminal. Block/cancel remain available with stale governing sources.
- `readmit`: current revision and taskId/receiptDigest/baseCommit. Only blocked/effectively stale tasks; explicit current successor receipt must retain contract ID/kind. All original scope, owner, class, capabilities and obligations remain. An expired original envelope needs cancellation/new admission, not silent extension.

Identical validated command/key replays the original mutation receipt without another event, even if authority has since drifted; this is a historical result, **not fresh progressing authority**. Always read status/context before use. Reusing a key for different content refuses. A revision conflict changes neither state nor events. Receipts and tasks/events/idempotency results are transactionally persisted. The database schema is versioned; unsupported versions refuse without migration.

Read inputs:

- `status`: no input. Stored state, observed source digests, effective current/stale/unknown authorization, effective state, owner, explicit blocker/continuation and unverified evidence requirements. A terminal cancellation stays terminal even if sources drift.
- `context`: `{ "taskId": "example", "selectedSkillNames": ["nemosyne-runtime-review"] }`. Returns compact source pointers/digests, scope and obligations. Select relevant skills only; modified/uncommitted/missing/external sources block the manifest. No global fallback or skill execution.
- `assess-route`: `{ "taskId": "example", "policySource": SOURCE_REF, "qualificationSource": SOURCE_REF, "request": { "routeId": "owner-selected", "dataDestination": "owner-approved", "allowanceState": "unknown" } }`. Optional escalationFrom/escalationReason must match policy. Policy/qualification are explicit trusted owner records bound to current immutable sources. Class/capabilities derive from admission, never request overrides. Unknown metered accounting/allowance blocks. Eligibility is neither dispatch permission nor a competence/spend certificate.

UsageObservation fixtures keep missing dimensions unknown. `sourceReference` is `{kind, reference}` with kind provider-report, estimation-method or unavailable matching measurementClass. Known `quantities` keys: input/output/cached/reasoning/calls/retries/latencyMs/total; token total and breakdown cannot coexist in one observation. Cost is `{amount, currency}` and requires a nonblank rateReference identifying the conversion source/revision. These are trusted attributed observations, not verified billing feeds. No live collection, reservation or spend enforcement is implemented.

## Verification and limits

`delivery:test` exercises actual disk SQLite, temporary Git repositories, subprocess CLI, duplicate/revision races, event-write rollback, reopen, current-source refusal, explicit readmission and route/usage negative controls. Tests intentionally use owner-attested fixtures; no actual model/provider is selected or qualified. The implementation invokes only Git inspection subprocesses; it has no shell, worker adapter, network client or generic command execution hook.

Source observations are point-in-time checks, not filesystem locks. SQLite protects local transaction atomicity; same-UID edits to the checkout/database remain outside its trust model. No candidate-ready/delivered states or evidence ingestion exist. Required CI/review, scientific receipts, roadmap/findings status and human/device qualification retain their existing authorities.

Maintenance owner: Nemosyne engineering. Keep this tool while repeated manual custody/freshness work justifies qualification and maintenance cost. Reassess if unused; retirement must preserve outstanding records. Future runners/schema changes require separate contracts and tests.

## Foreground fixture runner

[ADR0016](../../docs/architecture/decisions/0016-foreground-fixture-runner.md) and the [runner contract](../../docs/work/NEMOSYNE_FIXTURE_RUNNER_PLAN.md) authorise only bundled test subprocesses. `run-fixture` does not select or invoke a real agent. No arbitrary executable, shell command, environment, cwd or provider input is accepted.

New stores use schema v2. For an existing v1 store, explicitly invoke `migrate` with the same three location flags before fixture commands. Core status/custody operations continue to work on v1. Migration is transactional, preserves core records, and refuses unknown schemas; old binaries reject v2. Back up and review real state before authorising a migration; this implementation task migrates temporary test stores only.

`run-fixture --input command.json` takes a closed CommandEnvelope with current expectedRevision and this payload:

```json
{
  "taskId": "example",
  "runId": "owner-selected-fixture-run",
  "candidateCommit": "FULL_IMMUTABLE_COMMIT_ID",
  "phases": {
    "execution": "success",
    "verification": "success",
    "review": "success"
  }
}
```

The task must be currently admitted with local resources and read/verify/review actions. Candidate HEAD must be clean, descend from the admitted base, and change only admitted exact paths/directories. No globs. Fixture workers never edit the repository. Each phase result binds task/run/attempt/generation, governing receipt, candidate, request and adapter digest. Adapter revision includes the bundled source bytes and actual Node version. All phases are independent subprocess invocations; execution success cannot supply verification/review evidence.

The fixed behaviour enum supports success/fail/malformed/wrong-identity/hang/oversized/delayed-success/ignore-term for negative controls. Safety ceilings live in runner.mjs and are separate from owner/provider resource policy. Children launch with an explicit empty environment and a private neutral temporary cwd. macOS may inject its own `__CF_USER_TEXT_ENCODING`; no parent credentials or target-checkout path are supplied in stdin/environment/cwd. The bundled module path remains visible through argv/module URLs. This is input minimisation, not an OS sandbox or protection against another same-UID process.

Tasks move through running/verifying/reviewing to **fixture-ready** only. Real evidence stays unverified. Failed, malformed, stale, timed-out or cancelled results never launch the next phase. Raw stdout/stderr is bounded and discarded; records retain identity, fixture result, byte count, a digest of the retained prefix and diagnostics. Oversized-output digests are prefix digests, not claims to hash the full rejected stream. `status` exposes run/attempt state and child/supervisor PIDs; no custody token or transcripts are printed.

SIGINT/SIGTERM and core block/cancel terminate the supervisor's own child, escalate termination after bounded grace and await close before releasing custody. A killed supervisor leaves an active record. Use `recover-fixture` with a command envelope and `{taskId, runId}` only after the recorded supervisor/child are absent; alive or unknown identity refuses. A prepared attempt without PID was never released. Recovery never kills an old recorded PID. It records interrupted/blocked state; it does not restart anything.

`resume-fixture` takes `{taskId, runId}` in a fresh command envelope/current expectedRevision. It retains plan, source, candidate and adapter identity, resumes only the interrupted/failed phase and consumes the original per-task/phase attempt allowance across all run IDs. It cannot replace an uncertain process, extend deadlines or change scope. Source/candidate changes require reviewed readmission and a separate run. No automatic retry occurs.

An exact duplicate start/resume key returns a historical receipt and cannot relaunch. Successful execution exits zero only at fixture-ready; a refused phase returns nonzero with stored diagnostics. A duplicate historical receipt is a read and has no new execution effect. Native adapters, background scheduling, economic measurements, hard process isolation and OpenRig retirement remain later tranches.
