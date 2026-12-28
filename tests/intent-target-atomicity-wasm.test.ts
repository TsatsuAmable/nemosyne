import { beforeAll, describe, expect, it } from 'vitest';
import { AtlasCore } from '../src/atlas/AtlasCore.ts';
import { Dataset, ColumnType } from '../src/data/Dataset.ts';
import * as bridge from '../src/wasm/RuntimeBridge.ts';
import { computeCommittedContextIdentity } from '../src/atlas/domain/CommittedInvestigationContext.ts';
import { InvestigationJourneyController } from '../src/app/investigation/InvestigationJourneyController.ts';
import { DiscoveryReasoningService } from '../src/app/investigation/DiscoveryReasoningService.ts';
import { bindInvestigationJourneyNilRuntime } from '../src/app/investigation/InvestigationJourneyNilRuntime.ts';
import { NilExecutor } from '../src/interaction/nil/NilExecutor.ts';

describe('T01 selected discovery governs actual Rust-issued direct compilation', () => {
  beforeAll(async () => {
    if (!bridge.isReady()) await bridge.initRuntime('/wasm/pkg/nemosyne_wasm_bg.wasm');
    if (!bridge.isReady()) throw new Error('Real WASM required');
  });
  it('compiles A after selecting it from B and preserves the compilation on refusal', async () => {
    const atlas = new AtlasCore({ kernel: bridge, sessionId: 't01-wasm' });
    atlas.loadDataset(new Dataset('t01', [{ name: 'x', type: ColumnType.NUMERIC }], [
      { x: 1 }, { x: 2 }, { x: 3 },
    ]));
    const reasoning = new DiscoveryReasoningService(atlas);
    const executor = new NilExecutor();
    const dispose = bindInvestigationJourneyNilRuntime(executor, atlas, reasoning);
    const journey = new InvestigationJourneyController({ executor, reasoning, investigationId: () => atlas.aggregate.sessionId });
    try {
      const notice = await journey.observe('A pattern');
      const a = await journey.ask(notice.id, 'A?');
      const b = await journey.ask(notice.id, 'B?');
      await journey.selectDiscovery(a);
      await journey.hypothesise(a, 'HA');
      const active = atlas.getActiveInvestigationContext()!;
      expect(active.intent).toMatchObject({ researchQuestion: 'A?', hypothesis: 'HA' });
      expect(atlas.aggregate.discoveries.get(b)?.hypothesis).toBeUndefined();
      const compiled = await atlas.compileDirectDistributionEmbodiment({
        schemaVersion: 1, candidateId: 'DISTRIBUTION_FIELD', measureField: 'x',
        histogramBinCount: 8, ecdfKnotCount: 8, quantileProbabilities: [0, 0.5, 1],
      });
      expect(compiled.provenance.contextDigest).toBe(computeCommittedContextIdentity(active));
      expect(compiled.plan.elements.length).toBeGreaterThan(0);
      expect(await atlas.computeDigest()).not.toBe('');
      const binding = atlas.getActiveContextBinding();
      await expect(journey.hypothesise(a, 'Invalid second hypothesis')).rejects.toThrow();
      expect(atlas.getActiveDirectCompileResult()).toBe(compiled);
      expect(atlas.getActiveContextBinding()).toEqual(binding);
      await journey.selectDiscovery(b);
      expect(atlas.getActiveDirectCompileResult()).toBeUndefined();
      expect(atlas.getActiveInvestigationContext()?.intent.researchQuestion).toBe('B?');
      expect(atlas.getActiveInvestigationContext()?.intent.hypothesis).toBeUndefined();
    } finally {
      dispose();
      const handle = atlas.aggregate.analytical.currentHandle;
      if (handle) bridge.destroyDataset(handle);
    }
  });
});
