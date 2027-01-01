import { describe, expect, it, vi } from 'vitest';
import { strFromU8, strToU8 } from 'fflate';
import { AtlasCore } from '../src/atlas/AtlasCore.ts';
import { Dataset } from '../src/data/Dataset.ts';
import { DiscoveryReasoningService } from '../src/app/investigation/DiscoveryReasoningService.ts';
import {
  InvestigationContinuityController,
  type ContinuitySessionController,
} from '../src/app/investigation/InvestigationContinuityController.ts';
import type { ReplayVerificationResult } from '../src/session/InvestigationReplayRunner.ts';
import { NemosynePackageManager } from '../src/session/NemosynePackage.ts';
import { NemosyneSession, type NemosyneSessionJSON } from '../src/session/NemosyneSession.ts';
import type { ArchiveEntry } from '../src/session/VaultArchiveStore.ts';
import { replayResultDouble } from './helpers/replayResult.ts';

function makeSnapshot(sessionId: string, theme: string): NemosyneSessionJSON {
  const dataset = Dataset.fromJSON({
    name: `dataset-${sessionId}`,
    topology: 'TABULAR',
    columns: [{ name: 'value', type: 'float', values: [1, 2, 3] }],
  });
  const atlas = new AtlasCore({ sessionId });
  atlas.loadDataset(dataset);
  const session = new NemosyneSession({ atlas, sessionId });
  session.setResearchContext({ currentTask: `task-${sessionId}` });
  session.setPresentation({
    camera: { position: [1, 2, 3], rotationY: 0.5 },
    settings: { reducedMotion: true },
    tour: { stepIndex: 3, finished: false },
    theme,
    panelPositions: [{ panel: 'investigation', x: 1 }],
    entry: { name: dataset.name, topology: 'TABULAR' },
    focus: { currentLevel: 'dataset', focusedStructureId: null },
  });
  return session.serialize();
}

function replaySuccess(bytes: Uint8Array): ReplayVerificationResult {
  const payload = NemosynePackageManager.unpack(bytes);
  return replayResultDouble({
    sessionId: payload.manifest.sessionId,
    datasetName: payload.manifest.datasetName,
    datasetFingerprint: payload.manifest.datasetFingerprint,
    eventsMatched: payload.manifest.commandCount,
    discoveryProvenanceVerified: payload.manifest.discoveryCount ?? 0,
    nilProvenanceVerified: payload.manifest.nilOutcomeCount ?? 0,
    finalOutputHash: payload.manifest.datasetFingerprint,
    investigationDigest: payload.manifest.investigationDigest ?? '',
  });
}

function fixture(initial = makeSnapshot('session-a', 'theme-a')): {
  controller: InvestigationContinuityController;
  sessions: ContinuitySessionController;
  current(): NemosyneSessionJSON;
  setCurrent(snapshot: NemosyneSessionJSON): void;
  archives: ArchiveEntry[];
  restoreSnapshot: ReturnType<typeof vi.fn>;
  saveSessionChecked: ReturnType<typeof vi.fn>;
} {
  let current = structuredClone(initial);
  const archives: ArchiveEntry[] = [];
  const archiveSnapshots = new Map<string, NemosyneSessionJSON>();
  const saveSessionChecked = vi.fn(async () => true);
  const restoreSnapshot = vi.fn(async (snapshot: NemosyneSessionJSON) => {
    current = structuredClone(snapshot);
    return true;
  });
  const sessions: ContinuitySessionController = {
    snapshotCurrentSession: () => structuredClone(current) as unknown as Record<string, unknown>,
    saveSession: vi.fn(async () => {}),
    saveSessionChecked,
    hasSession: vi.fn(async () => true),
    restoreSnapshot,
    restoreAutoSave: vi.fn(async () => true),
    archiveStore: {
      freezeInvestigation: vi.fn(async (label, snapshot, metadata) => {
        const archiveId = `archive:${archives.length + 1}`;
        archiveSnapshots.set(archiveId, structuredClone(snapshot) as unknown as NemosyneSessionJSON);
        archives.push({ archiveId, label, frozenAt: 100 + archives.length, ...metadata });
        return archiveId;
      }),
      listArchives: vi.fn(async () => structuredClone(archives)),
      loadArchive: vi.fn(async (archiveId) => {
        const value = archiveSnapshots.get(archiveId);
        return value ? structuredClone(value) as unknown as Record<string, unknown> : null;
      }),
      deleteArchive: vi.fn(async (archiveId) => {
        archiveSnapshots.delete(archiveId);
        const index = archives.findIndex((entry) => entry.archiveId === archiveId);
        if (index >= 0) archives.splice(index, 1);
      }),
    },
  };
  return {
    controller: new InvestigationContinuityController({
      sessionController: sessions,
      verifyPortableInvestigation: async (bytes) => replaySuccess(bytes),
      currentKernelVersion: () => '0.2.0',
      environment: () => ({ platform: 'test', webxrSupported: true }),
    }),
    sessions,
    current: () => current,
    setCurrent: (snapshot) => { current = structuredClone(snapshot); },
    archives,
    restoreSnapshot,
    saveSessionChecked,
  };
}

