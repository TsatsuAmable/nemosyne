---
title: Delivery-loop spec review binds acceptance freshness and model routing
author: Tsatsuamable
date: 2026-12-01
branch: codex/single-agent-contract
touches:
  - ".agents/memory/MEMORY.md"
  - ".agents/memory/execution-rules.md"
  - ".agents/memory/machine-setup.md"
  - ".agents/memory/wasm-build.md"
  - ".agents/memory/windows-host.md"
  - ".agents/skills/agent-swarm/SKILL.md"
  - ".agents/skills/github-hygiene/SKILL.md"
  - ".agents/skills/vr-accessibility/SKILL.md"
  - ".agents/skills/vr-accessibility/docs/examples.md"
  - AGENTS.md
---

## Decided
RFC0015 and the delivery-core plan are proposed versioned contracts, not implemented capability or accepted architecture. The HTML chat design is marked superseded. Specification development can operate under an accepted outcome contract; implementation requires an accepted behaviour contract. Model routing derives cognitive class and required capabilities from admitted work, never from an assessment override.
## Tried and ruled out
Adversarial review found that a nonempty acceptance-reference string, undefined state transitions, admission-only freshness checks and caller-selected task class could all produce false authority. The proposal now specifies local owner-attested receipt imports, closed v1 events, expected-revision/idempotency rules, fresh read/transition observations, explicit re-admission, and class/capability-bound route eligibility. Fixture route assessment is separate from actual model qualification or spending enforcement.
## Watch out
Detailed contracts still require owner review before implementation. The first tranche has no native model launcher or live OpenRig effects. trail check currently reports lexical overlaps against historical FM2 notes and scoped host lessons; those overlaps do not reverse the explicit no-mirror, historical-scope or real-evidence rules. Preserve that non-green disposition in any later commit/PR instead of rewriting historical learnings.
