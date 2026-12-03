# RFC 0016: Forkable metaphors in Nemosyne

**Status:** Proposed; owner review required. No implementation or format approval.

**Execution authority:** [Nemosyne Roadmap](../ROADMAP.md).

**Governing direction:** [Definitive vision](../Nemosyne_Definitive_Vision_and_Roadmap.md).

Nemosyne should let people invent, remix and exchange ways of making data graspable. A fork changes what an investigator sees and how they invoke an action. It must not silently change what the data says, what the action computes, or what another investigator can replay.

## What a fork looks like

An investigator points at a rendered distribution and chooses **Inspect → Fork metaphor**. Nemosyne opens an isolated draft linked to the exact parent revision. In a stationary editing workspace, the investigator picks from compatible forms in a palette, places or resizes elements by hand, and adjusts labels, contrast and interaction bindings with an inspector. They can swap the silhouette for a stack of tiles, for instance, if both forms support the required distribution encoding. Selecting a tile still opens the same governed bin evidence; the new form cannot redefine the bins.

Preview uses the same investigation in a read-only mode. A meaning panel shows what each element encodes, which source it references and which actions it can invoke. Compare flips between parent and fork while holding the dataset, evidence and analytical state fixed. The author can undo edits, save an immutable revision, and export it for someone else to import. Import previews the pack; it does not activate it. Sharing distributes the recipe, not the investigator’s data or notes. Start with file exchange; a catalogue can follow if people actually exchange forks.

**VR is a first-class authoring surface, not the only one.** Use hands or controllers to arrange forms, set scale and try spatial interactions where those choices matter. Use the same editor commands on desktop for precise values, text, accessibility review and diffs. Neither surface requires source code. A power user can edit the same declarative file directly. New geometry generators, input recognisers or analytical operations require a reviewed extension when they cannot be composed from existing primitives and actions. A contributor can propose those visually, but a gesture or label cannot create a new analytical capability.

## Architecture and ownership

1. **Evidence and operations.** Rust/WASM remains analytical authority. Atlas and the Investigation Aggregate own durable decisions and branches. Interaction intent resolves through existing authorised commands, not pack-provided code. Preview, navigation and view changes do not commit analytical mutations; mutating commands retain their existing invocation and confirmation rules.

2. **Representation.** The canonical semantic snapshot supplies grounded meaning. Moneta’s bounded RepresentationGraph supplies semantic primitives and mappings, and the SpatialEmbodimentPlan supplies the renderable form. Add a narrow declarative pack-to-plan adapter at the presentation boundary. Keep the graph and evidence bindings fixed for a presentation fork; reuse existing validators. The Genome Handoff is precedent for admitting external candidates, not the authoring or publishing interface.

3. **Navigation and inputs.** Keep orientation, inspect, cancel/back, and a route to the investigation overview reachable outside the authored scene. RFC 0014 owns the Home/Resume semantics; do not claim the complete contract exists yet. A pack may provide local landmarks but cannot intercept the base navigation or rewrite the investigation’s coordinates. Desktop and XR map input to the same named commands. A future input device gets a new adapter, not a different meaning for the command.

4. **Fork record and replay.** A proposed manifest contains schema version, content digest, parent digest, semantic slot and required encodings, supported primitive/command IDs, bounded layout parameters and versioned assets. Record author attribution and licence separately from the evidence, and pin the exact pack revision and dependencies in the existing investigation/replay envelope where appearance matters. Validate before load; reject unknown commands, incompatible encodings, external fetches and over-budget assets. No scripts, arbitrary shaders or network calls in community packs. If an exact view cannot be reproduced, disclose that and allow an explicitly labelled evidence-only replay when supported. Never use a newer fork as though it were the recorded one.

## What can evolve

A **presentation fork** can change geometry, spacing, styling and how the same permitted commands are invoked. A **semantic variant** can propose a different mapping using known operations, but gets a distinct identity and goes through the existing Moneta evidence and qualification process. If it introduces a genuinely new operation, it goes through normal engineering review. A correlation cannot acquire causal authority by acquiring a more persuasive model.

Allow parallel lineages. Over time, surface variants by task and evidence of comprehension, not just installs or popularity. Prefer common meanings for the same actions; do not require every domain or culture to settle on the same objects. Community preference can guide what to study; it cannot promote a candidate past the evidence gate.

## First delivery and exit criteria

Use the governed FM2 distribution and one existing Forma plan. First, prove two deterministic declarative variants can load through the same boundary. Next, ship the minimal visual loop: **Fork → change one form → compare → export → import**; make the spatial edits available in VR against that same contract. Skip a marketplace, third-party code, free-form mesh editing and broad navigation redesign.

- **Invariant test:** base and fork resolve the same semantic IDs and scoped evidence references; the same permitted command emits the same analytical result. Preview and variant swaps leave the analytical state unchanged.
- **Replay test:** another client can import the immutable fork and reopen the same investigation with the selected pack revision and the same evidence; unavailable or incompatible revisions get an explicit refusal or labelled fallback.
- **Abuse and accessibility tests:** invalid bindings, unsupported commands and over-budget assets fail closed; packs cannot conceal the base controls; a non-XR path can inspect and invoke every required action.
- **Human test:** one contributor creates a usable variant without editing code; another imports it, identifies what it encodes, and completes the same investigation unaided. Run separately on desktop and a physical headset before claiming VR authoring is usable.

## Repository anchors

## Alternatives and decision sought

**Code-only extensions** are expressive but exclude the people best placed to invent metaphors. **Unrestricted visual scripting** removes the initial coding hurdle but creates another execution and trust boundary. **Bounded declarative authoring** is the proposed compromise: visual composition of governed forms and operations, with reviewed extensions for genuinely new capabilities.

Accept or revise that boundary before scheduling any implementation. Defer a public format and catalogue until the one-metaphor exchange and replay tests pass. If accepted, record the authority and compatibility decisions in an ADR before implementing a public contract.

## Repository anchors

[RepresentationGraph](../../src/moneta/representation/RepresentationGraph.ts) · [SpatialEmbodimentPlan](../../src/moneta/representation/SpatialEmbodimentPlanV1.ts) · [DirectEmbodimentCompiler](../../src/moneta/representation/DirectEmbodimentCompiler.ts) · [Genome Handoff](../../src/moneta/search/RepresentationGenomeHandoff.ts) · [Forma Knowledge Base](../../src/moneta/forma/FormaKnowledgeBase.ts) · [RFC 0014](0014-stationary-workspace-and-explicit-home.md) · [FM2 browser replay test](../../tests/smoke/fm2-browser-direct-loop.spec.ts).
