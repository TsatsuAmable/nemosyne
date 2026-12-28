import type { AtlasCore } from '../../atlas/AtlasCore.ts';
import type { Finding } from '../../atlas/types.ts';
import {
  bindAtlasNilHandlers,
  type NilCommand,
  type NilExecutor,
} from '../../interaction/nil/index.ts';
import { bindDiscoveryNilHandlers } from './DiscoveryNilBindings.ts';
import type { DiscoveryReasoningService } from './DiscoveryReasoningService.ts';

function stringParameter(command: NilCommand, key: string): string | null {
  const value = command.parameters[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export interface InvestigationJourneyNilRuntimeOptions {
  onContextCommitted?: () => void;
}

/** Bind the production investigation NIL verbs and their cross-domain fences. */
export function bindInvestigationJourneyNilRuntime(
  executor: NilExecutor,
  atlas: AtlasCore,
  reasoning: DiscoveryReasoningService,
  options: InvestigationJourneyNilRuntimeOptions = {},
): () => void {
  const disposeAtlasBindings = bindAtlasNilHandlers(executor, atlas, {
    bindIntentCommands: false,
    beforeRecordFinding: (command, finding) => {
      const discoveryId = stringParameter(command, 'discoveryId');
      if (!discoveryId) return;
      if (command.targetIds[0] !== discoveryId) {
        throw new Error('NIL CONCLUDE discovery identity does not match its target.');
      }
      const episode = reasoning.snapshot().discoveries.find(
        (entry) => entry.discoveryId === discoveryId,
      );
      if (!episode) throw new Error(`Discovery not found: ${discoveryId}`);
      if (atlas.datasetFingerprint !== episode.provenance.datasetFingerprint) {
        throw new Error('The investigation belongs to a different dataset.');
      }
      if (episode.validationStatus !== 'UNDER_INVESTIGATION' || !episode.hypothesis?.trim()) {
        throw new Error('Record a hypothesis before recording understanding.');
      }
      if (episode.conclusion?.trim()) {
        throw new Error('This investigation already has a recorded understanding.');
      }
      const hasHypothesisLineage = atlas.aggregate.graph.nodes.some(
        (node) =>
          node.metadata?.discoveryId === discoveryId &&
          node.metadata?.discoveryRole === 'hypothesis',
      );
      if (!hasHypothesisLineage) {
        throw new Error('The hypothesis has no authoritative lineage node.');
      }
      if (finding.resultIds.length === 0) {
        throw new Error('Understanding must cite at least one analytical result.');
      }
      const noticeId = episode.evidenceIds[0];
      if (!noticeId || !finding.observationIds.includes(noticeId)) {
        throw new Error('Understanding must cite the notice that started this investigation.');
      }
      for (const resultId of finding.resultIds) {
        const result = atlas.results.find((entry) => entry.resultId === resultId);
        if (!result) throw new Error(`Analytical evidence not found: ${resultId}`);
        if (result.datasetFingerprint !== episode.provenance.datasetFingerprint) {
          throw new Error(`Analytical evidence belongs to a different dataset: ${resultId}`);
        }
      }
    },
    onFindingRecorded: (command, finding: Finding) => {
      const discoveryId = stringParameter(command, 'discoveryId');
      if (discoveryId) reasoning.recordUnderstandingFromFinding(discoveryId, finding.id);
    },
  });
  // This composition owns the targeted journey commands. Do not publish a
  // context before the corresponding discovery edit has been validated.
  const target = (command: NilCommand): string => {
    if (command.investigationId !== atlas.aggregate.sessionId || command.targetIds.length !== 1) {
      throw new Error(`NIL ${command.verb} requires exactly one target in the current investigation.`);
    }
    return command.targetIds[0]!;
  };
  const notify = (): void => { options.onContextCommitted?.(); };
  const disposeIntentBindings = [
    executor.register('QUESTION', (command) => {
      const variables = command.parameters.variables;
      if (variables !== undefined && (!Array.isArray(variables) ||
          variables.some((value) => typeof value !== 'string'))) {
        throw new Error('NIL QUESTION variables must be a string array.');
      }
      reasoning.ask({ observationId: target(command), question: stringParameter(command, 'question') ?? '' }, {
        variablesOfInterest: variables as string[] | undefined,
        currentTask: stringParameter(command, 'task') ?? undefined,
      });
    }, notify),
    executor.register('HYPOTHESISE', (command) => {
      reasoning.hypothesise({ discoveryId: target(command), hypothesis: stringParameter(command, 'hypothesis') ?? '' }, true);
    }, notify),
    executor.register('FOCUS', (command) => {
      if (command.parameters.kind !== 'discovery') throw new Error('Unsupported journey focus target.');
      reasoning.selectDiscovery(target(command));
    }, notify),
  ];
  const disposeDiscoveryBindings = bindDiscoveryNilHandlers(executor, reasoning, {
    bindIntentCommands: false,
  });

  return () => {
    for (const dispose of disposeIntentBindings.reverse()) dispose();
    disposeDiscoveryBindings();
    disposeAtlasBindings();
  };
}
