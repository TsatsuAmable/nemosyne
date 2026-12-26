# T10 · Preserve panel pose across frame changes

Fix the transform before enabling a Follow control. Current source contains the switching method but no confirmed caller in the normal workspace. The defect can be tested without a headset.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F09 · Deferred | Spatial interaction | UX-HOME / RFC 0014 | Independent | High-risk review |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify**

- `src/vr/ui-system/SpatialPanel.ts`

Extend `tests/spatial-panel.test.ts` with the new round-trip and failure cases. Also run `tests/smoke/workspace-surface-wiring.spec.ts` using the UV0 build below.

**Existing tests to extend or rerun**

- `tests/spatial-panel.test.ts`
- `tests/ui-system/spatial-panel-pointer.test.ts`
- `tests/settings-panel.test.ts`

## Interfaces and invariants

The panel’s current parent, torso anchor and world scene. Read [RFC 0014](../../rfcs/0014-stationary-workspace-and-explicit-home.md) for the approved target policy. Detailed interaction and device qualification remain open. No new user control is required to test this method.

- `SpatialPanel.setReferenceFrame(frame: SpatialPanelReferenceFrame, smooth = true): void`
- For invalid parent transforms retain the previous parent, frame and local values. Do not attempt inverse decomposition after detachment.

`Matrix4.compose` replaces a matrix. Calling it after `invert` discards the inverse. Multiply the inverse parent matrix by the saved world matrix, then test recomposition before detaching. Isolate the non-smooth pose invariant from the later lerp to the neutral slot. Build UV0 in a dedicated test checkout and do not publish that build.

## Work checklist

- [ ] **1 · Write the regression**

  Translate the torso anchor three units on x and give it uniform scale two. Place the panel at local x = 1. Switch body → world → body with smoothing disabled. Its world x changes from 5 to 13 and its scale doubles from 2 to 4.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const before = panel.matrixWorld.clone()
for (let i = 0; i < 100; i++) switchWorldAndBack(panel)
expect(maxMatrixError(panel.matrixWorld, before)).toBeLessThanOrEqual(1e-5)
```

- [ ] **2 · Establish the starting result**

  Run the focused tests against the previous behaviour. Require the new case to fail on the stated invariant and check its control passes. A missing helper or type error does not qualify. If another change already fixed it, verify that the new test detects a deliberate local reversal and limit the patch to any remaining gap.

```bash
npm run test:integration -- tests/spatial-panel.test.ts tests/ui-system/spatial-panel-pointer.test.ts tests/settings-panel.test.ts
VITE_NEMOSYNE_UV0_EVIDENCE=1 npm run build
NEMOSYNE_SMOKE_PREBUILT=1 NEMOSYNE_UV0_EVIDENCE=1 npm run test:smoke -- tests/smoke/workspace-surface-wiring.spec.ts --retries=0
```

- [ ] **3 · Validate the destination**

  Update the existing and proposed parents’ world matrices. Copy the panel’s full world matrix while still attached. Refuse a missing destination, a singular inverse or a transform that would require unrepresentable shear before changing the parent.

- [ ] **4 · Preserve the matrix**

  Compute local = inverse(new parent world) × saved world. Decompose the product into local position, quaternion and scale. Check that recomposition preserves the target pose. Only then reparent and change the frame flag. Keep deliberate animation separate from the switch.

- [ ] **5 · Separate movement from placement**

  Exercise real Three.js groups under rotation, translation, nested anchors and repeated toggles. Test dragging and smooth transitions separately. Review stationary defaults, Close, Move, Follow and Home under RFC 0014 before exposing a new user control.

- [ ] **6 · Challenge the result**

  Use non-uniformly scaled rotated parents to induce shear. Verify an unrepresentable transform leaves parent, frame, position, quaternion and scale unchanged. Also prove the supported uniform-scale round trip.

- [ ] **7 · Rerun the checks and record the result**

  World x remains 5 and scale 2. Use a proposed per-element world-matrix tolerance of 0.00001 across 100 switches of the fixture. Invalid parents leave the prior pose and hierarchy intact. Run wheel and pointer tests. A successful software result closes the method defect only.

> **Recovery if verification fails**
>
> Keep the current workspace controls and body-relative behaviour. Defer any new frame-changing control until transforms are reliable and the [wearer evidence](VERIFICATION.md#release-decisions) is available.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(xr): preserve panel world transform when changing frame"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Switch 123–163](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/ui-system/SpatialPanel.ts#L123-L163) · [Settings 549–560](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/ui/SettingsPanel.ts#L549-L560) · [Workspace 15–39](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/rfcs/0014-stationary-workspace-and-explicit-home.md#L15-L39) · [Wearer test 63–71](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/rfcs/0014-stationary-workspace-and-explicit-home.md#L63-L71) · [Wheel 27–73](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/smoke/workspace-surface-wiring.spec.ts#L27-L73)
