# Moneta and Forma verification record

[Design review](../../review-plans/MONETA_FORMA_DESIGN_REVIEW_2026-12-26.md) · [Delivery order](README.md#delivery-order) · [Test setup](../investigation-repair/VERIFICATION.md#test-setup)

The review used [main at 05c5f2fa](https://github.com/TsatsuAmable/nemosyne/commit/05c5f2fa7e8e4ccfcd18d6687e0b259bf6702189). The 329 focused repository tests passed. Eleven new Vitest observations and one Chromium journey collected outputs. Twelve comparisons failed the proposed requirements below. Eleven controls passed. These counts refer to this review alone, separate from the earlier investigation cases.

## Fixtures

**Selection.** Create a table of 100 rows with numeric `x = i` and `tag = (13 * i) % 37` for `i = 0…99`. Use `createDefaultRequirements('distribution-analysis', ['x'])` and append one critical preservation goal per run. Validate requirements and call `LoadDatasetUseCase.execute` with tabular topology. Await `dataInput.semanticEmbodimentPromise` when present. Use the [production Worker host](../../../tests/helpers/governedCaptureWorkerThread.ts) with its own Rust instance. Compare candidate, blocking constraints and the returned information contract. For the built-in cluster task use both measures and no added goal.

**Distribution.** For each `i = 0…7` emit `i + 1` copies of `10 * i + 5`. Replace the first and last values with 0 and 80. Add numeric `tag` equal to the zero-based row index. Use the same committed question and purpose within each pair. Repeat with one added to every tag. Where explicit field selection is available, select `x`. The reviewed request is below.

```json
{
  "schemaVersion": 1,
  "candidateId": "DISTRIBUTION_FIELD",
  "measureField": "x",
  "histogramBinCount": 8,
  "ecdfKnotCount": 8,
  "quantileProbabilities": [0, 0.25, 0.5, 0.75, 1]
}
```

Use `AtlasCore.compileDirectDistributionEmbodiment`, the issued snapshot, `compileFormaAdmission` and `buildFormaSpatialSlice`. Join each emitted trace to the Rust bin by producer ID. Inspect geometry and materials as well as the plan. Compare with `ScalableTopologyEmbodiment.buildDistributionField` on the same source. Run inline and through the separate Worker. Preserve its runtime ownership checks.

## Unmet checks

| ID | Task | Observation at the review base | Required result |
|---|---|---|---|
| A1 | [MF01](MF01-critical-goals.md) | Making chronology or edge connectivity critical still yielded a decisive histogram, zero blockers and a ready source promising shape only. | Require positive support for every critical goal or return a specific refusal. |
| B1 | [MF02](MF02-ordered-geometry.md) | Grid rows were 5, 3, 6, 4 and 2, 8, 7, 1. Only 6–7 and 7–8 shared edges among seven true neighbours. | Recover the eight intervals in domain order with all seven adjacencies and exact counts. |
| C1 | [MF03](MF03-exact-bindings.md) | Eight grounded admission mappings pointed to one unique node. Later spatial traces had eight. | Match the same eight distinct targets throughout. |
| C2 | [MF03](MF03-exact-bindings.md) | One proposed element on `count` changed all eight wireframes and traces, even with seven explicit grounded siblings. | Exactly one target changes. |
| C3 | [MF03](MF03-exact-bindings.md) | A missing source and a hypothesis relabelled counterfactual both passed. | Refuse each mismatch independently. |
| C4 | [MF03](MF03-exact-bindings.md) | A proposal bound to a stable node ID survived a question edit. | Require the exact revision for live use. |
| D1 | [MF04](MF04-alternative-identity.md) | Changing only the desktop profile name created a branch. | Treat identical delivered content as unchanged. |
| D2 | [MF04](MF04-alternative-identity.md) | Restricting desktop shapes to spheres changed eight boxes and was refused as a repeat. | Recognise an eligible shape change for the stated critique. |
| D3 | [MF04](MF04-alternative-identity.md) | Adding a hypothesis retained both direct IDs despite a changed admission and slice. | Keep grounded and mixed decisions distinct. |
| E1 | [MF05](MF05-final-variant.md) | At two desktop channels the surface was reported removed, yet the elevation grid remained. | Reconcile the report with final properties. |
| E2 | [MF05](MF05-final-variant.md) | A 51-bin constrained request failed as a missing runtime capability after copying the snapshot. | Refuse for capacity or use a newly authorised reduction. |
| F1 | [MF06](MF06-critique-targets.md) | Eight labels equalled their opaque IDs. Changing the selected target supplied no interval or count. | Expose the measure, interval, count and status in visible and accessible text. |

## Passing controls

Retain these behaviours as the cases move into the repository suites. A changed renderer may express adjacency differently. Test the disclosed axis and inverse mapping instead of freezing the original grid.

| ID | Required control | Owner |
|---|---|---|
| K01 | An explicit exact-value requirement excludes the lossy histogram. | MF01 |
| K02 | The ordinary adapter returns counts 1 through 8 in lower-bound order. | MF02 |
| K03 | An unrelated tag change leaves placement unchanged. | MF02 |
| K04 | Inline and separate Worker paths agree on order and positions for the same request. | MF02 |
| K05 | Reject an older snapshot and the old full context digest after a question edit. | MF03 |
| K06 | Claim-bearing mode rejects a proposed hypothesis. | MF03 |
| K07 | The current constrained profile creates a visibly different, eligible alternative. | MF04 |
| K08 | Direct preview leaves the ordinary active decision unchanged. | MF01, MF04 |
| K09 | On the selection fixture, constrained accepts 50 bins and desktop accepts 51. | MF05 |
| K10 | The count-only source refuses unsupported recency and interval emphasis. | MF05 |
| K11 | Select two separate targets, record a critique and link an eligible alternative without implicit adoption. | MF06 |

## Exit evidence

For each task, reproduce the failure on its parent revision, then rerun the affected cases and controls at the proposed head. The tests listed in the task files are existing suites to extend. Keep the cases in their owning test groups. Use the [existing verification instructions](../investigation-repair/VERIFICATION.md) for setup, full integration checks and coverage retry handling.

Before claiming the four blockers resolved, replay A1–D3 together through real Worker, compiler, admission, Three.js, feedback, save and restore. Check a fresh activation after recovery. Preserve each original control. Include execution commands, build identities, declared losses, actual outputs and independent review in the implementation PRs.

After MF06, repeat the complete journey with both budgets, two bins, an edited question and a reopened file. Keep desktop, physical Quest and investigator evidence separate. A software profile cannot establish on-device frame time, comfort or human understanding.
