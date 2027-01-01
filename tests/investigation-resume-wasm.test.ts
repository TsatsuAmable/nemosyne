import { beforeAll, describe, expect, it } from 'vitest';
import { AtlasCore } from '../src/atlas/AtlasCore.ts';
import { Dataset, ColumnType } from '../src/data/Dataset.ts';
import * as bridge from '../src/wasm/RuntimeBridge.ts';
import { computeCommittedContextIdentity } from '../src/atlas/domain/CommittedInvestigationContext.ts';
import { InvestigationJourneyController } from '../src/app/investigation/InvestigationJourneyController.ts';
import { DiscoveryReasoningService } from '../src/app/investigation/DiscoveryReasoningService.ts';
import { bindInvestigationJourneyNilRuntime } from '../src/app/investigation/InvestigationJourneyNilRuntime.ts';
import { NilExecutor } from '../src/interaction/nil/NilExecutor.ts';
import { NemosyneSession } from '../src/session/NemosyneSession.ts';

describe('T03 local checkpoint restores selected research intent', () => {
  beforeAll(async () => {
    if (!bridge.isReady()) await bridge.initRuntime('/wasm/pkg/nemosyne_wasm_bg.wasm');
    if (!bridge.isReady()) throw new Error('Real WASM required');
  });
  it.each([false, true])('reopens the exact selected discovery in a fresh Atlas and compiles its intent (filtered=%s)', async (filtered) => {
    const atlas = new AtlasCore({ kernel: bridge, sessionId: 't03-wasm' });
    const restored = new AtlasCore({ kernel: bridge });
    atlas.loadDataset(new Dataset('t03', [{ name: 'x', type: ColumnType.NUMERIC }], [
      { x: 1 }, { x: 2 }, { x: 3 },
    ]));
    const reasoning = new DiscoveryReasoningService(atlas);
    const executor = new NilExecutor();
    const dispose = bindInvestigationJourneyNilRuntime(executor, atlas, reasoning);
    const journey = new InvestigationJourneyController({ executor, reasoning, investigationId: () => atlas.aggregate.sessionId });
    try {
      const notice = await journey.observe('A pattern');
      const a = await journey.ask(notice.id, 'Same question?');
      await journey.hypothesise(a, 'Hypothesis A');
      const b = await journey.ask(notice.id, 'Same question?');
      await journey.selectDiscovery(a);
      atlas.setInvestigationPerspective({ schemaVersion: 1, mode: 'foreground', uncertaintyForegrounding: 'distribution' });
      const oldBinding = atlas.getActiveContextBinding()!;
      if (filtered) {
        atlas.applyAnalysis({
          datasetFingerprint: atlas.datasetFingerprint!, datasetVersion: atlas.datasetVersion,
          operation: { op: 'filter', predicate: { op: 'gt', column: 'x', value: 1 } },
          algorithmVersion: atlas.kernelVersion()!, label: 'Filter',
          seed: null, normalization: 'none', missingness: 'exclude-non-finite',
        });
        expect(atlas.dataset.rowCount).toBe(2);
      }
      const session = new NemosyneSession({ atlas });
      session.setResearchContext({ studyId: 'study-t03' });
      const snapshot = session.serialize();
      if (!filtered) {
        await journey.selectDiscovery(b);
        expect(atlas.getActiveInvestigationContext()?.intent.hypothesis).toBeUndefined();
        const before = atlas.getActiveContextBinding();
        const sibling = structuredClone(snapshot);
        sibling.resume = { ...sibling.resume!, discoveryId: b };
        expect(() => session.loadFromJSON(sibling)).toThrow(/resume/);
        expect(atlas.getActiveContextBinding()).toEqual(before);
        expect(reasoning.snapshot().activeDiscoveryId).toBe(b);
        session.loadFromJSON(snapshot);
        expect(reasoning.snapshot().activeDiscoveryId).toBe(a);
        expect(atlas.aggregate.canAdopt(oldBinding)).toBe(false);
      }
      expect(snapshot.resume?.discoveryId).toBe(a);
      expect(snapshot.resume?.workingDatasetFingerprint).toBe(snapshot.datasetFingerprint);
      const revived = NemosyneSession.deserialize(snapshot, restored);
      expect(revived.researchContext).toMatchObject({
        studyId: 'study-t03', researchQuestion: 'Same question?', hypothesis: 'Hypothesis A',
      });
      expect(restored.aggregate.discoveries.get(a)?.hypothesis).toBe('Hypothesis A');
      expect(restored.getActiveInvestigationContext()?.intent).toMatchObject({
        researchQuestion: 'Same question?', hypothesis: 'Hypothesis A',
      });
      expect(new DiscoveryReasoningService(restored).snapshot().activeDiscoveryId).toBe(a);
      expect(restored.aggregate.captureResume()).toEqual(snapshot.resume);
      expect(restored.dataset.rowCount).toBe(filtered ? 2 : 3);
      expect(restored.aggregate.canAdopt(oldBinding)).toBe(false);
      const compiled = await restored.compileDirectDistributionEmbodiment({
        schemaVersion: 1, candidateId: 'DISTRIBUTION_FIELD', measureField: 'x',
        histogramBinCount: 8, ecdfKnotCount: 8, quantileProbabilities: [0, 0.5, 1],
      });
      expect(compiled.provenance.contextDigest).toBe(computeCommittedContextIdentity(restored.getActiveInvestigationContext()!));
      expect(compiled.plan.elements.length).toBeGreaterThan(0);
      if (filtered) {
        const corrupt = structuredClone(snapshot);
        corrupt.eventLedger = corrupt.eventLedger.filter(event => event.kind !== 'analysis');
        const binding = restored.getActiveContextBinding();
        expect(() => revived.loadFromJSON(corrupt)).toThrow(/resume/);
        expect(restored.getActiveContextBinding()).toEqual(binding);
        expect(restored.getActiveDirectCompileResult()).toBe(compiled);
      } else {
        const legacy = structuredClone(snapshot);
        delete legacy.resume;
        revived.loadFromJSON(legacy);
        const legacyReasoning = new DiscoveryReasoningService(restored);
        expect(legacyReasoning.snapshot().activeDiscoveryId).toBeNull();
        await expect(restored.compileDirectDistributionEmbodiment({
          schemaVersion: 1, candidateId: 'DISTRIBUTION_FIELD', measureField: 'x',
          histogramBinCount: 8, ecdfKnotCount: 8, quantileProbabilities: [0, 0.5, 1],
        })).rejects.toThrow(/requires a committed investigation context/);
        legacyReasoning.selectDiscovery(b);
        expect(legacyReasoning.snapshot().activeDiscoveryId).toBe(b);
        expect(restored.getActiveInvestigationContext()?.epistemicPurpose).toBe('EXPLORATORY_ABDUCTION');
      }
    } finally {
      dispose();
      atlas.dispose();
      restored.dispose();
    }
  });
});
