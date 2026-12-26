# Moneta and Moneta Forma design review

26 December 2026 · [Reviewed main at `05c5f2fa`](https://github.com/TsatsuAmable/nemosyne/commit/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189) · [Repair plan](../work/moneta-forma/README.md) · [Verification cases](../work/moneta-forma/VERIFICATION.md) · [Live roadmap](../ROADMAP.md)

This is the evidence for six open design findings at the reviewed revision. The roadmap owns sequencing and current status. The recommendations below leave the accepted architecture in place.

## Contents

1. [Decision](#01-executive-assessment)
2. [Critical goals can disappear](#02-critical-goals-can-disappear)
3. [The distribution loses its axis](#03-the-distribution-loses-its-axis)
4. [One hypothesis spreads to every bin](#04-one-hypothesis-spreads-to-every-bin)
5. [History can misidentify a change](#05-history-can-misidentify-a-change)
6. [Device limits need an output check](#06-device-limits-need-an-output-check)
7. [A critique needs a recognisable target](#07-a-critique-needs-a-recognisable-target)
8. [Make meaning testable at each handoff](#08-make-meaning-testable-at-each-handoff)
9. [What was verified](#09-what-was-verified)

## 01. Executive assessment

**Decision**

Keep the compiler architecture. Require each view to preserve the facts the research question depends on. Today a correct calculation can produce the wrong view, and the feedback ledger can accept a change that nobody could see.

| Disposition | Reproduced result | Consequence |
|---|---|---|
| [BLOCKER A](../work/moneta-forma/MF01-critical-goals.md) | Moneta gave a decisive histogram choice when chronological order was mandatory. | A feasible candidate can omit an essential relation. |
| [BLOCKER B](../work/moneta-forma/MF02-ordered-geometry.md) | A rising distribution became two grid rows, 5, 3, 6, 4 and 2, 8, 7, 1. | Spatial neighbours can suggest a structure absent from the data. |
| [BLOCKER C](../work/moneta-forma/MF03-exact-bindings.md) | One hypothesis marked eight of eight bins as conjectural in exploratory mode. | The user cannot tell which observation the hypothesis concerns. |
| [BLOCKER D](../work/moneta-forma/MF04-alternative-identity.md) | A rename counted as an alternative. A change from boxes to spheres was rejected. | The history can misstate what changed. |
| [DEFER E](../work/moneta-forma/MF05-final-variant.md) | An admitted surface was listed among removed channels. | Device adaptation needs an output check. |
| [DEFER F](../work/moneta-forma/MF06-critique-targets.md) | The desktop critique selector offered eight internal identifiers. | Researchers must guess which bin they are critiquing. |

### What to keep

Rust supplied the right counts. The ordinary histogram adapter retained their order. Claim-bearing mode rejected conjecture. A preview left the active analytical decision alone. Keep these controls while strengthening the handoff from Moneta to Forma.

> **Recommended next decision**
>
> Keep T01–T04 first. Require A–D before relying on the affected views or feedback for research. Use the distribution in section 3 as a common test case. The review measured existing behaviour and made no runtime changes.

**Scope** · Main at `05c5f2fa`. The review covered selection, direct compilation, Three.js output and desktop critique. Blockers apply to the corresponding scientific capability. Physical Quest performance and human comprehension remain open.

**Sources**

[Architecture 26–35](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/architecture/decisions/0013-minimum-nemosyne-architecture.md#L26-L35) · [Vision 113–119](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/SEMANTIC_EMBODIMENT_VISION_CLARIFICATION.md#L113-L119) · [Roadmap 33–58](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/ROADMAP.md#L33-L58) · [Repair sequence 7–36](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/work/investigation-repair/README.md#L7-L36) · [Main at 05c5f2fa](https://github.com/TsatsuAmable/nemosyne/commit/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189)

## 02. Critical goals can disappear

**BLOCKER A   /   High severity   /   High confidence**

Moneta treats an undeclared loss as partial success. A researcher who makes chronology essential can still receive a histogram that contains no time order.

### Reproduced through the application loader

I ran the same 100-row table through the load use case with the production analytical Worker and Rust/WASM. The measure was always `x` in the first four cases. I varied the additional critical requirement while keeping the distribution task fixed.

| Critical requirement | Moneta decision | Observed result |
|---|---|---|
| None added | Decisive histogram | Rust returned a ready distribution. |
| Chronological order | Decisive histogram | Zero blocking constraints. Rust promises distribution shape only. |
| Edge connectivity | Decisive histogram | Same result. The source has no edges. |
| Exact metric values | Ambiguous matrix | The histogram was excluded as expected. It explicitly declares this loss. |
| Cluster separation¹ | Underdetermined density | Two measures gave a ready density field. Only bivariate bin mass was guaranteed. |

¹ This case uses the built-in cluster comparison task and two fields, with no custom critical goal. The app warns about the close ranking. It does not identify cluster separation as unsupported.

### Where the rule breaks

The hard filter rejects a critical goal only if it appears in the candidate’s loss list. The fitness model then awards half credit for silence. In seven separate goal checks, five winners omitted the critical property from both lists. The seven cases were chosen to test the rule. They do not estimate failure frequency.

### Smallest repair and regression test

Require positive support for every critical property before scoring. Check the source, the candidate and the intended mapping. Return the missing property and a remedy when none qualify. Reserve partial credit for preferences. An explicit partial preview can remain available with its limitations visible.

> **Pass when**
>
> The two unsupported distribution requests stop before selection or identify a qualified alternative. Exact-value exclusion and ordinary distribution selection must keep working. A close score cannot waive a scientific constraint.

**Sources**

[Hard filter 815–860](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/MonetaHypothesisEngine.ts#L815-L860) · [Half credit 347–365](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/FitnessModel.ts#L347-L365) · [Distribution 146–160](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/RepresentationCandidate.ts#L146-L160) · [Critical defaults 513–539](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/RepresentationRequirements.ts#L513-L539) · [Loader 162–210](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/app/dataset/LoadDatasetUseCase.ts#L162-L210) · [Outcome 156–179](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/ActionableNil.ts#L156-L179) · [World 1246–1267](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/vr/World.ts#L1246-L1267)

## 03. The distribution loses its axis

**BLOCKER B   /   High severity   /   High confidence**

The eight counts are right. The relationship between adjacent intervals disappears when Forma turns the source into a surface. Two of seven neighbouring interval pairs still share a grid edge.

| Source or grid row | Counts in spatial order |
|---|---|
| Rust intervals, lower bounds 0 to 70 in steps of 10 | 1, 2, 3, 4, 5, 6, 7, 8 |
| Direct desktop, Z = −1.2 | 5, 3, 6, 4 |
| Direct desktop, Z = −0.4 | 2, 8, 7, 1 |

Only bins 6 and 7, and bins 7 and 8, remain edge neighbours.

*Diagnostic projection of the measured positions. Each number is the count in one equal-width bin. The last two rows show the desktop X–Z grid in increasing X order, with height omitted.*

### One source, two results

Rust assigned 36 observations to eight intervals from 0 to 80. Given the same source, the dedicated distribution adapter placed the eight bins from left to right and retained bounds and counts. It also emitted eight cumulative distribution points and five quantiles. Direct Forma retained only eight count elements.

The normalizer writes interval endpoints into a label and sorts nodes by internal ID. The compiler uses the array index to choose grid cells or radial positions. Height still tracks count. The placement rule encodes neither interval order nor distance. Both device profiles used the same order. It survived an unrelated column change and a separate Worker run.

This is the direct compiler and mesh builder. The ordinary histogram path passed. The desktop critique control compiles a preview and does not automatically replace the active world.

### Smallest repair and regression test

Keep deterministic ID sorting for storage. Carry interval bounds, endpoint inclusion, measure, ordinal and count as typed fields. Derive positions from that domain and reuse the ordinary adapter’s ordered mapping. List omitted summaries and refuse any required omission.

> **Pass when**
>
> From the final geometry and its disclosed axis, recover all eight intervals, counts and seven neighbour pairs. Repeat for reversed input rows, unrelated columns, empty bins and both device profiles. Preserve exact reverse lookup.

**Sources**

[Projection 354–392](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/SemanticSnapshotV1.ts#L354-L392) · [Layout 209–259](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaSpatialCompiler.ts#L209-L259) · [Mesh builder 15–58](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/embodiment/FormaSpatialEmbodiment.ts#L15-L58) · [Ordered path 386–464](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/embodiment/ScalableTopologyEmbodiment.ts#L386-L464) · [Dispatch 75–99](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/VRTopologyTranslator.ts#L75-L99) · [Fidelity 113–119](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/SEMANTIC_EMBODIMENT_VISION_CLARIFICATION.md#L113-L119)

## 04. One hypothesis spreads to every bin

**BLOCKER C   /   High severity   /   High confidence**

I supplied a hypothesis about one histogram bin in exploratory mode. All eight meshes became wireframes and all eight explanations called them conjectural. Explicitly supplying the seven grounded bindings produced the same result.

### The property name is doing the job of an address

Each histogram bin has a distinct producer ID. Every bin shares the property `count`. Admission selects the first matching property. The spatial compiler gives priority to any conjectural binding matching the node, element **or** property. A shared name therefore matches the other seven bins.

| Controlled input | Observed at the compiler boundary |
|---|---|
| Eight grounded bins | Admission returned eight mappings to one distinct node. The later spatial traces retained all eight node IDs. |
| One conjectural target | Eight conjectural traces and eight wireframes. A separate Worker run reproduced the spread. |
| Proposal says hypothesis | A binding saying counterfactual was accepted. Its status appeared on all eight traces. |
| Wrong source, right snapshot | An absent source ID was accepted. An older snapshot ID was correctly refused. |
| Revised research question | A proposal tied only to the stable node ID still passed. A proposal tied to the original full context was refused. |

**Boundary that held** · The claim-bearing compiler rejected the conjectural proposal. The exploratory test used the public compile API with an explicit proposal. It did not show an ordinary desktop user promoting a hypothesis to evidence.

### Smallest repair and regression test

Resolve each binding once against the exact snapshot, source, producer node and property. Require a matching proposal element, status and committed context revision. Pass that resolved map to admission, mesh construction and explanation. Reject missing or ambiguous references instead of guessing.

> **Pass when**
>
> One exploratory target changes exactly one mesh and one explanation. Seven siblings stay grounded. Mismatched status, absent source and stale context fail. Claim-bearing mode still refuses conjecture. Permit historical reads without granting current authority.

**Sources**

[Grounded key 26–37](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaAdmission.ts#L26-L37) · [Proposal checks 208–249](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaAdmission.ts#L208-L249) · [Reverse lookup 258–316](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaAdmission.ts#L258-L316) · [Spatial match 297–351](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaSpatialCompiler.ts#L297-L351) · [Wireframe 20–36](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/embodiment/FormaSpatialEmbodiment.ts#L20-L36) · [Status rules 164–171](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/rfcs/0011-dual-epistemic-embodiment-and-preservation.md#L164-L171)

## 05. History can misidentify a change

**BLOCKER D   /   High severity   /   High confidence**

The feedback loop decides whether two views differ by comparing their outer plan IDs. That test accepts identical output under a new label and rejects changed output under the old label.

| Change one input | Measured output | Feedback or identity result |
|---|---|---|
| Rename the desktop profile | Same plan elements, traces, slice and mesh properties. | Accepted as a new alternative. The outer plan ID changed. |
| Allow only spheres | Eight boxes became spheres. The slice ID changed. | Rejected as a repeat. The outer plan ID stayed equal. |
| Use the constrained profile | Changed from a surface to radial scatter. | Accepted. This is the current desktop control’s adjustment. |
| Add one hypothesis | The admission plan and slice changed, as did the wireframes. | The outer plan and decision IDs stayed equal. Tested at compile time. |

### Three meanings need three comparisons

The outer direct ID summarizes the dataset, snapshot, stable context node, element count, layout family and profile name. It omits the actual elements, status and committed question revision. The broker already records the final slice content. Its full variant ID also includes the profile, so simply swapping IDs would retain the rename problem.

A separate experiment kept `x` fixed across four committed tasks. The resulting context identities differed, but the direct plan and decision IDs were identical. Ordinary Moneta also reused a candidate-and-dataset ID across different requirements. The evidence remains distinguishable in other fields. No saved-history overwrite was demonstrated.

### Smallest repair and regression test

Identify the decision by context, evidence, policy and obligations. Identify the delivered view by final mappings, disclosures and geometry. Record a separate event for each critique or attempt. Test meaningful novelty against the delivered view and the critique target. Store the reason for any refusal.

> **Pass when**
>
> A label-only change is a no-op. A valid shape change can branch. Replaying one decision reproduces that result. Changing the question creates a distinct decision even when the view stays visually identical. Preserve existing archive readers.

**Sources**

[Outer plan 368–391](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/DirectEmbodimentCompiler.ts#L368-L391) · [Comparison 163–205](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/DirectFeedbackLoop.ts#L163-L205) · [Final slice 299–343](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaResolutionBroker.ts#L299-L343) · [Ordinary ID 549–596](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/MonetaHypothesisEngine.ts#L549-L596) · [Replay 21–29](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/rfcs/0010-moneta-semantic-snapshot-and-forma-admission.md#L21-L29)

## 06. Device limits need an output check

**DEFER E   /   Medium severity   /   High confidence**

The broker checks a list of permitted channels before compiling. A valid list can disagree with what Forma ultimately builds. These results concern software profiles and synthetic limits.

| Probe | Observed result | Design implication |
|---|---|---|
| Two desktop channels | The broker listed the spatial surface as removed. The result was still the same voxel elevation grid. | Verify omissions against the emitted elements. |
| Request scatter on desktop | The compiler returned a surface exactly as it did without the request. | Honour the request, explain substitution or refuse. |
| Point vs distribution | Channel and rationale changed. Geometry, colour, opacity and wireframe state were identical. | Do not advertise a perceptual difference without an encoding. |
| 50 vs 51 bins | The constrained profile accepted 50. At 51 it reported a missing Atlas capability. Desktop accepted 51. | Return a capacity reason and preserve the original authority. |

### Why the extra bin matters

The compiler creates a smaller snapshot when the budget is exceeded. Admission correctly requires the original runtime-issued object. Keep that protection. If reduction is allowed, obtain a governed projection with explicit coverage and losses, or ask Rust for a coarser distribution with a new receipt. Otherwise refuse early. The ordinary eight-bin control is below this limit.

### Separate plan size from rendering cost

The plan estimate for eight constrained spheres was 2,176 bytes. The broker refused 2,175 bytes and accepted 2,176. Three.js geometry arrays alone held 97,024 bytes, counted once per distinct buffer. This measures CPU-side arrays, excluding GPU, materials and frame cost. The default 32 MiB budget was not exceeded.

> **Pass when**
>
> For each profile, check the final shape, channel, scale, disclosure and evidence coverage. Declare which memory pool each cap governs. Repeat at 49, 50 and 51 bins. Hold physical runtime claims for an instrumented Quest run.

**Sources**

[Adaptation 159–234](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaResolutionBroker.ts#L159-L234) · [Budget estimate 235–275](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaResolutionBroker.ts#L235-L275) · [Snapshot copy 282–329](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/DirectEmbodimentCompiler.ts#L282-L329) · [Runtime guard 119–131](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaAdmission.ts#L119-L131) · [Foregrounding 281–296](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/forma/FormaSpatialCompiler.ts#L281-L296) · [Resolution rules 449–461](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/architecture/FULL_MONETA_SEMANTIC_EMBODIMENT_ARCHITECTURE_PLAN.md#L449-L461)

## 07. A critique needs a recognisable target

**DEFER F   /   Medium severity   /   High confidence**

Chromium recorded a critique and linked a constrained alternative. At the decision point, the researcher had eight internal IDs to choose from and no interval or count next to the selected ID.

| Chromium check | Result |
|---|---|
| Target options | Eight labels identical to internal element IDs |
| Switch target | Neither count nor interval appears. No linked description. |
| Submit a critique | Accepted and recorded |
| Explore a constrained alternative | Linked with the original active decision retained |

*Desktop Review & Recovery, captured from the production build before submitting the second target. The opening of the internal identifier fits in the selector. The [full-size control capture](moneta-forma-rail-2026-12-26.png) shows the selected item.*

### A bounded feature with a real limit

The current desktop surface is explicitly scoped to lineage. The action always requests the constrained device profile. That is useful for comparing budgets. It cannot show that a different view resolves a complaint about a boundary, range or occlusion. A branch records the action. Its effect on the problem is still unknown.

### Smallest repair and regression test

Extend T05’s confirmed measure with the selected interval, count, evidence status and a linked highlight. Use the same typed target for keyboard, pointer and XR input. Associate the critique with a stated change and show what the alternative preserves, omits or leaves unresolved. Keep adoption explicit.

> **Pass when**
>
> A researcher can identify the upper interval, critique its boundary and recover the same target after reopening. Test a second bin and require the visible and accessible descriptions to change. Measure task success before claiming that the control improves understanding.

**Sources**

[Control 77–139](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/app/investigation/DesktopDirectLoopControls.ts#L77-L139) · [Critique and branch 217–271](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/app/investigation/DesktopDirectLoopControls.ts#L217-L271) · [Compile action 54–84](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/app/investigation/installInvestigationJourney.ts#L54-L84) · [Scope 27–45](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/work/FM1_FM2_EXIT_QUALIFICATION.md#L27-L45) · [T05 37–47](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/work/investigation-repair/T05-measure-selection.md#L37-L47)

## 08. Make meaning testable at each handoff

**Proposed responsibilities** · See the [delivery order](../work/moneta-forma/README.md#delivery-order).

Keep Moneta and Forma as two responsibilities within one compiler. Moneta specifies what a view must communicate. Forma must show where each requirement appears and how the researcher can recover it.

### What the six repairs cannot establish

Even a perfect overall histogram can give the same answer for two populations with opposite histories. The design question is whether a researcher can discover the difference by manipulating one coherent representation while keeping the whole in view. A correct lookup only helps once the researcher knows where to look.

The [proposed FM3 investigation](../work/moneta-forma/README.md#what-changed-inside-a-stable-whole) makes that distinction concrete. It applies the [semantic embodiment vision](../SEMANTIC_EMBODIMENT_VISION_CLARIFICATION.md) to the repair plan. This is an architectural judgement. The six observations in this review provide no evidence yet of how people would perform.

### Why the two paths need the same requirements

With individual inspection selected, Moneta marked observation identity and exact values critical. An explicit direct histogram still compiled with both losses recorded in its source. Its default obligations specified one node, position and scatter. The active decision stayed unchanged. That is a legitimate secondary view if the user can see which part of the question it cannot answer.

| Proposed owner | Minimum handoff | Evidence before moving on |
|---|---|---|
| 1 · Moneta | Resolve the committed task, variables, purpose, required facts and acceptable losses. Apply this to selection and to the scope of a direct preview. | For each critical fact, show a supporting source and encoding or a precise refusal. Label partial answers. |
| 2 · Rust and Forma | Retain typed interval order and exact node identity through normalization. Resolve each binding and its evidence once. | A shuffled identifier order cannot change the distribution. One proposal affects one target. |
| 3 · Forma and Atlas | Check the final view against those requirements. Distinguish its content from decision and event identity. | A renamed budget cannot create a new visual alternative. Replay resolves old targets correctly. |
| 4 · Desktop and XR | Expose the same target, limitation and before/after comparison across input methods. | Locate, explain, critique and revisit one bin. Check time, errors and confidence. |

### Fit with the merged repair plan

Keep T01–T04 first for question selection, stale replies and restoration. Reuse their context identity and T05’s measure selection. Add the known-answer tests before changes to ranking policy in T13–T14. Pair T06 paging with the exact target. Keep higher-level search, Mac offload and device work independent.

> **Decision to settle before implementation**
>
> Define which obligations a secondary preview may omit and how that limitation survives sharing. Version any incompatible change to saved mappings or identity. Keep old artifacts readable and separate historical display from current eligibility.

**Sources**

[Compiler 26–35](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/architecture/decisions/0013-minimum-nemosyne-architecture.md#L26-L35) · [Task requirements 516–544](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/RepresentationRequirements.ts#L516-L544) · [Direct defaults 281–317](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/moneta/representation/DirectEmbodimentCompiler.ts#L281-L317) · [Committed context 1864–1884](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/src/atlas/AtlasCore.ts#L1864-L1884) · [Admission 21–29](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/rfcs/0010-moneta-semantic-snapshot-and-forma-admission.md#L21-L29) · [Repair plan 17–38](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/work/investigation-repair/README.md#L17-L38) · [Roadmap 33–58](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/ROADMAP.md#L33-L58)

## 09. What was verified

**Evidence and limits   /   26 December 2026**

The review used a disposable copy of the fetched main branch, synthetic inputs, the production WASM package and a local Chromium build. No private research data was needed.

| Check | Result and scope |
|---|---|
| Repository tests | 329 tests passed in 37 selected files. Fast lane 36, WASM lane 58 and integration lane 235. These are focused checks. |
| Independent probes | 11 Vitest cases recorded outputs and checked controls. The separate Worker used the production analytical module in a Node worker thread. The verification record assesses the recorded results. |
| Desktop journey | Vite build completed. One Playwright journey in Chromium 158 loaded the sample, committed a question, compiled, selected two targets, recorded a critique and linked an alternative. |
| Source revision | Main at `05c5f2fa` after PR #1098. Reused CI run 51820443674 from `193f6f3f`. The application and WASM sources match the reviewed revision. No fresh Rust build. |

### How to check the observations

The [verification record](../work/moneta-forma/VERIFICATION.md) preserves the inputs, twelve unmet checks, eleven passing controls and the additional observations. Each repair has its own regression cases and exit conditions. The passing collection tests establish that the probes ran. Evaluate their outputs separately.

### Still open

Shape, binding and feedback comparisons are executable. Human interpretation remains unmeasured. Compare the ordered 2D baseline with the same task in desktop 3D and on Quest. Counterbalance order. Score interval selection, distinguishing conjecture, finding an error, revisit accuracy and task time. Keep the physical device and human gates open until those outcomes exist.

No full CI run, headset test, participant study, exhaustive replay audit, model evaluation or performance qualification was attempted.

**Sources**

[Review protocol 5–11](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/.github/copilot-instructions.md#L5-L11) · [Dataset-first gates 666–680](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/architecture/MONETA_DATASET_FIRST_SEMANTIC_EMBODIMENT.md#L666-L680) · [Qualification 49–58](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/ROADMAP.md#L49-L58) · [Desktop scope 3–16](https://github.com/TsatsuAmable/nemosyne/blob/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189/docs/work/FM1_FM2_EXIT_QUALIFICATION.md#L3-L16) · [WASM build 51820443674](https://github.com/TsatsuAmable/nemosyne/actions/runs/51820443674) · [Compared revisions](https://github.com/TsatsuAmable/nemosyne/compare/193f6f3f2ed6740da34d48e6bfbf74f344e858f3...05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189)
