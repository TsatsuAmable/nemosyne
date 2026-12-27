---
title: Fixture runner preserves process custody and checks both rename endpoints
author: Tsatsuamable
date: 2026-12-04
branch: codex/delivery-fixture-runner
touches:
  - ".github/workflows/ci.yml"
  - docs/DOCS_MANIFEST.json
  - docs/PROJECT_DOCS_INDEX.md
  - docs/ROADMAP.md
  - docs/architecture/decisions/README.md
  - docs/rfcs/0015-nemosyne-delivery-loop.md
  - docs/work/NEMOSYNE_DELIVERY_CORE_PLAN.md
  - scripts/generate-wiki.mjs
  - tools/delivery-loop/README.md
  - tools/delivery-loop/cli.mjs
---

## Decided
The owner approved rollout step 1 on 4 December 2026: a foreground runner for bundled fixture processes only. It ends at fixture-ready with real evidence unverified. Core v1 stores require explicit transactional migration for fixture operations; native providers, owner budgets, live rigs and production promotion remain excluded. Run/attempt identities pin candidate, receipt, adapter bytes and Node identity. Recovery refuses living or unknown supervisor/child PIDs; never blind-replace or kill a PID from old records. Retry counts are cumulative per task/phase across run IDs.
## Tried and ruled out
Independent adversarial review reproduced a forbidden source file renamed into an allowed directory passing Git name-only scope checks. The actual CLI regression failed before adding --no-renames, which enumerates both endpoints as delete/add. A fixed empty child environment and neutral temporary cwd reduce ambient input; macOS injects __CF_USER_TEXT_ENCODING itself, so do not confuse that platform key with inherited credentials. Module paths remain visible; this is not filesystem isolation.
## Watch out
Use actual CLI/child/disk-SQLite tests for crash, cancel, migration and rollback claims. A closed child result is still fixture evidence, never delivery or scientific qualification. Keep phase output bounded and record a retained-prefix digest on rejection. Active manifest authorities also need explicit wiki mappings. Existing CI static job now runs delivery/harness checks. No live database was migrated by implementation tests.
