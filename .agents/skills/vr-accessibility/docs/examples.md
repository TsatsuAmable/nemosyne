# Spatial UI verification scenarios

These are review scenarios, not reference implementations or evidence of shipped behaviour. The authority is [RFC 0014](../../../../docs/rfcs/0014-stationary-workspace-and-explicit-home.md); inspect current code and treatment configuration before selecting a test.

1. Open a persistent reading panel through its real production entry point. Lean, turn, move the navigation rig, hide and reopen it. Its world pose stays fixed until an explicit placement action.
2. Explicitly enable Follow, then grab the panel and disable Follow. Verify the RFC's stationary placement and world-pose rules under translated, rotated and scaled ancestors.
3. Exercise Close, Move, Bring and wheel selection through supported controller/hand and desktop paths. Check reachability, wheel coexistence, release ownership and absence of click-through.
4. While pressing or grabbing, request placement/recenter, close the panel or simulate tracking loss. Verify clean capture release or deliberate deferral, with no orphaned pressed state.
5. Where dwell exists, change target, leave the target, cancel and return. Use the configured timing and verify progress plus a single dispatched action. Do not assume a telemetry API or collect additional data.
6. Read long content at supported accessibility scales; check clipping, scrolling, contrast and obstruction. Verify visible feedback when optional audio/haptics are unavailable or disabled.
7. Resume saved work, Start at Home and reset tracking space. Preserve investigation-relative layout and annotations; disclose an explicit recovery when a trustworthy transform is unavailable.
8. Record physical/device and investigator observations separately from simulator results. No software-only scenario establishes comfort, accessibility or comprehension qualification.
