import { describe, expect, it, vi } from 'vitest';
import { AtlasCore } from '../src/atlas/AtlasCore.ts';
import { Dataset, ColumnType } from '../src/data/Dataset.ts';
import { InvestigationJourneyController } from '../src/app/investigation/InvestigationJourneyController.ts';
import { DiscoveryReasoningService } from '../src/app/investigation/DiscoveryReasoningService.ts';
import { bindInvestigationJourneyNilRuntime } from '../src/app/investigation/InvestigationJourneyNilRuntime.ts';
import { NIL_VERSION } from '../src/interaction/nil/NemosyneInteractionLanguage.ts';
import { NilExecutor } from '../src/interaction/nil/NilExecutor.ts';

function fixture(observer?: (sequence: number) => void) {
  const atlas = new AtlasCore({ sessionId: 't01' });
  atlas.loadDataset(new Dataset('t01', [{ name: 'x', type: ColumnType.NUMERIC }], [
    { x: 1 }, { x: 2 }, { x: 3 },
  ]));
  const reasoning = new DiscoveryReasoningService(atlas);
  const executor = new NilExecutor();
  let notifications = 0;
  bindInvestigationJourneyNilRuntime(executor, atlas, reasoning, {
    onContextCommitted: () => { notifications += 1; observer?.(executor.expectedSequence(atlas.aggregate.sessionId)); },
  });
  const journey = new InvestigationJourneyController({ executor, reasoning, investigationId: () => atlas.aggregate.sessionId });
  const state = () => ({
    graph: structuredClone(atlas.aggregate.graph.toJSON()),
    episodes: atlas.aggregate.discoveries.toJSON(),
    context: atlas.getActiveInvestigationContext(),
    activation: atlas.aggregate.contextLedger.getActiveActivation(),
    sequence: executor.expectedSequence(atlas.aggregate.sessionId),
    notifications,
  });
  return { atlas, journey, executor, state };
}

describe('T01 production journey intent identity', () => {
  it('targets B when B is the most recent question', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    await f.journey.ask(notice.id, 'A?');
    const b = await f.journey.ask(notice.id, 'B?');
    await f.journey.hypothesise(b, 'HB');
    expect(f.atlas.getActiveInvestigationContext()?.intent).toMatchObject({ researchQuestion: 'B?', hypothesis: 'HB' });
  });
  it('targets A even after B was created', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    const b = await f.journey.ask(notice.id, 'B?');
    await f.journey.hypothesise(a, 'HA');
    expect(f.atlas.getActiveInvestigationContext()?.intent).toMatchObject({ researchQuestion: 'A?', hypothesis: 'HA' });
    expect(f.atlas.aggregate.discoveries.get(b)?.hypothesis).toBeUndefined();
  });
  it('does not inherit HA on a new question B', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    await f.journey.hypothesise(a, 'HA');
    await f.journey.ask(notice.id, 'B?');
    expect(f.atlas.getActiveInvestigationContext()?.intent.researchQuestion).toBe('B?');
    expect(f.atlas.getActiveInvestigationContext()?.intent.hypothesis).toBeUndefined();
  });
  it('preserves all intent state on a rejected second hypothesis', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    await f.journey.hypothesise(a, 'HA');
    const before = f.state();
    await expect(f.journey.hypothesise(a, 'Other')).rejects.toThrow();
    expect(f.state()).toEqual(before);
  });
  it('reselects equal-text discoveries by ID and reactivates without creating a revision', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'Same?');
    await f.journey.hypothesise(a, 'HA');
    const before = f.state().activation!;
    const b = await f.journey.ask(notice.id, 'Same?');
    await f.journey.hypothesise(b, 'HB');
    await f.journey.selectDiscovery(a);
    expect(f.journey.snapshot().activeDiscoveryId).toBe(a);
    expect(f.atlas.getActiveInvestigationContext()?.intent.hypothesis).toBe('HA');
    expect(f.state().activation?.revision).toBe(before.revision);
    expect(f.state().activation?.activationEpoch).toBeGreaterThan(before.activationEpoch);
    expect(f.atlas.aggregate.discoveries.get(b)?.hypothesis).toBe('HB');
  });
  it('keeps the accepted selection and its observer together when two requests overlap', async () => {
    const seen: Array<[number, string | null | undefined]> = [];
    const f = fixture((sequence) => {
      seen.push([sequence, f.journey.snapshot().activeDiscoveryId]);
    });
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    const b = await f.journey.ask(notice.id, 'B?');
    seen.length = 0;
    const before = f.state().sequence;
    const [first, second] = await Promise.allSettled([
      f.journey.selectDiscovery(a), f.journey.selectDiscovery(b),
    ]);
    expect(first.status).toBe('fulfilled');
    expect(second.status).toBe('rejected');
    expect(f.journey.snapshot().activeDiscoveryId).toBe(a);
    expect(seen).toEqual([[before + 1, a]]);

    await f.journey.selectDiscovery(b);
    expect(seen).toEqual([[before + 1, a], [before + 2, b]]);
  });
  it('rejects an ambiguous target before changing anything', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    const b = await f.journey.ask(notice.id, 'B?');
    const before = f.state();
    await expect(f.executor.execute({
      nilVersion: NIL_VERSION, commandId: 'ambiguous', investigationId: f.atlas.aggregate.sessionId,
      sequence: before.sequence, verb: 'HYPOTHESISE', targetIds: [a, b],
      parameters: { hypothesis: 'Ambiguous' }, actor: 'researcher',
    })).rejects.toThrow(/exactly one target/);
    expect(f.state()).toEqual(before);
  });
  it('refuses a prior-dataset discovery after replacement', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const a = await f.journey.ask(notice.id, 'A?');
    f.atlas.loadDataset(new Dataset('replacement', [{ name: 'x', type: ColumnType.NUMERIC }], [{ x: 9 }]));
    const before = f.state();
    await expect(f.journey.selectDiscovery(a)).rejects.toThrow();
    expect(f.state()).toEqual(before);
  });
  it('does not consume revision or mutate graph on malformed question variables', async () => {
    const f = fixture();
    const notice = await f.journey.observe('A pattern');
    const before = f.state();
    await expect(f.executor.execute({
      nilVersion: NIL_VERSION, commandId: 'malformed', investigationId: f.atlas.aggregate.sessionId,
      sequence: before.sequence, verb: 'QUESTION', targetIds: [notice.id],
      parameters: { question: 'A?', variables: [''] }, actor: 'researcher',
    })).rejects.toThrow();
    expect(f.state()).toEqual(before);
  });

  it('notifies after sequence advance and observer failure cannot reject the committed edit', async () => {
    const observed: number[] = [];
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const f = fixture((sequence) => {
        observed.push(sequence);
        throw new Error('observer unavailable');
      });
      const notice = await f.journey.observe('A pattern');
      const a = await f.journey.ask(notice.id, 'A?');
      expect(observed).toEqual([2]);
      expect(f.state().sequence).toBe(2);
      expect(f.journey.snapshot().activeDiscoveryId).toBe(a);
      expect(log).toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });

});
