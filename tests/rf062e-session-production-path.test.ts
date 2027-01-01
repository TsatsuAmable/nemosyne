// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { World } from '../src/vr/World.ts';
import { getSampleDataset } from '../src/data/SampleDatasets.ts';
import type { SessionStore } from '../src/data/SessionStore.ts';
import { WorldTopics } from '../src/utils/EventBus.ts';
import { makeKernelMockBridge } from './helpers/kernelMock.ts';
import { DiscoveryReasoningService } from '../src/app/investigation/DiscoveryReasoningService.ts';
import { InvestigationContinuityController } from '../src/app/investigation/InvestigationContinuityController.ts';
import { InvestigationJourneyController } from '../src/app/investigation/InvestigationJourneyController.ts';
import { bindInvestigationJourneyNilRuntime } from '../src/app/investigation/InvestigationJourneyNilRuntime.ts';
import { NilExecutor } from '../src/interaction/nil/NilExecutor.ts';

// This jsdom lane deliberately has no ambient WASM initialization. Keep the
// production representation path intact while supplying its governed layout
// ABI at the test boundary.
vi.mock('../src/wasm/RuntimeBridge.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/wasm/RuntimeBridge.ts')>();
  return {
    ...actual,
    computeGrid3d: (count: number, spacing = 1.1, yOffset = 1.2) => {
      const side = Math.ceil(Math.sqrt(count));
      const positions = new Float32Array(count * 3);
      for (let index = 0; index < count; index += 1) {
        positions[index * 3] = (index % side) * spacing;
        positions[index * 3 + 1] = yOffset;
        positions[index * 3 + 2] = Math.floor(index / side) * spacing;
      }
      return positions;
    },
  };
});

class MemorySessionStore {
  private readonly snapshots = new Map<string, Record<string, unknown>>();

  async saveSession(id: string, snapshot: Record<string, unknown>): Promise<void> {
    this.snapshots.set(id, structuredClone(snapshot));
  }

  async loadSession(id: string): Promise<Record<string, unknown> | null> {
    const snapshot = this.snapshots.get(id);
    return snapshot ? structuredClone(snapshot) : null;
  }

  async deleteSession(id: string): Promise<void> {
    this.snapshots.delete(id);
  }

  async hasSession(id: string): Promise<boolean> {
    return this.snapshots.has(id);
  }
}

