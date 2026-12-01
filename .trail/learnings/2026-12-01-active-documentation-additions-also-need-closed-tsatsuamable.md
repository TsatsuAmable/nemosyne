---
title: Active documentation additions also need closed wiki authority mappings
author: Tsatsuamable
date: 2026-12-01
branch: codex/single-agent-contract
touches:
  - scripts/generate-wiki.mjs
---

## Decided
PR1087 adds explicit wiki page mappings for RFC0015, the delivery-core plan and ADR0015. Every nonhistorical manifest authority must have a unique page mapping in scripts/generate-wiki.mjs; docs:check alone does not enforce that cross-file contract.
## Tried and ruled out
The generated-wiki CI check failed on bounded-delivery-control-core-rfc. Reproduced with the real generate-wiki --check command before adding the three mappings; the same command then validated all pages. Do not weaken the generator's missing-authority refusal or demote accepted documents to hide this omission.
## Watch out
Run node scripts/generate-wiki.mjs --check with an explicit temporary output directory whenever adding an active manifest authority. This validates a projection only, not product qualification or wiki publication. Keep exact-head PR evidence current after the fix.