describe('PT5D investigation continuity', () => {
  it('carries a governed direct-distribution snapshot through the visible continuity export', async () => {
    const source = makeSnapshot('session-direct', 'neon-direct');
    source.directDistributionSnapshot = 'rust-issued-carrier';
    const baseArchive = await NemosyneSession.exportPortableSnapshot(
      makeSnapshot('session-direct', 'neon-direct'),
      { platform: 'test' },
      '0.2.0',
    );
    const exportPortableSnapshot = vi
      .spyOn(NemosyneSession, 'exportPortableSnapshot')
      .mockResolvedValue(baseArchive);
    try {
      const f = fixture(source);
      await f.controller.exportCurrent();
      expect(exportPortableSnapshot).toHaveBeenCalledWith(
        source,
        { platform: 'test', webxrSupported: true },
        '0.2.0',
        { directDistributionBinding: true },
      );
    } finally {
      exportPortableSnapshot.mockRestore();
    }
  });

  it('exports a resumable package for the live replay kernel and reopens the exact investigation while retaining recipient device settings', async () => {
    const source = makeSnapshot('session-source', 'neon-source');
    source.presentation.settings = { reducedMotion: true, productAnalytics: true };
    const target = makeSnapshot('session-other', 'neon-other');
    target.presentation.settings = { reducedMotion: false, productAnalytics: false };
    const f = fixture(source);

    const bytes = await f.controller.exportCurrent();
    const unpacked = NemosynePackageManager.unpack(bytes);
    expect(unpacked.manifest.kernelVersion).toBe('0.2.0');
    const embedded = unpacked.extraFiles?.['continuity/session-v2.json'];
    expect(embedded).toBeInstanceOf(Uint8Array);
    expect((JSON.parse(strFromU8(embedded!)) as NemosyneSessionJSON).presentation).toMatchObject({
      theme: 'neon-source',
      settings: { reducedMotion: true, productAnalytics: true },
    });

    f.setCurrent(target);
    const opened = await f.controller.openPortable(bytes);

    expect(opened.reopened).toBe(true);
    expect(opened.resumable).toBe(true);
    expect(f.current().sessionId).toBe('session-source');
    expect(f.current().presentation).toMatchObject({
      theme: 'neon-source',
      camera: { position: [1, 2, 3], rotationY: 0.5 },
      settings: { reducedMotion: false, productAnalytics: false },
    });
    expect(f.restoreSnapshot).toHaveBeenCalledTimes(1);
  });

  it('keeps local resume out of historical portable files and refuses injected resume authority', async () => {
    const atlas = new AtlasCore({ sessionId: 'local-resume' });
    atlas.loadDataset(Dataset.fromJSON({
      name: 'local-resume', topology: 'TABULAR',
      columns: [{ name: 'value', type: 'float', values: [1, 2, 3] }],
    }));
    const notice = atlas.recordObservation('Notice');
    const reasoning = new DiscoveryReasoningService(atlas);
    const a = reasoning.ask({ observationId: notice.id, question: 'A question' }, {});
    reasoning.hypothesise({ discoveryId: a.discoveryId, hypothesis: 'A hypothesis' }, true);
    const source = new NemosyneSession({ atlas }).serialize();
    expect(source.resume?.discoveryId).toBe(a.discoveryId);
    const f = fixture(source);
    const bytes = await f.controller.exportCurrent();
    const payload = NemosynePackageManager.unpack(bytes);
    const embedded = JSON.parse(strFromU8(payload.extraFiles!['continuity/session-v2.json']!)) as NemosyneSessionJSON;
    expect(embedded).not.toHaveProperty('resume');
    expect((await f.controller.openPortable(bytes)).reopened).toBe(true);

    const injected = { ...embedded, resume: source.resume };
    payload.extraFiles = {
      ...payload.extraFiles,
      'continuity/session-v2.json': strToU8(JSON.stringify(injected)),
    };
    f.restoreSnapshot.mockClear();
    await expect(f.controller.openPortable(NemosynePackageManager.pack(payload))).rejects.toThrow(/local investigation resume authority/);
    expect(f.restoreSnapshot).not.toHaveBeenCalled();
    atlas.dispose();
  });

  it('refuses a tampered embedded session snapshot even when the package replay verifier reports success', async () => {
    const source = makeSnapshot('session-source', 'theme-source');
    const current = makeSnapshot('session-current', 'theme-current');
    const f = fixture(source);
    const bytes = await f.controller.exportCurrent();
    const payload = NemosynePackageManager.unpack(bytes);
    const embedded = payload.extraFiles?.['continuity/session-v2.json'];
    expect(embedded).toBeTruthy();
    const tampered = JSON.parse(strFromU8(embedded!)) as NemosyneSessionJSON;
    tampered.researchContext = { ...tampered.researchContext, currentTask: 'silently changed' };
    payload.extraFiles = {
      ...(payload.extraFiles ?? {}),
      'continuity/session-v2.json': strToU8(JSON.stringify(tampered)),
    };
    const tamperedBytes = NemosynePackageManager.pack(payload);
    f.setCurrent(current);

    await expect(f.controller.openPortable(tamperedBytes)).rejects.toThrow(/research context|digest/i);
    expect(f.current().sessionId).toBe('session-current');
    expect(f.restoreSnapshot).not.toHaveBeenCalled();
  });

  it('refuses an embedded resumable snapshot whose package session identity is missing', async () => {
    const source = makeSnapshot('session-source', 'theme-source');
    const current = makeSnapshot('session-current', 'theme-current');
    const f = fixture(source);
    const bytes = await f.controller.exportCurrent();
    const payload = NemosynePackageManager.unpack(bytes);
    const embedded = payload.extraFiles?.['continuity/session-v2.json'];
    expect(embedded).toBeTruthy();
    const tampered = JSON.parse(strFromU8(embedded!)) as NemosyneSessionJSON & { sessionId?: string };
    delete tampered.sessionId;
    payload.extraFiles = {
      ...(payload.extraFiles ?? {}),
      'continuity/session-v2.json': strToU8(JSON.stringify(tampered)),
    };
    const tamperedBytes = NemosynePackageManager.pack(payload);
    f.setCurrent(current);

    await expect(f.controller.openPortable(tamperedBytes)).rejects.toThrow(/different investigation session/i);
    expect(f.current().sessionId).toBe('session-current');
    expect(f.restoreSnapshot).not.toHaveBeenCalled();
  });

  it('keeps older verification-only packages readable without falsely claiming they were reopened', async () => {
    const source = makeSnapshot('legacy-session', 'legacy-theme');
    const current = makeSnapshot('current-session', 'current-theme');
    const f = fixture(source);
    const legacyBytes = await NemosyneSession.exportPortableSnapshot(source, { platform: 'legacy-test' });
    f.setCurrent(current);

    const result = await f.controller.openPortable(legacyBytes);

    expect(result.verification.success).toBe(true);
    expect(result.resumable).toBe(false);
    expect(result.reopened).toBe(false);
    // Exact, and deliberately so: a legacy package carries no governed envelope,
    // so there is no caveat to make and inventing one would train readers to
    // ignore the caveat where it does matter. The wording no longer claims the
    // package is "older" — the newest format reaches this branch too.
    expect(result.message).toBe(
      `Replay verified (${result.verification.eventsMatched} events). ` +
        'This package carries no resumable workspace state.',
    );
    expect(f.current().sessionId).toBe('current-session');
    expect(f.restoreSnapshot).not.toHaveBeenCalled();
  });

  it('rolls back to the previous live investigation when checkpoint restore fails after mutation begins', async () => {
    const previous = makeSnapshot('previous-session', 'previous-theme');
    const checkpoint = makeSnapshot('checkpoint-session', 'checkpoint-theme');
    const f = fixture(checkpoint);
    await f.controller.createCheckpoint('Before risky change');
    f.setCurrent(previous);

    f.restoreSnapshot.mockImplementationOnce(async (snapshot: NemosyneSessionJSON) => {
      f.setCurrent(snapshot);
      return false;
    }).mockImplementationOnce(async (snapshot: NemosyneSessionJSON) => {
      f.setCurrent(snapshot);
      return true;
    });

    await expect(f.controller.restoreLatestCheckpoint()).rejects.toThrow(/could not be restored/i);
    expect(f.restoreSnapshot).toHaveBeenCalledTimes(2);
    expect(f.current().sessionId).toBe('previous-session');
    expect(f.current().presentation.theme).toBe('previous-theme');
  });

  it('uses checked local save and creates checkpoints from a fresh presentation snapshot', async () => {
    const source = makeSnapshot('checkpoint-source', 'fresh-presentation');
    const f = fixture(source);

    await f.controller.saveNow();
    const checkpoint = await f.controller.createCheckpoint('Research milestone');

    expect(f.saveSessionChecked).toHaveBeenCalledWith('manual');
    expect(checkpoint.label).toBe('Research milestone');
    expect(checkpoint.datasetName).toBe('dataset-checkpoint-source');
    expect(checkpoint.investigationDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(checkpoint.eventCount).toBe(source.eventLedger.length);
  });

  it('restores, exports and deletes the selected immutable checkpoint rather than substituting live state', async () => {
    const first = makeSnapshot('checkpoint-first', 'theme-first');
    const second = makeSnapshot('checkpoint-second', 'theme-second');
    const live = makeSnapshot('live-after-checkpoints', 'theme-live');
    const f = fixture(first);
    const firstEntry = await f.controller.createCheckpoint('First checkpoint');
    f.setCurrent(second);
    const secondEntry = await f.controller.createCheckpoint('Second checkpoint');
    f.setCurrent(live);

    await f.controller.restoreCheckpoint(firstEntry.archiveId);
    expect(f.current().sessionId).toBe('checkpoint-first');

    f.setCurrent(live);
    const secondBytes = await f.controller.exportCheckpoint(secondEntry.archiveId);
    const secondPayload = NemosynePackageManager.unpack(secondBytes);
    expect(secondPayload.manifest.kernelVersion).toBe('0.2.0');
    const secondEmbedded = secondPayload.extraFiles?.['continuity/session-v2.json'];
    expect(secondEmbedded).toBeTruthy();
    expect((JSON.parse(strFromU8(secondEmbedded!)) as NemosyneSessionJSON).sessionId).toBe('checkpoint-second');
    expect(f.current().sessionId).toBe('live-after-checkpoints');

    await f.controller.deleteCheckpoint(firstEntry.archiveId);
    expect((await f.controller.summary()).checkpointCount).toBe(1);
    await expect(f.controller.restoreCheckpoint(firstEntry.archiveId)).rejects.toThrow(/no longer listed/i);
  });
});