describe('RF-062E production session path', () => {
  let world: World | null = null;

  afterEach(async () => {
    if (world) {
      await world.dispose();
      world.loader?.container?.remove?.();
      world = null;
    }
    for (const canvas of Array.from(document.querySelectorAll('canvas'))) canvas.remove();
    vi.restoreAllMocks();
  });

  it('reloads through LoadDatasetUseCase and projects restore through HISTORY_SEEK', async () => {
    world = new World();
    const bridge = makeKernelMockBridge();
    world.atlas.setKernel(bridge, 0x3c07);
    const sample = getSampleDataset('sales-table');
    if (!sample) throw new Error('sales-table sample is required');
    await world.loadDataset({
      name: sample.label,
      topology: sample.topology,
      dataset: sample.dataset,
      maxDepth: sample.depth,
    });
    world.applyDataOperation('filter');

    const store = new MemorySessionStore();
    world.sessionStore = store as unknown as SessionStore;
    await world.saveSession('rf062e');
    const before = world.session.serialize();
    const digestBefore = await world.atlas.computeDigest();
    const executeDatasetLoad = vi.spyOn(world.loadDatasetUseCase, 'execute');
    const restorePresentation = vi.spyOn(world.presentationSnapshotPort, 'restore');
    const historySeek = vi.fn();
    world.eventBus.on(WorldTopics.HISTORY_SEEK, historySeek);

    await expect(world.loadSession('rf062e')).resolves.toBe(true);

    expect(executeDatasetLoad).toHaveBeenCalledTimes(2);
    expect(executeDatasetLoad.mock.calls[0][1]).toMatchObject({
      preserveAnalyticalState: false,
    });
    expect(executeDatasetLoad.mock.calls[1][1]).toMatchObject({
      preserveAnalyticalState: true,
      authoritativeRepresentation: { decision: before.representationDecision },
    });
    expect(restorePresentation).toHaveBeenCalledOnce();
    expect(historySeek).toHaveBeenCalledOnce();
    expect(world.atlas.datasetFingerprint).toBe(before.datasetFingerprint);
    expect(world.atlas.ledger).toEqual(before.eventLedger);
    expect(world.atlas.results).toEqual(before.analysisResults);
    expect(await world.atlas.computeDigest()).toBe(digestBefore);
  });
  it('rolls back a failed local restore and fences pending and staged checkpoint writes', async () => {
    world = new World();
    world.atlas.setKernel(makeKernelMockBridge(), 0x3c07);
    const sample = getSampleDataset('sales-table')!;
    await world.loadDataset({
      name: sample.label, topology: sample.topology, dataset: sample.dataset, maxDepth: sample.depth,
    });
    const store = new MemorySessionStore();
    world.sessionStore = store as unknown as SessionStore;
    const reasoning = new DiscoveryReasoningService(world.atlas);
    const executor = new NilExecutor();
    const dispose = bindInvestigationJourneyNilRuntime(executor, world.atlas, reasoning);
    const journey = new InvestigationJourneyController({ executor, reasoning, investigationId: () => world!.atlas.sessionId });
    try {
      const notice = await journey.observe('T03 notice');
      const a = await journey.ask(notice.id, 'Same label?');
      await journey.hypothesise(a, 'Hypothesis A');
      const old = world.atlas.getActiveContextBinding()!;
      await world.saveSession('manual');
      const manual = await store.loadSession('manual');
      const b = await journey.ask(notice.id, 'Same label?');
      await journey.hypothesise(b, 'Hypothesis B');

      let finishWrite!: () => void;
      const writeGate = new Promise<void>(resolve => { finishWrite = resolve; });
      const originalSave = store.saveSession.bind(store);
      const save = vi.spyOn(store, 'saveSession').mockImplementationOnce(async (id, snapshot) => {
        await writeGate;
        await originalSave(id, snapshot);
      });
      const priorWrite = world.sessionController.saveSessionChecked('autosave');
      const load = vi.spyOn(world.loadDatasetUseCase, 'execute');
      const restore = vi.spyOn(world.presentationSnapshotPort, 'restore').mockRejectedValueOnce(new Error('Injected late presentation failure'));
      world.sessionController.requestAutoSave();
      const failed = world.loadSession('manual');
      const failure = expect(failed).rejects.toThrow('Injected late presentation failure');
      // Wait for restore ownership; the dataset loader must not start while an
      // admitted write is pending, and a newer write cannot capture staging.
      await vi.waitFor(() => expect(world!.sessionController.snapshotCurrentSession()).toBeNull());
      expect(load).not.toHaveBeenCalled();
      await expect(world.sessionController.saveSessionChecked('autosave')).resolves.toBe(false);
      finishWrite();
      await expect(priorWrite).resolves.toBe(true);
      await failure;
      expect(restore).toHaveBeenCalledTimes(2);
      expect(reasoning.snapshot().activeDiscoveryId).toBe(b);
      expect(world.atlas.getActiveInvestigationContext()?.intent.hypothesis).toBe('Hypothesis B');
      expect(await store.loadSession('manual')).toEqual(manual);
      expect(save).toHaveBeenCalledTimes(1);
      const saved = await store.loadSession('autosave');
      expect(saved?.resume).toMatchObject({ discoveryId: b });

      await expect(world.loadSession('manual')).resolves.toBe(true);
      expect(reasoning.snapshot().activeDiscoveryId).toBe(a);
      expect(world.atlas.getActiveInvestigationContext()?.intent.hypothesis).toBe('Hypothesis A');
      expect(world.atlas.aggregate.canAdopt(old)).toBe(false);
      await expect(world.sessionController.saveSessionChecked('autosave')).resolves.toBe(true);
      expect((await store.loadSession('autosave'))?.resume).toMatchObject({ discoveryId: a });
      await expect(world.sessionController.restoreAutoSave()).resolves.toBe(true);
      expect(reasoning.snapshot().activeDiscoveryId).toBe(a);
      const beforeRefusal = world.atlas.getActiveContextBinding();
      const validAutosave = await store.loadSession('autosave');
      expect(validAutosave?.resume).toBeDefined();
      const badAutosave = structuredClone(validAutosave!);
      badAutosave.resume = { ...(badAutosave.resume as Record<string, unknown>), discoveryId: b };
      await store.saveSession('autosave', badAutosave);
      const continuity = new InvestigationContinuityController({
        sessionController: world.sessionController,
        verifyPortableInvestigation: async () => { throw new Error('Not a portable recovery'); },
      });
      const presentationCalls = restore.mock.calls.length;
      await expect(continuity.recoverAutosave()).resolves.toBe(false);
      expect(world.atlas.getActiveContextBinding()).toEqual(beforeRefusal);
      expect(reasoning.snapshot().activeDiscoveryId).toBe(a);
      expect(restore).toHaveBeenCalledTimes(presentationCalls);

    } finally {
      dispose();
    }
  });

});
