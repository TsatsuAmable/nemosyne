# T04 · Bind portable recovery to verified evidence

A verified replay and a resumable workspace are distinct outcomes. Display both accurately. Keep every historical format readable according to its own rules.

| Review reference | Proposed owner | Roadmap context | Prerequisites | Scope |
|---|---|---|---|---|
| F03 · Blocker | Persistence and replay | TEC1 / PT5D | [T03](T03-checkpoint-restore.md) | Decision before affected change |

See the [shared design](README.md#shared-design) and [test setup](VERIFICATION.md#test-setup) before starting. All paths are relative to the repository root.

## File scope

**Modify only if the change is approved**

- `src/session/NemosyneSession.ts`
- `src/session/NemosynePackage.ts`
- `src/session/InvestigationReplayRunner.ts`
- `src/investigation/InvestigationDigest.ts`
- `src/app/investigation/InvestigationContinuityController.ts`
- `src/app/investigation/replayAttestationText.ts`
- `src/app/investigation/DesktopInvestigationContinuity.ts`
- `tests/config/test-groups.ts`

**Create if needed for the accepted design**

- `src/session/PortableResume.ts`

**New regression or diagnostic tests**

- `tests/portable-resume-wasm.test.ts` · `test:wasm`
- `tests/smoke/portable-resume.spec.ts` · `test:smoke`

**Existing tests to extend or rerun**

- `tests/pt5d-investigation-continuity.test.ts`
- `tests/investigation-digest-semantic-contract.test.ts`
- `tests/investigation-replay-clean-room.test.ts`
- `tests/tec1-v3-package.test.ts`
- `tests/fm2-replay-governed-direct-distribution-wasm.test.ts`
- `tests/smoke/analyst-journey.spec.ts`
- `tests/smoke/fm2-browser-direct-loop.spec.ts`

## Interfaces and invariants

The T03 projection and the existing clean-room replay result. Read the approved file-version decision before integrating a reader or writer.

- `verifyPortableResume(input: unknown, verified: VerifiedResumeBasis): InvestigationResumeV1`
- VerifiedResumeBasis contains replay-validated identities and episodes, never values sourced solely from the embedded workspace
- PortableOpenResult retains separate verification, reopened and resumable fields

Follow the [RFC process](../../RFC_PROCESS.md). Draft a numbered RFC using the next available slot under `docs/rfcs/`. Compare requiring explicit reselection for all old records with preserving unambiguous, independently verifiable selections. Recommend the latter. Keep v1–v4 rules stable. Define the new format, required resume data, versioned canonical projection, digest, originating investigation reference, reader behaviour and rollback. Retain the existing integrity primitives and historical verification. A matching digest alone cannot justify the wrong episode. Land reader support and fixtures before enabling writes.

## Work checklist

- [ ] **1 · Record the decision**

  The repository requires an RFC for a material portable format change. Propose a versioned continuation record with a declared integrity check tied to the original investigation digest. Resolve the compatibility rule before enabling new writes.

**Proposed fixture assertions**

Use the real production path for the initial failure. Adapt the test helpers and proposed interfaces below as they become available.

```ts
const before = await activeState()
await expect(openFile(fileWithForeignSelection)).rejects.toThrow()
expect(await activeState()).toEqual(before)
expect((await openFile(legacyWithoutSelection)).resumable).toBe(false)
```

- [ ] **2 · Establish the starting result**

  Confirm the accepted option, permitted migration and fallback. If the decision is pending, run only existing compatibility and diagnostic cases. Execute the planned change checks below once accepted.

```bash
npm run test:integration -- tests/pt5d-investigation-continuity.test.ts tests/investigation-digest-semantic-contract.test.ts tests/investigation-replay-clean-room.test.ts
npm run test:fast -- tests/tec1-v3-package.test.ts
npm run test:wasm -- tests/fm2-replay-governed-direct-distribution-wasm.test.ts tests/portable-resume-wasm.test.ts
npm run test:smoke -- tests/smoke/analyst-journey.spec.ts tests/smoke/fm2-browser-direct-loop.spec.ts tests/smoke/portable-resume.spec.ts
```

- [ ] **3 · Verify the reader**

  Land a reader first. Verify the existing investigation and every required evidence, direct distribution and Forma record. Verify the resume record against the replayed session, logical dataset version, selected episode, lineage, intent and originating investigation digest before applying it.

- [ ] **4 · Enforce the version**

  For the new contract, require the declared resume digest and canonical record together. Bind its presence to the approved version. Keep historical v1–v4 verification intact. Unrecognised, missing or inconsistent required data must never silently downgrade to a resumable legacy state.

- [ ] **5 · Enable the writer**

  Enable writing only after the reader passes. Derive the manifest research fields, session and resume record from one committed snapshot. Keep the current workspace untouched until verification succeeds. Distinguish a verified archive needing selection from an active, resumable one.

- [ ] **6 · Challenge the result**

  Mix two valid files at the selection boundary. Test an absent required record, an unrelated episode, the wrong measure, a different originating digest and an unknown format version separately. A legacy file with no reliable selection must keep history accessible without arming a preview.

- [ ] **7 · Rerun the checks and record the result**

  In a fresh browser context, open an exported file and recompile. Compare the actual question, hypothesis, purpose, field and semantic digest. Alter the selected ID, omit the record, mix sessions and mismatch the field. All must leave prior state intact. Run historical, governed and Forma fixtures.

> **Recovery if verification fails**
>
> Turn off new writes and keep the compatible reader. While the RFC is pending, preserve replay, require deliberate selection when meaning is missing and withhold the resumable claim. F03 remains open.

- [ ] **8 · Review and commit the bounded change**

  Inspect the diff, stage only verified paths and review the staged patch. Use the proposed subject below only for a change it describes. For a decision to retain behaviour, commit only the evidence and tests with an accurate subject.

```bash
git diff --cached --check
git diff --cached --stat
git commit -m "fix(replay): validate saved selection before workspace adoption"
```

Apply the [integration checks](VERIFICATION.md#integration-checks) to the resulting revision. Return to the [delivery table](README.md#delivery-order).

**Source evidence**

[Decision 3–15](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/RFC_PROCESS.md#L3-L15) · [Formats 173–226](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/NemosynePackage.ts#L173-L226) · [Manifest 645–696](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/NemosyneSession.ts#L645-L696) · [Digest 225–250](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/investigation/InvestigationDigest.ts#L225-L250) · [Replay 1162–1208](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/session/InvestigationReplayRunner.ts#L1162-L1208) · [Workspace 271–327](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/investigation/InvestigationContinuityController.ts#L271-L327)
