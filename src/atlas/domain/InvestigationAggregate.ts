/**
 * InvestigationAggregate — authoritative domain aggregate root encapsulating:
 * - AnalyticalState (dataset versioning, handle allocation, space projection)
 * - EvidenceLedger (append-only provenance stream, results, structures, derived history)
 * - RepresentationState (Moneta facts mapping and representation decisions)
 * - DecisionHistory (recommendation guidance and auditor decision tracking)
 * - ResearchContext (session identity and provenance timestamps)
 * - InvestigationGraph (DAG of investigation nodes and branch points)
 * - DiscoveryEpisodeStore (validated discovery lifecycle records)
 */

import { Dataset } from '../../data/Dataset.ts';
import { AnalysisHistory } from '../../data/AnalysisHistory.ts';
import type { InvestigationResumeV1 } from '../../investigation/InvestigationResume.ts';
import { canonicalDatasetIdentityHex } from '../../data/DatasetIdentity.ts';
import { canonicalJsonStringify } from '../../security/CryptoHash.ts';
import type { AnalysisResult, AtlasCoreState, ResearchEvent } from '../types.ts';
import { AnalyticalState } from './AnalyticalState.ts';
import { EvidenceLedger } from './EvidenceLedger.ts';
import { RepresentationState } from './RepresentationState.ts';
import { DecisionHistory } from './DecisionHistory.ts';
import { ResearchContext, type ResearchContextOptions } from './ResearchContext.ts';
import { InvestigationGraph, type InvestigationNode } from './InvestigationGraph.ts';
import type { InvestigationIntentTransition } from './InvestigationIntentTransition.ts';
import {
  CommittedInvestigationContextLedger,
  type CommittedInvestigationContextV2,
  type CommittedContextActivation,
  type EpistemicPurpose,
  type ContextBinding,
  checkContextCompatibility,
  canonicalizeCommittedInvestigationContext,
} from './CommittedInvestigationContext.ts';
import { canonicalizeInvestigationPerspective } from './InvestigationPerspective.ts';
import { canonicalizeInvestigationIntent } from './InvestigationIntent.ts';
import {
  type AlternativeCandidate,
  type RepresentationDecision,
  createEmbodimentForAlternative,
} from '../../moneta/representation/RepresentationDecision.ts';
import {
  computeGovernedInvestigationDigest,
  computeInvestigationDigest,
  computeSemanticInvestigationDigest,
  DiscoveryEpisodeStore,
  type DiscoveryEpisodeStoreSnapshot,
  type DiscoveryEpisode,
  type NoFeasibleRepresentationRecord,
} from '../../investigation/index.ts';
import {
  recordEmbodimentCritique as recordCritiqueHelper,
  recordHumanMeaningJudgment as recordJudgmentHelper,
  assertNotSelfLabeled,
  type EmbodimentCritiqueInputV1,
  type EmbodimentCritiqueRecordV1,
  type HumanMeaningJudgmentInputV1,
  type HumanMeaningJudgmentRecordV1,
} from '../../moneta/forma/FormaHumanFeedback.ts';
import {
  FormaKnowledgeStore,
  type FormaKnowledgeBaseV1,
  type FormaMetaphorCaseV1,
  type PromoteCaseCandidateInputV1,
} from '../../moneta/forma/FormaKnowledgeBase.ts';
import type {
  DiscoveryOutcomeLinkJudgement,
  JudgementOutcome,
} from '../../judgement/RepresentationJudgement.ts';
import { buildDatasetSignature } from '../../moneta/representation/SignatureBuilder.ts';
import {
  RepresentationSearchEngine,
  type RepresentationSearchResult,
  type SearchOptions,
} from '../../moneta/search/index.ts';
import {
  FullMonetaEngine,
  type AdaptationOptions,
  type FullMonetaSynthesisResult,
} from '../../moneta/adaptation/index.ts';
import type { ObjectivePreference } from '../../moneta/search/RepresentationObjectiveModel.ts';
import type {
  FormaCompiledSliceV1,
  SpatialPhenotype,
} from '../../moneta/forma/FormaSpatialCompiler.ts';
import type { FormaProposalSetV1 } from '../../moneta/forma/FormaSystem1Proposer.ts';
import type { System1ProposalSource } from '../../moneta/forma/FormaSystem1Proposer.ts';
import {
  compileDirectEmbodimentPlan,
  compileObligationPreservingVariants,
  recordInvestigatorCritique,
  type CritiqueKind,
  type DirectEmbodimentCompileResult,
  type AttributableCritiqueV1,
  type GovernedPhenomenonKind,
  type ObligationPreservingVariantPairV1,
} from '../../moneta/representation/DirectEmbodimentCompiler.ts';
import {
  DirectTraversalSession,
  type EstablishedDetailAuthorityV1,
} from '../../moneta/representation/DirectTraversalSession.ts';
import {
  bindAlternativeFeedback,
  discloseConjecturalElements,
  resolveCritiqueToAlternative,
  type AlternativeFeedbackBindingV1,
  type ConjecturalDisclosureResultV1,
  type CritiqueAlternativeLinkV1,
  type DirectAlternativeAdjustmentV1,
} from '../../moneta/representation/DirectFeedbackLoop.ts';
import type { ConjecturalProposalV1 } from '../../moneta/forma/ConjecturalProposal.ts';
import {
  normalizeEnvelopeToSnapshot,
  type SemanticSnapshotV1,
  type EvidenceReferenceTupleV1,
} from '../../moneta/representation/SemanticSnapshotV1.ts';
import type { SemanticEmbodimentEnvelopeV1 } from '../../moneta/representation/SemanticEmbodimentPayload.ts';
import type {
  DeviceCapabilityBudgetV1,
  SemanticObligationContractV1,
} from '../../moneta/forma/FormaResolutionBroker.ts';
import type { FormaAdmissionOptionsV1 } from '../../moneta/forma/FormaAdmission.ts';

export interface FormaInvestigationStateV1 {
  readonly schemaVersion: 1;
  /**
   * Optional for a lineage-only snapshot. Context turnover revokes the active
   * compilation, but recorded critique alternatives remain durable evidence.
   */
  readonly slice?: FormaCompiledSliceV1;
  readonly proposals?: readonly unknown[];
  readonly system1ProposalSet?: FormaProposalSetV1;
  readonly system1AdviceApplied?: boolean;
  readonly system1ProposalSource?: System1ProposalSource;
  readonly admission?: unknown;
  readonly context?: CommittedInvestigationContextV2;
  readonly directFeedbackLinks?: readonly CritiqueAlternativeLinkV1[];
  readonly directAlternativeFeedbackBindings?: readonly AlternativeFeedbackBindingV1[];
}

export interface InvestigationDigestIdentityOptions {
  /**
   * Read-only compatibility for replaying format-v1 portable archives created
   * before RF-048. New digests must never opt into this mode.
   */
  legacyImmutableDatasetSeedHash?: boolean;
  /**
   * Read-only compatibility for packages exported before RF-046. Their digest
   * used the historical schema-v1 lossy projection and carried no algorithm
   * label in the manifest.
   */
  legacyDigestSchemaV1?: boolean;
  /** Session-owned NIL outcomes are part of portable investigation semantics. */
  nilOutcomes?: readonly NoFeasibleRepresentationRecord[];
  /** Session-owned research context overrides the aggregate-local compatibility view. */
  researchContext?: import('../types.ts').ResearchContext;
  /**
   * RFC 0009 tranche 2: exact persisted evidence-receipt envelope bytes. When
   * present, the digest switches from the V2 semantic projection to the
   * governed V3 composition over the identical state; the kernelVersion
   * argument must equal the captured bundle identity or the digest throws.
   */
  evidenceReceiptBytes?: Uint8Array;
}

/**
 * RF-046/RF-048: analysis-result semantics commit the authoritative result and
 * provenance, but the embedded row-major DatasetJSON is represented by the
 * canonical scientific dataset identity. This preserves the explicit RF-048
 * invariant that lineage-only `rowIds` do not alter scientific identity while
 * still making any governed schema/row/edge content change alter the digest.
 */
function semanticAnalysisResult(result: AnalysisResult): Record<string, unknown> {
  const { dataset, ...rest } = result;
  return {
    ...rest,
    outputDatasetFingerprint: canonicalDatasetIdentityHex(dataset),
  };
}

function semanticResearchEvent(event: ResearchEvent): Record<string, unknown> {
  if (!event.result) return event as unknown as Record<string, unknown>;
  return {
    ...event,
    result: semanticAnalysisResult(event.result),
  };
}

export class InvestigationAggregate {
  readonly analytical: AnalyticalState;
  readonly ledger: EvidenceLedger;
  readonly representation: RepresentationState;
  readonly decisions: DecisionHistory;
  context: ResearchContext;
  readonly graph: InvestigationGraph;
  readonly discoveries: DiscoveryEpisodeStore;
  readonly formaKnowledge: FormaKnowledgeStore;
  readonly contextLedger: CommittedInvestigationContextLedger;
  private readonly _nodeDecisions: Map<string, RepresentationDecision> = new Map();
  private readonly embodimentCritiques: EmbodimentCritiqueRecordV1[] = [];
  private readonly humanMeaningJudgments: HumanMeaningJudgmentRecordV1[] = [];
  private readonly discoveryLinks: DiscoveryOutcomeLinkJudgement[] = [];
  private researchMode: boolean = false;
  private restoredSelectionAvailable = false;

  constructor(options: ResearchContextOptions = {}) {
    this.analytical = new AnalyticalState();
    this.ledger = new EvidenceLedger();
    this.representation = new RepresentationState();
    this.decisions = new DecisionHistory();
    this.context = new ResearchContext(options);
    this.graph = new InvestigationGraph();
    this.discoveries = new DiscoveryEpisodeStore();
    this.contextLedger = new CommittedInvestigationContextLedger();
    this.formaKnowledge = new FormaKnowledgeStore();
  }

  get sessionId(): string {
    return this.context.sessionId;
  }

  /**
   * RF-027: persist a remediation action as durable, replayable provenance in
   * the EvidenceLedger. The caller builds the {@link RemediationProvenance}
   * (via `buildRemediationProvenance`) capturing remediation → old requirements
   * → new requirements → resulting decision; this appends the ledger event so
   * the chain survives `.nemosyne` export/import.
   */
  recordRemediation(
    provenance: import('../../moneta/representation/ActionableNil.ts').RemediationProvenance
  ): void {
    this.ledger.recordRemediation(
      provenance,
      this.sessionId,
      this.analytical.datasetVersion,
      this.analytical.getFingerprint() ?? provenance.datasetFingerprint
    );
  }

  /** Clear state whose identity is bound to the dataset being replaced. */
  private _resetDatasetBoundState(): void {
    this._nodeDecisions.clear();
    this._activeFormaResult = undefined;
    this._activeDirectCompileResult = undefined;
    this._activeDirectSnapshot = undefined;
    this._activeVariantPair = undefined;
    this._activeDirectTraversal = undefined;
    this._directFeedbackLinks = [];
    this._directFeedbackBindings = [];
    this._formaState = undefined;
  }

  /** Reset all constituent sub-states on loading a new dataset. */
  loadDataset(dataset: Dataset, destroyer?: (handle: number) => void): void {
    this.restoredSelectionAvailable = false;
    this.analytical.loadDataset(dataset, destroyer);
    this.ledger.reset();
    this.decisions.reset();
    this.graph.reset();
    this.discoveries.reset();
    this._resetDatasetBoundState();

    const fp = this.analytical.getFingerprint() ?? '';
    if (fp && this.analytical.originalNullable) {
      this.ledger.registerDatasetVersion(
        { datasetVersion: this.analytical.datasetVersion, datasetFingerprint: fp },
        this.analytical.originalNullable
      );
    }
    this.ledger.appendEvent(
      {
        timestamp: this.context.now(),
        kind: 'load',
        command: { op: 'load' },
        datasetVersion: this.analytical.datasetVersion,
        datasetFingerprint: fp,
        stateHash: fp,
      },
      this.sessionId
    );

    const rootNodeId = `${this.sessionId}:v${this.analytical.datasetVersion}`;
    this.graph.addNode({
      id: rootNodeId,
      parentId: null,
      datasetVersion: this.analytical.datasetVersion,
      datasetFingerprint: fp,
      label: 'Initial Dataset',
      timestamp: this.context.now(),
    });
    this.graph.setActiveNode(rootNodeId);

    this.contextLedger.reset();
    this.contextLedger.commit(rootNodeId, {
      schemaVersion: 2,
      nodeId: rootNodeId,
      epistemicPurpose: 'CLAIM_BEARING',
      intent: {
        schemaVersion: 1,
        researchQuestion: this.context.researchQuestion,
        hypothesis: this.context.hypothesis,
      },
    });
  }

  /** Reset all constituent sub-states on loading a new typed/columnar dataset. */
  loadTypedDataset(
    handle: number,
    fingerprint: string,
    destroyer?: (handle: number) => void
  ): void {
    this.restoredSelectionAvailable = false;
    this.analytical.adoptColumnarHandle(handle, { fingerprint }, destroyer);
    this.ledger.reset();
    this.decisions.reset();
    this.graph.reset();
    this.discoveries.reset();
    this._resetDatasetBoundState();

    const fp = fingerprint || (this.analytical.getFingerprint() ?? '');
    this.ledger.appendEvent(
      {
        timestamp: this.context.now(),
        kind: 'load',
        command: { op: 'load' },
        datasetVersion: this.analytical.datasetVersion,
        datasetFingerprint: fp,
        stateHash: fp,
      },
      this.sessionId
    );

    const rootNodeId = `${this.sessionId}:v${this.analytical.datasetVersion}`;
    this.graph.addNode({
      id: rootNodeId,
      parentId: null,
      datasetVersion: this.analytical.datasetVersion,
      datasetFingerprint: fp,
      label: 'Initial Dataset (Columnar)',
      timestamp: this.context.now(),
    });
    this.graph.setActiveNode(rootNodeId);

    this.contextLedger.reset();
    this.contextLedger.commit(rootNodeId, {
      schemaVersion: 2,
      nodeId: rootNodeId,
      epistemicPurpose: 'CLAIM_BEARING',
      intent: {
        schemaVersion: 1,
        researchQuestion: this.context.researchQuestion,
        hypothesis: this.context.hypothesis,
      },
    });
  }

  /**
   * FM1: Commit an authoritative investigation context bound to an investigation node.
   */
  commitContext(nodeId: string, context: unknown): CommittedContextActivation {
    const activation = this.contextLedger.commit(nodeId, context);
    this.graph.setActiveNode(nodeId);
    this._invalidateActiveDirectCompilation();
    return activation;
  }

  /**
   * Commit a prepared discovery edit and its research meaning together.
   * Graph/episode preparation and canonical context validation precede publication.
   */
  commitIntentTransition(change: InvestigationIntentTransition): CommittedContextActivation {
    const fingerprint = this.analytical.getFingerprint();
    const episode = change.kind === 'selection'
      ? this.discoveries.get(change.discoveryId)
      : change.episode;
    if (change.kind === 'selection' && this.restoredSelectionAvailable && episode) {
      return this.selectRestoredDiscovery(episode);
    }
    if (!episode || !fingerprint || episode.provenance.datasetFingerprint !== fingerprint ||
        episode.provenance.datasetVersion !== this.analytical.datasetVersion ||
        episode.investigationId !== this.sessionId) {
      throw new Error('The investigation does not belong to the current dataset and session.');
    }
    const graph = change.kind === 'selection' ? this.graph : change.graph;
    const questions = graph.nodes.filter((node) => node.metadata?.discoveryId === episode.discoveryId &&
      node.metadata?.discoveryRole === 'question');
    const questionNode = questions[0];
    const noticeNode = graph.getNode(episode.explorationPath[0] ?? '');
    if (!noticeNode || noticeNode.datasetFingerprint !== fingerprint ||
        noticeNode.datasetVersion !== this.analytical.datasetVersion ||
        questionNode?.parentId !== noticeNode.id ||
        !graph.getIncomingEdges(questionNode.id).some((edge) => edge.source === noticeNode.id && edge.relationship === 'motivates')) {
      throw new Error('The research question has no current notice lineage.');
    }
    if (questions.length !== 1 || !questionNode || !episode.question ||
        !episode.explorationPath.includes(questionNode.id) ||
        questionNode.datasetFingerprint !== fingerprint ||
        questionNode.datasetVersion !== this.analytical.datasetVersion ||
        questionNode.metadata?.description !== episode.question ||
        (change.kind !== 'selection' && change.questionNodeId !== questionNode.id)) {
      throw new Error('The research question has no unique authoritative lineage.');
    }
    const previous = this.contextLedger.getCommitted(questionNode.id);
    if (change.kind !== 'question' && (!previous || previous.intent.researchQuestion !== episode.question ||
        previous.investigationId !== this.sessionId || previous.datasetFingerprint !== fingerprint)) {
      throw new Error('The research question has no matching committed context.');
    }
    if (change.kind === 'selection') {
      if (previous?.intent.hypothesis !== episode.hypothesis) {
        throw new Error('The selected discovery hypothesis does not match its context.');
      }
      return this.activateContext(questionNode.id);
    }
    if (change.kind === 'question' && (episode.hypothesis !== undefined || previous)) {
      throw new Error('A new discovery must start without a prior hypothesis or context.');
    }
    if (change.kind === 'hypothesis') {
      const old = this.discoveries.get(episode.discoveryId);
      const hypotheses = graph.nodes.filter((node) => node.metadata?.discoveryId === episode.discoveryId &&
        node.metadata?.discoveryRole === 'hypothesis');
      const hypothesis = hypotheses[0];
      if (!old || old.hypothesis !== undefined || old.validationStatus !== 'UNTESTED' ||
          previous?.intent.hypothesis !== undefined || !episode.hypothesis || hypotheses.length !== 1 || !hypothesis ||
          hypothesis.parentId !== questionNode.id || hypothesis.metadata?.description !== episode.hypothesis ||
          hypothesis.datasetFingerprint !== fingerprint || hypothesis.datasetVersion !== this.analytical.datasetVersion ||
          !graph.getIncomingEdges(hypothesis.id).some((edge) => edge.source === questionNode.id && edge.relationship === 'motivates') ||
          !episode.explorationPath.includes(hypothesis.id)) {
        throw new Error('The proposed hypothesis has no valid target lineage.');
      }
    }
    const publishEpisode = this.discoveries.prepareWrite(episode,
      change.kind === 'question' ? 'record' : 'replace');
    const inherited = change.kind === 'question' ? this.getActiveContext() : previous;
    const intent = {
      schemaVersion: 1 as const,
      researchQuestion: episode.question,
      hypothesis: episode.hypothesis,
      variablesOfInterest: change.kind === 'question' ? change.variablesOfInterest ?? [] : previous?.intent.variablesOfInterest,
      currentTask: change.kind === 'question' ? change.currentTask : previous?.intent.currentTask,
    };
    // Canonicalization and hashing are fallible; commit only after every
    // graph and episode validation has completed. The subsequent assignments
    // publish prepared state synchronously without invoking UI callbacks.
    const activation = this.contextLedger.commit(questionNode.id, {
      schemaVersion: 2,
      nodeId: questionNode.id,
      epistemicPurpose: inherited?.epistemicPurpose ?? 'EXPLORATORY_ABDUCTION',
      perspective: inherited?.perspective,
      investigationId: this.sessionId,
      datasetFingerprint: fingerprint,
      scopeId: inherited?.scopeId,
      runtimeGeneration: inherited?.runtimeGeneration,
      intent,
    });
    graph.setActiveNode(questionNode.id);
    this.graph.adoptPrepared(graph);
    publishEpisode();
    this._invalidateActiveDirectCompilation();
    return activation;
  }

  /**
   * FM1: Get the current active committed investigation context.
   */
  getActiveContext(): CommittedInvestigationContextV2 | undefined {
    const current = this.contextLedger.current();
    if (!current) return undefined;
    return this.contextLedger.getCommitted(current.nodeId);
  }

  /**
   * FM1: Activate an existing committed investigation node/context, aligning graph and decision state.
   */
  activateContext(nodeId: string, revision?: number): CommittedContextActivation {
    const activation = this.contextLedger.activate(nodeId, revision);
    this.graph.setActiveNode(nodeId);
    this._invalidateActiveDirectCompilation();
    const nodeDecision = this._nodeDecisions.get(nodeId);
    if (nodeDecision) {
      this.representation.activeDecision = nodeDecision;
      this.representation.activeStrategy = nodeDecision.embodiment.spatialStrategy;
    }
    return activation;
  }

  /**
   * FM1: Foreground a new perspective over the currently active investigation context,
   * returning a fresh activation epoch and updating context identity without modifying
   * analytical dataset state.
   */
  setPerspective(perspective: unknown): CommittedContextActivation {
    const active = this.getActiveContext();
    if (!active) {
      throw new Error('Cannot set perspective: no committed investigation context is active');
    }
    const canonicalPerspective = canonicalizeInvestigationPerspective(perspective);
    const updatedContext: CommittedInvestigationContextV2 = {
      ...active,
      perspective: canonicalPerspective,
    };
    const activation = this.contextLedger.commit(active.nodeId, updatedContext);
    this._invalidateActiveDirectCompilation();
    return activation;
  }

  /**
   * FM1 / DM-0: Transition the epistemic purpose (CLAIM_BEARING vs EXPLORATORY_ABDUCTION)
   * of the currently active investigation context, returning a fresh activation epoch
   * and updating context identity. Revokes pending adoptions from the previous context.
   */
  setEpistemicPurpose(purpose: EpistemicPurpose): CommittedContextActivation {
    const active = this.getActiveContext();
    if (!active) {
      throw new Error('Cannot set epistemic purpose: no committed investigation context is active');
    }
    const updatedContext: CommittedInvestigationContextV2 = {
      ...active,
      epistemicPurpose: purpose,
    };
    const activation = this.contextLedger.commit(active.nodeId, updatedContext);
    this._invalidateActiveDirectCompilation();
    return activation;
  }

  /**
   * FMA-08: Get the active committed context activation state.
   */
  getActiveActivation(): CommittedContextActivation | undefined {
    return this.contextLedger.getActiveActivation();
  }

  /**
   * FMA-08: Check whether an asynchronous result binding is compatible with the currently active context.
   */
  canAdopt(binding: ContextBinding): boolean {
    const activeActivation = this.contextLedger.getActiveActivation();
    const result = checkContextCompatibility(binding, activeActivation);
    return result.ok;
  }

  /**
   * FMA-08: Assert that an asynchronous result binding is compatible with the currently active context,
   * throwing if the context has moved or changed purpose.
   */
  assertCanAdopt(binding: ContextBinding): void {
    const activeActivation = this.contextLedger.getActiveActivation();
    const result = checkContextCompatibility(binding, activeActivation);
    if (!result.ok) {
      throw new Error(`[InvestigationAggregate] Cannot adopt result: ${result.reason}`);
    }
  }

  /**
   * FM2: Retrieve inspectable alternative candidates from the active decision.
   */
  getRepresentationAlternatives(): readonly AlternativeCandidate[] {
    return this.representation.activeDecision?.alternatives ?? [];
  }

  /**
   * FM2: Preview an alternative representation without mutating active state or graph nodes.
   */
  previewAlternative(candidateId: string): {
    embodiment: import('../../moneta/representation/RepresentationDecision.ts').DecisionEmbodiment;
    candidate: AlternativeCandidate;
  } {
    const alternatives = this.getRepresentationAlternatives();
    const candidate = alternatives.find((a) => a.candidateId === candidateId);
    if (!candidate) {
      throw new Error(
        `[InvestigationAggregate] Alternative candidate "${candidateId}" not found in active decision`
      );
    }
    const fp = this.analytical.getFingerprint() ?? '';
    const embodiment = createEmbodimentForAlternative(candidate, fp);
    return { embodiment, candidate };
  }

  /**
   * FM2: Compare the active representation decision against an alternative candidate,
   * preserving semantic correspondence anchors across representations.
   */
  compareAlternative(candidateId: string): {
    current: RepresentationDecision;
    alternative: AlternativeCandidate;
    sharedAnchors: readonly string[];
  } {
    const current = this.representation.activeDecision;
    if (!current) {
      throw new Error(
        '[InvestigationAggregate] No active representation decision to compare against'
      );
    }
    const { candidate } = this.previewAlternative(candidateId);
    return {
      current,
      alternative: candidate,
      sharedAnchors: candidate.sharedSemanticAnchors ?? [],
    };
  }

  /**
   * FM2: Branch the investigation to an eligible alternative candidate via Road Not Taken.
   * Promotes the alternative to the active representation on a newly committed child branch node
   * in the InvestigationGraph, maintaining parent-child lineage while leaving parent node state
   * and historical digests bitwise invariant. Fails closed against disqualified alternatives.
   */
  branchToAlternative(candidateId: string, intentOverride?: unknown): InvestigationNode {
    const { embodiment, candidate } = this.previewAlternative(candidateId);
    if (candidate.eligibility === 'DISQUALIFIED') {
      throw new Error(
        `[InvestigationAggregate] Cannot branch to disqualified alternative "${candidateId}": ${candidate.reason}`
      );
    }
    if (candidate.eligibility === 'ABSTAIN') {
      throw new Error(
        `[InvestigationAggregate] Cannot branch to alternative "${candidateId}": engine abstained`
      );
    }

    const parentNodeId = this.graph.activeNodeId;
    if (!parentNodeId) {
      throw new Error(
        '[InvestigationAggregate] Cannot branch: no active investigation node in graph'
      );
    }

    const currentDecision = this.representation.activeDecision;
    if (!currentDecision) {
      throw new Error('[InvestigationAggregate] Cannot branch: no active representation decision');
    }

    // Preserve parent decision in _nodeDecisions if not already recorded
    if (!this._nodeDecisions.has(parentNodeId)) {
      this._nodeDecisions.set(parentNodeId, currentDecision);
    }

    const activeContext = this.getActiveContext();

    // Validate and canonicalize intentOverride BEFORE mutating any graph state!
    let validatedIntent = activeContext?.intent;
    if (intentOverride !== undefined) {
      validatedIntent = canonicalizeInvestigationIntent(intentOverride);
    }

    const fp = this.analytical.getFingerprint() ?? '';
    const branchIndex = this.graph.nodes.filter((n) => n.parentId === parentNodeId).length + 1;
    const childNodeId = `${parentNodeId}:branch-rnt-${candidate.candidateId.toLowerCase()}-${branchIndex}`;

    const childNode: InvestigationNode = {
      id: childNodeId,
      kind: 'representation_decision',
      parentId: parentNodeId,
      datasetVersion: this.analytical.datasetVersion,
      datasetFingerprint: fp,
      label: `Road Not Taken: ${candidate.family} (${candidate.layout})`,
      timestamp: this.context.now(),
      metadata: {
        branchedFromAlternative: candidateId,
        candidateId: candidate.candidateId,
        family: candidate.family,
        layout: candidate.layout,
        score: candidate.score,
        parentDecisionId: currentDecision.id,
      },
    };

    const now = this.context.now();
    const branchedDecision: RepresentationDecision = {
      ...currentDecision,
      id: `decision_rnt_${candidate.candidateId}_${fp.slice(0, 8)}_${now}`,
      chosenCandidateId: candidate.candidateId,
      chosenFamily: candidate.family,
      chosenLayout: candidate.layout,
      representationFamily: candidate.family,
      utilityScore: candidate.score,
      decisionStatus: 'DECISIVE',
      explanation: `Branched via Road Not Taken from ${currentDecision.chosenCandidateId ?? currentDecision.representationFamily} to ${candidate.candidateId}. ${candidate.reason}`,
      embodiment,
      provenance: {
        ...currentDecision.provenance,
        generatedAt: now,
      },
    };

    // Commit graph mutations atomically only after all validations have passed
    this.graph.addNode(childNode);
    this.graph.addEdge({
      id: `edge:${parentNodeId}->${childNodeId}:branches_from`,
      source: parentNodeId,
      target: childNodeId,
      relationship: 'branches_from',
      metadata: { candidateId: candidate.candidateId },
    });
    this.graph.setActiveNode(childNodeId);

    if (activeContext) {
      const newContext: CommittedInvestigationContextV2 = {
        schemaVersion: 2,
        nodeId: childNodeId,
        epistemicPurpose: activeContext.epistemicPurpose,
        intent: validatedIntent!,
        perspective: activeContext.perspective,
        investigationId: activeContext.investigationId ?? this.sessionId,
        datasetFingerprint: fp,
      };
      this.contextLedger.commit(childNodeId, newContext);
    }

    this._nodeDecisions.set(childNodeId, branchedDecision);
    this.representation.activeDecision = branchedDecision;
    this.representation.activeStrategy = embodiment.spatialStrategy;

    this.ledger.appendEvent(
      {
        timestamp: now,
        kind: 'embodiment',
        command: {
          op: 'embodiment',
        },
        datasetVersion: this.analytical.datasetVersion,
        datasetFingerprint: fp,
        stateHash: childNodeId,
      },
      this.sessionId
    );

    return childNode;
  }

  /**
   * FM6: Records an attributable, confirmed human critique of an embodiment plan or mapping.
   * Fails closed if the critique was generated from automated or self-labeling events.
   * Does not mutate underlying scientific analytical data or dataset state.
   */
  recordEmbodimentCritique(input: EmbodimentCritiqueInputV1): EmbodimentCritiqueRecordV1 {
    assertNotSelfLabeled(
      input as unknown as {
        automated?: boolean;
        passiveClick?: boolean;
        systemDefault?: boolean;
        source?: string;
      }
    );
    const record = recordCritiqueHelper(input);
    this.embodimentCritiques.push(record);
    return record;
  }

  /**
   * FM6: Records an attributable, confirmed human meaning judgment testing recovery of intended meaning.
   * Fails closed if the judgment was generated from automated or self-labeling events.
   * Does not mutate underlying scientific analytical data or dataset state.
   */
  recordHumanMeaningJudgment(input: HumanMeaningJudgmentInputV1): HumanMeaningJudgmentRecordV1 {
    assertNotSelfLabeled(
      input as unknown as {
        automated?: boolean;
        passiveClick?: boolean;
        systemDefault?: boolean;
        source?: string;
      }
    );
    const record = recordJudgmentHelper(input);
    this.humanMeaningJudgments.push(record);
    return record;
  }

  getEmbodimentCritiques(): readonly EmbodimentCritiqueRecordV1[] {
    return Object.freeze([...this.embodimentCritiques]);
  }

  getHumanMeaningJudgments(): readonly HumanMeaningJudgmentRecordV1[] {
    return Object.freeze([...this.humanMeaningJudgments]);
  }

  /**
   * FM6: Links a validated DiscoveryEpisode to the representation that framed it.
   */
  linkDiscoveryOutcomeToRepresentation(
    discoveryId: string,
    graphId: string,
    outcome: JudgementOutcome,
    researcherId: string = 'researcher-unspecified',
    rationale?: string
  ): DiscoveryOutcomeLinkJudgement {
    const judgementId = `disc-link-v1:${this.context.now()}-${discoveryId}-${graphId}`;
    const link: DiscoveryOutcomeLinkJudgement = {
      schemaVersion: '1.0.0',
      judgementId,
      investigationId: this.context.studyId || 'investigation-default',
      researcherId,
      sequence: this.discoveryLinks.length + 1,
      recordedAt: this.context.now(),
      kind: 'DISCOVERY_OUTCOME_LINK',
      discoveryId,
      graphId,
      outcome,
      rationale,
      provenance: {
        datasetFingerprint: this.analytical.getFingerprint() ?? '',
        kernelVersion: '1.0.0',
        monetaVersion: '1.0.0',
        fitnessModelVersion: '1.0.0',
        ontologyVersion: '1.0.0',
        nilVersion: '1.0.0',
        representationGraphId: graphId,
        discoveryId,
      },
    };
    this.discoveryLinks.push(link);
    return link;
  }

  getDiscoveryOutcomeLinks(): readonly DiscoveryOutcomeLinkJudgement[] {
    return Object.freeze([...this.discoveryLinks]);
  }

  getFormaKnowledgeBase(): FormaKnowledgeBaseV1 {
    return this.formaKnowledge.toSnapshot();
  }

  promoteFormaMetaphorCase(candidate: PromoteCaseCandidateInputV1): FormaMetaphorCaseV1 {
    return this.formaKnowledge.promoteCase(candidate);
  }

  /** Resolve an explicit question in the active context's ancestry; never by text. */
  private static questionAncestor(graph: InvestigationGraph, nodeId: string): InvestigationNode | undefined {
    let node = graph.getNode(nodeId);
    const visited = new Set<string>();
    while (node && !visited.has(node.id)) {
      if (node.metadata?.discoveryRole === 'question') return node;
      visited.add(node.id);
      node = node.parentId ? graph.getNode(node.parentId) : undefined;
    }
    return undefined;
  }

  /**
   * Deliberate selection after restore, including legacy snapshots. Validate
   * the chosen discovery against the same authority as checkpoint adoption,
   * without publishing the proposed question cursor before it is validated.
   */
  private selectRestoredDiscovery(episode: DiscoveryEpisode): CommittedContextActivation {
    const question = this.graph.nodes.find(node =>
      node.metadata?.discoveryId === episode.discoveryId && node.metadata?.discoveryRole === 'question');
    const state = this.toState();
    if (!question || !state.investigationGraph || !state.originalDataset || !state.datasetFingerprint) {
      throw new Error('The selected discovery has no valid restored lineage.');
    }
    const previous = this.contextLedger.getCommitted(question.id);
    const record: InvestigationResumeV1 = {
      schemaVersion: 1, sessionId: this.sessionId, discoveryId: episode.discoveryId,
      nodeId: question.id, graphNodeId: question.id, revision: this.contextLedger.revision + 1,
      originalDatasetFingerprint: canonicalDatasetIdentityHex(state.originalDataset),
      workingDatasetFingerprint: state.datasetFingerprint, datasetVersion: state.datasetVersion,
      // Missing recorded purpose must never silently promote a claim.
      epistemicPurpose: previous?.epistemicPurpose ?? 'EXPLORATORY_ABDUCTION',
      intent: previous?.intent ?? {
        schemaVersion: 1, researchQuestion: episode.question, hypothesis: episode.hypothesis,
      },
      scopeId: previous?.scopeId, perspective: previous?.perspective,
    };
    const proposed = {
      ...state,
      investigationGraph: { ...state.investigationGraph, activeNodeId: question.id },
    };
    const context = InvestigationAggregate.validateResume(proposed, record, this.sessionId);
    if (previous && previous.investigationId === this.sessionId &&
        previous.datasetFingerprint === context.datasetFingerprint) {
      return this.activateContext(question.id);
    }
    return this.commitContext(question.id, context);
  }

  /** Validate only persisted meaning, using the repository's canonical dataset identity. */
  static validateResume(state: AtlasCoreState, record: InvestigationResumeV1, sessionId?: string): CommittedInvestigationContextV2 {
    const refuse = (): never => { throw new Error('Invalid local investigation resume: selection or dataset lineage mismatch'); };
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        record.schemaVersion !== 1 || !sessionId || record.sessionId !== sessionId ||
        !Number.isSafeInteger(record.revision) || record.revision <= 0 || record.revision >= Number.MAX_SAFE_INTEGER ||
        !Number.isSafeInteger(record.datasetVersion) || record.datasetVersion < 1 ||
        state.datasetVersion !== record.datasetVersion || !state.originalDataset ||
        !state.currentDataset || state.datasetFingerprint !== record.workingDatasetFingerprint ||
        canonicalDatasetIdentityHex(state.originalDataset) !== record.originalDatasetFingerprint ||
        canonicalDatasetIdentityHex(state.currentDataset) !== record.workingDatasetFingerprint ||
        !state.investigationGraph || !state.discoveryEpisodes ||
        Object.keys(record).some((key) => ![
          'schemaVersion', 'sessionId', 'discoveryId', 'nodeId', 'graphNodeId', 'revision',
          'originalDatasetFingerprint', 'workingDatasetFingerprint', 'datasetVersion',
          'scopeId', 'intent', 'epistemicPurpose', 'perspective',
        ].includes(key))) refuse();
    const graph = InvestigationGraph.fromJSON(state.investigationGraph!);
    const discoveries = new DiscoveryEpisodeStore();
    discoveries.restore(state.discoveryEpisodes!);
    const episode = discoveries.get(record.discoveryId);
    const question = InvestigationAggregate.questionAncestor(graph, record.nodeId);
    const selected = graph.getNode(record.nodeId);
    const graphNode = graph.getNode(record.graphNodeId);
    if (!episode || episode.investigationId !== sessionId || !question || !selected ||
        question.metadata?.discoveryId !== record.discoveryId ||
        !graphNode || graph.activeNodeId !== record.graphNodeId ||
        graph.nodes.filter(node => node.metadata?.discoveryRole === 'question' &&
          node.metadata?.discoveryId === record.discoveryId).length !== 1 ||
        !episode.explorationPath.includes(question.id) ||
        question.metadata?.description !== episode.question ||
        question.datasetFingerprint !== episode.provenance.datasetFingerprint ||
        question.datasetVersion !== episode.provenance.datasetVersion) return refuse();
    const notice = graph.getNode(episode.explorationPath[0] ?? '');
    if (!notice || question.parentId !== notice.id ||
        notice.datasetFingerprint !== question.datasetFingerprint ||
        notice.datasetVersion !== question.datasetVersion ||
        !graph.getIncomingEdges(question.id).some(edge => edge.source === notice.id && edge.relationship === 'motivates')) return refuse();

    const hypotheses = graph.nodes.filter(node => node.metadata?.discoveryRole === 'hypothesis' &&
      node.metadata?.discoveryId === episode.discoveryId);
    if (episode.hypothesis === undefined ? hypotheses.length !== 0 :
        hypotheses.length !== 1 || hypotheses[0].parentId !== question.id ||
        hypotheses[0].metadata?.description !== episode.hypothesis ||
        hypotheses[0].datasetFingerprint !== question.datasetFingerprint ||
        hypotheses[0].datasetVersion !== question.datasetVersion ||
        !episode.explorationPath.includes(hypotheses[0].id) ||
        !graph.getIncomingEdges(hypotheses[0].id).some(edge => edge.source === question.id && edge.relationship === 'motivates')) refuse();

    const activeQuestion = InvestigationAggregate.questionAncestor(graph, graphNode.id);
    if (activeQuestion && activeQuestion.id !== question.id) refuse();
    // The graph cursor tracks new version nodes, while redo/undo/seek can
    // change the working fingerprint without producing a new graph node.
    if (!activeQuestion && (graphNode.kind !== 'dataset_version' ||
        graphNode.id !== `${sessionId}:v${record.datasetVersion}` ||
        graphNode.datasetVersion !== record.datasetVersion)) return refuse();

    const { eventLedger, analysisResults } = state;
    const baseline = eventLedger[0];
    if (!baseline || baseline.kind !== 'load' || baseline.sessionId !== sessionId ||
        !Number.isSafeInteger(baseline.datasetVersion) || baseline.datasetVersion < 1 ||
        baseline.datasetVersion > record.datasetVersion ||
        baseline.datasetFingerprint !== record.originalDatasetFingerprint ||
        graph.getNode(`${sessionId}:v${baseline.datasetVersion}`)?.datasetFingerprint !== record.originalDatasetFingerprint) return refuse();

    const resultById = new Map(analysisResults.map(result => [result.resultId, result]));
    if (resultById.size !== analysisResults.length) return refuse();
    const seenResults = new Set<string>();
    // Reuse the real history cursor law, including redo-branch truncation,
    // bounded frames and clamped seek. No analytical operation is executed
    // here and the persisted, cached analysisHistory is never trusted.
    const history = new AnalysisHistory();
    let version = baseline.datasetVersion;
    let fingerprint = record.originalDatasetFingerprint;
    let noticeValidated = false;

    for (const event of eventLedger.slice(1)) {
      if (event.kind === 'load') return refuse();
      if ((event.kind === 'analysis' && event.result) || event.kind === 'reset') {
        const nextVersion = version + 1;
        const node = graph.getNode(`${sessionId}:v${nextVersion}`);
        const op = node?.parentId ? graph.getNode(node.parentId) : undefined;
        if (event.sessionId !== sessionId || event.datasetVersion !== nextVersion ||
            !node || !op || node.datasetVersion !== nextVersion || op.datasetVersion !== nextVersion ||
            node.datasetFingerprint !== event.datasetFingerprint || op.datasetFingerprint !== event.datasetFingerprint ||
            op.parentId !== `${sessionId}:v${version}` ||
            !graph.getIncomingEdges(node.id).some(edge => edge.source === op.id && edge.relationship === 'produces') ||
            !graph.getIncomingEdges(op.id).some(edge => edge.source === op.parentId && edge.relationship === 'motivates')) return refuse();

        if (event.kind === 'analysis' && event.result) {
          const result = resultById.get(event.result.resultId);
          if (!result || seenResults.has(result.resultId) || result.datasetVersion !== nextVersion ||
              result.spec.datasetVersion !== version || result.spec.datasetFingerprint !== fingerprint ||
              op.id !== `${sessionId}:${result.resultId}` || op.operation !== result.spec.operation.op ||
              result.datasetFingerprint !== event.datasetFingerprint ||
              event.result.datasetFingerprint !== result.datasetFingerprint ||
              canonicalDatasetIdentityHex(result.dataset) !== result.datasetFingerprint ||
              canonicalDatasetIdentityHex(event.result.dataset) !== result.datasetFingerprint ||
              canonicalJsonStringify(event.result.spec) !== canonicalJsonStringify(result.spec) ||
              canonicalJsonStringify(event.command) !== canonicalJsonStringify(result.spec)) return refuse();
          seenResults.add(result.resultId);
          history.pushReference(result.spec.label ?? result.spec.operation.op,
            { datasetVersion: version, datasetFingerprint: fingerprint },
            { datasetVersion: nextVersion, datasetFingerprint: result.datasetFingerprint });
        } else {
          if (op.operation !== 'reset' || event.datasetFingerprint !== record.originalDatasetFingerprint ||
              !('op' in event.command) || event.command.op !== 'reset') return refuse();
          history.pushReference('reset',
            { datasetVersion: version, datasetFingerprint: fingerprint },
            { datasetVersion: nextVersion, datasetFingerprint: event.datasetFingerprint });
        }
        version = nextVersion;
        fingerprint = event.datasetFingerprint;
      } else if (event.kind === 'undo' || event.kind === 'redo' || event.kind === 'seek') {
        if (event.sessionId !== sessionId || event.datasetVersion !== version ||
            !('op' in event.command) || event.command.op !== event.kind) return refuse();
        const index = 'index' in event.command ? event.command.index : undefined;
        const target = event.kind === 'undo' ? history.moveUndoReference()
          : event.kind === 'redo' ? history.moveRedoReference()
          : typeof index === 'number' && Number.isSafeInteger(index) ? history.moveSeekReference(index) : null;
        if (!target || event.datasetFingerprint !== target.datasetFingerprint) return refuse();
        fingerprint = target.datasetFingerprint;
      } else if (event.kind === 'observation' && event.observationEntity?.id === notice.id) {
        // A question can be authored after undo/seek at a newer logical
        // version but an older content fingerprint. Validate against the
        // actual notice event's position, not the latest graph node label.
        if (noticeValidated || event.sessionId !== sessionId ||
            event.datasetVersion !== version || event.datasetFingerprint !== fingerprint ||
            notice.datasetVersion !== version || notice.datasetFingerprint !== fingerprint ||
            event.observationEntity.datasetVersion !== version ||
            event.observationEntity.datasetFingerprint !== fingerprint ||
            event.observationEntity.notes !== episode.notice) return refuse();
        noticeValidated = true;
      }
    }
    if (!noticeValidated || seenResults.size !== analysisResults.length ||
        version !== record.datasetVersion || fingerprint !== record.workingDatasetFingerprint) return refuse();

    const context = canonicalizeCommittedInvestigationContext({
      schemaVersion: 2,
      nodeId: record.nodeId,
      investigationId: record.sessionId,
      datasetFingerprint: record.workingDatasetFingerprint,
      scopeId: record.scopeId,
      intent: record.intent,
      epistemicPurpose: record.epistemicPurpose,
      perspective: record.perspective,
    });
    if (context.intent.researchQuestion !== episode.question ||
        context.intent.hypothesis !== episode.hypothesis ||
        canonicalJsonStringify(context.intent) !== canonicalJsonStringify(record.intent) ||
        (context.perspective ? canonicalJsonStringify(context.perspective) : undefined) !==
          (record.perspective ? canonicalJsonStringify(record.perspective) : undefined) ||
        context.scopeId !== record.scopeId) refuse();
    return context;
  }

  /** Capture durable checkpoint meaning; context activation stays process-local. */
  captureResume(state = this.toState()): InvestigationResumeV1 | null {
    const active = this.getActiveContext();
    const activation = this.getActiveActivation();
    const question = active && InvestigationAggregate.questionAncestor(this.graph, active.nodeId);
    if (!active || !activation || !question || typeof question.metadata?.discoveryId !== 'string') return null;
    if (!state.originalDataset || !state.currentDataset || !state.datasetFingerprint || !this.graph.activeNodeId) return null;
    const record: InvestigationResumeV1 = {
      schemaVersion: 1,
      sessionId: this.sessionId,
      discoveryId: question.metadata.discoveryId,
      nodeId: active.nodeId,
      graphNodeId: this.graph.activeNodeId,
      revision: activation.revision,
      originalDatasetFingerprint: canonicalDatasetIdentityHex(state.originalDataset),
      workingDatasetFingerprint: state.datasetFingerprint,
      datasetVersion: state.datasetVersion,
      scopeId: active.scopeId,
      intent: active.intent,
      epistemicPurpose: active.epistemicPurpose,
      perspective: active.perspective,
    };
    InvestigationAggregate.validateResume(state, record, this.sessionId);
    return structuredClone(record);
  }

  restoreResume(record: InvestigationResumeV1): CommittedContextActivation {
    const context = InvestigationAggregate.validateResume(this.toState(), record, this.sessionId);
    const activation = this.contextLedger.restore(record.nodeId, context, record.revision);
    this._invalidateActiveDirectCompilation();
    const previous = this.context;
    this.context = new ResearchContext({
      sessionId: previous.sessionId, now: () => previous.now(), studyId: previous.studyId,
      observerMode: previous.observerMode, researchQuestion: context.intent.researchQuestion,
      hypothesis: context.intent.hypothesis, currentTask: context.intent.currentTask,
      variablesOfInterest: context.intent.variablesOfInterest ? [...context.intent.variablesOfInterest] : undefined,
    });
    return activation;
  }

  /** Export the serialisable state snapshot of the aggregate. */

  toState(): AtlasCoreState {
    const space = this.analytical.getDatasetSpace();
    return {
      datasetVersion: this.analytical.datasetVersion,
      datasetFingerprint: this.analytical.getFingerprint(),
      originalDataset: this.analytical.originalNullable?.toJSON?.() ?? null,
      currentDataset: this.analytical.currentNullable?.toJSON?.() ?? null,
      datasetSpace: space?.toJSON() ?? null,
      analysisResults: this.ledger.materializedResults(),
      eventLedger: this.ledger.materializedLedger(),
      analysisHistory: this.ledger.getAnalysisHistory(this.analytical.originalNullable).toJSON(),
      activeRecommendation: this.decisions.activeRecommendation,
      decisionHistory: this.decisions.history.slice(),
      structures: this.ledger.structures.slice(),
      observations: this.ledger.observations.slice(),
      findings: this.ledger.findings.slice(),
      annotations: this.ledger.annotations.slice(),
      investigationGraph: this.graph.toJSON(),
      representationDecision: this.representation.activeDecision,
      discoveryEpisodes: this.discoveries.toJSON(),
      researchContext: {
        studyId: this.context.studyId,
        researchQuestion: this.context.researchQuestion,
        hypothesis: this.context.hypothesis,
        ...(this.context.variablesOfInterest
          ? { variablesOfInterest: [...this.context.variablesOfInterest] }
          : {}),
        ...(this.context.currentTask ? { currentTask: this.context.currentTask } : {}),
        ...(this.context.observerMode !== undefined
          ? { observerMode: this.context.observerMode }
          : {}),
      },
    };
  }

  /** Reconstitute aggregate state from a persisted snapshot. */
  restoreState(state: AtlasCoreState, destroyer?: (handle: number) => void, resume?: InvestigationResumeV1, sessionId?: string): void {
    // Validate discovery state before mutating the live aggregate. Older session
    // snapshots legitimately omit this field and restore to an empty store.
    const validatedDiscoveries = new DiscoveryEpisodeStore();
    const discoverySnapshot: DiscoveryEpisodeStoreSnapshot | undefined = state.discoveryEpisodes;
    if (discoverySnapshot) validatedDiscoveries.restore(discoverySnapshot);

    const original = state.originalDataset ? Dataset.fromJSON(state.originalDataset) : null;
    const current = state.currentDataset
      ? Dataset.fromJSON(state.currentDataset)
      : (original?.clone?.() ?? null);
    const version = state.datasetVersion ?? 0;
    const validatedGraph = state.investigationGraph?.nodes?.length
      ? InvestigationGraph.fromJSON(state.investigationGraph) : null;
    if (resume !== undefined) InvestigationAggregate.validateResume(state, resume, sessionId ?? resume?.sessionId);
    this.contextLedger.reset();
    this._resetDatasetBoundState();

    this.analytical.restore(original, current, version, destroyer);
    this.ledger.restore(
      state.analysisResults ?? [],
      state.eventLedger ?? [],
      state.structures,
      state.observations,
      state.findings,
      state.annotations
    );
    // RF-035B2B: persisted results repopulate their own full version entries,
    // but a valid schema-v2 snapshot may contain zero results. Re-register the
    // restored original as the borrowed baseline so the first subsequently
    // verified row-view mutation has a source without allocating another row
    // snapshot. Fingerprint fallback handles reset/seek versions of this same
    // canonical content while logical version identity remains distinct.
    const loadEvent = (state.eventLedger ?? []).find(
      (event) => event.kind === 'load' && Boolean(event.datasetFingerprint)
    );
    const baselineFingerprint =
      loadEvent?.datasetFingerprint ??
      ((state.analysisResults?.length ?? 0) === 0 ? state.datasetFingerprint : null);
    if (original && baselineFingerprint) {
      this.ledger.registerDatasetVersion(
        {
          datasetVersion: loadEvent?.datasetVersion ?? 1,
          datasetFingerprint: baselineFingerprint,
        },
        original
      );
    }
    this.decisions.restore(state.activeRecommendation ?? null, state.decisionHistory ?? []);

    if (validatedGraph) {
      this.graph.reset();
      for (const node of validatedGraph.nodes) {
        this.graph.addNode(node);
      }
      for (const edge of validatedGraph.edges) {
        this.graph.addEdge(edge);
      }
      if (validatedGraph.activeNodeId) {
        this.graph.setActiveNode(validatedGraph.activeNodeId);
      }
    } else if (current) {
      this.graph.reset();
      const fp = this.analytical.getFingerprint() ?? '';
      this.graph.addNode({
        id: `${this.sessionId}:v${version}`,
        parentId: null,
        datasetVersion: version,
        datasetFingerprint: fp,
        label: 'Restored Dataset',
        timestamp: this.context.now(),
      });
    } else {
      this.graph.reset();
    }

    this.representation.restoreDecision(state.representationDecision ?? null);

    if (discoverySnapshot) {
      this.discoveries.restore(validatedDiscoveries.toJSON());
    } else {
      this.discoveries.reset();
    }

    if (state.researchContext || resume || sessionId) {
      const prevContext = this.context;
      this.context = new ResearchContext({
        sessionId: resume?.sessionId ?? sessionId ?? this.sessionId,
        now: () => prevContext.now(),
        studyId: state.researchContext?.studyId,
        researchQuestion: state.researchContext?.researchQuestion,
        hypothesis: state.researchContext?.hypothesis,
        variablesOfInterest: state.researchContext?.variablesOfInterest,
        currentTask: state.researchContext?.currentTask,
        observerMode: state.researchContext?.observerMode,
      });
    }
    this.restoredSelectionAvailable = true;
    if (resume !== undefined) this.restoreResume(resume);
  }

  /** Compute the canonical cryptographic digest representing this aggregate's semantic state. */
  async computeDigest(
    kernelVersion = 'unknown',
    identityOptions: InvestigationDigestIdentityOptions = {}
  ): Promise<string> {
    if (
      identityOptions.evidenceReceiptBytes !== undefined &&
      identityOptions.legacyDigestSchemaV1
    ) {
      throw new Error(
        'Governed evidence digests cannot be composed with the legacy schema-v1 lossy projection'
      );
    }
    const fp = this.analytical.getFingerprint() ?? '';
    const originalDataset = this.analytical.originalNullable;
    const originalFp = originalDataset
      ? String(
          identityOptions.legacyImmutableDatasetSeedHash
            ? originalDataset.seedHash
            : originalDataset.fingerprint
        )
      : fp;

    if (identityOptions.legacyDigestSchemaV1) {
      const commandStream = this.ledger.ledger.map((evt) => ({
        op: evt.command ? ('op' in evt.command ? evt.command.op : evt.kind) : evt.kind,
        datasetVersion: evt.datasetVersion,
        datasetFingerprint: evt.datasetFingerprint,
      }));

      const repDecision = this.representation.activeDecision;
      const repStrategy = this.representation.activeStrategy;
      const repDecisionPayload = repDecision
        ? {
            strategyId: `strategy_${repDecision.chosenCandidateId}`,
            representationFamily: repDecision.chosenFamily,
            candidateId: repDecision.chosenCandidateId,
            layout: repDecision.chosenLayout,
            utilityScore: repDecision.utilityScore,
            decisionStatus: repDecision.decisionStatus,
            decisionMargin: repDecision.decisionMargin,
            fitnessModelVersion: repDecision.fitnessModelVersion,
            fitnessModelArtifactHash: repDecision.fitnessModelArtifactHash ?? null,
            explanation: repDecision.explanation,
            preserves: repDecision.preserves,
            loses: repDecision.loses,
            runnerUp: repDecision.runnerUp
              ? {
                  candidateId: repDecision.runnerUp.candidateId,
                  family: repDecision.runnerUp.family,
                  layout: repDecision.runnerUp.layout,
                  score: repDecision.runnerUp.score,
                }
              : null,
            rankedAlternatives: (repDecision.rankedCandidates ?? []).slice(1).map((r) => ({
              candidateId: r.candidateId,
              family: r.family,
              layout: r.layout,
              score: r.score,
              disqualified: r.disqualified,
            })),
          }
        : repStrategy
          ? {
              strategyId: repStrategy.id,
              worldType: repStrategy.worldType,
              layout: repStrategy.macroLayout.layout,
              geometry: repStrategy.datumEncoding.geometry,
            }
          : undefined;

      return computeInvestigationDigest({
        schemaVersion: 1,
        datasetFingerprint: fp,
        kernelVersion,
        immutableDatasetFingerprint: originalFp,
        commandStream,
        analyticalState: {
          datasetVersion: this.analytical.datasetVersion,
          datasetFingerprint: fp,
          rowCount: this.analytical.currentNullable?.rowCount ?? 0,
          columnCount: this.analytical.currentNullable?.columns?.length ?? 0,
        },
        evidenceLedger: {
          resultsCount: this.ledger.results.length,
          eventsCount: this.ledger.ledger.length,
          observationCount: this.ledger.observations.length,
          findingCount: this.ledger.findings.length,
          annotationCount: this.ledger.annotations.length,
          findings: this.ledger.findings.map((f) => ({
            id: f.id,
            title: f.title,
            confidence: f.confidence,
          })),
          observations: this.ledger.observations.map((o) => ({ id: o.id, notes: o.notes })),
        },
        discoveryEpisodes: this.discoveries.all(),
        representationDecision: repDecisionPayload,
        researchContext: {
          studyId: this.context.studyId,
          researchQuestion: this.context.researchQuestion,
          hypothesis: this.context.hypothesis,
          ...(this.context.variablesOfInterest
            ? { variablesOfInterest: [...this.context.variablesOfInterest] }
            : {}),
          ...(this.context.currentTask ? { currentTask: this.context.currentTask } : {}),
          ...(this.context.observerMode !== undefined
            ? { observerMode: this.context.observerMode }
            : {}),
        },
      });
    }

    const researchContext = identityOptions.researchContext ?? {
      studyId: this.context.studyId,
      researchQuestion: this.context.researchQuestion,
      hypothesis: this.context.hypothesis,
      ...(this.context.variablesOfInterest
        ? { variablesOfInterest: [...this.context.variablesOfInterest] }
        : {}),
      ...(this.context.currentTask ? { currentTask: this.context.currentTask } : {}),
      ...(this.context.observerMode !== undefined
        ? { observerMode: this.context.observerMode }
        : {}),
    };

    // RFC 0009: the governed V3 composition must commit exactly the semantic
    // state the V2 projection commits, plus the verbatim evidence envelope.
    const semanticState = {
      datasetFingerprint: fp,
      immutableDatasetFingerprint: originalFp,
      kernelVersion,
      analyticalState: {
        datasetVersion: this.analytical.datasetVersion,
        datasetFingerprint: fp,
        rowCount: this.analytical.currentNullable?.rowCount ?? 0,
        columnCount: this.analytical.currentNullable?.columns?.length ?? 0,
      },
      eventLedger: this.ledger.ledger.map(semanticResearchEvent),
      analysisResults: this.ledger.results.map(semanticAnalysisResult),
      structures: this.ledger.structures,
      observations: this.ledger.observations,
      findings: this.ledger.findings,
      annotations: this.ledger.annotations,
      // A full RepresentationDecision is persisted as representation.json and
      // replayed authoritatively. A strategy-only transient is not portable and
      // is therefore intentionally excluded from v2 rather than overclaiming.
      representationState: this.representation.activeDecision ?? undefined,
      discoveryEpisodes: this.discoveries.all(),
      nilOutcomes: identityOptions.nilOutcomes,
      researchContext,
    };

    if (identityOptions.evidenceReceiptBytes !== undefined) {
      return computeGovernedInvestigationDigest(
        semanticState,
        identityOptions.evidenceReceiptBytes
      );
    }
    return computeSemanticInvestigationDigest(semanticState);
  }

  /**
   * FM7: Executes multi-objective search & synthesis for representations.
   * Pure inquiry; does not mutate analytical state, dataset fingerprint, or graph.
   */
  searchRepresentations(options?: SearchOptions): RepresentationSearchResult {
    const ds = this.analytical.current;
    const signature = buildDatasetSignature(ds);
    return RepresentationSearchEngine.search(signature, {
      ...options,
      context: this.getActiveContext(),
    });
  }

  /**
   * FM8: Sets or unsets Research Mode for the investigation.
   * Freezes knowledge stores and adaptive state for deterministic replay.
   */
  setResearchMode(enabled: boolean): void {
    this.researchMode = enabled;
    if (enabled && !this.formaKnowledge.isStoreFrozen) {
      this.formaKnowledge.freeze();
    }
  }

  /**
   * FM8: Returns true if Research Mode is active.
   */
  isResearchMode(): boolean {
    return this.researchMode;
  }

  private _activeFormaResult?: FullMonetaSynthesisResult;
  private _activeDirectCompileResult?: DirectEmbodimentCompileResult;
  private _activeDirectSnapshot?: SemanticSnapshotV1;
  private _activeVariantPair?: ObligationPreservingVariantPairV1;
  private _activeDirectTraversal?: DirectTraversalSession;
  private _directFeedbackLinks: CritiqueAlternativeLinkV1[] = [];
  private _directFeedbackBindings: AlternativeFeedbackBindingV1[] = [];
  private _formaState?: FormaInvestigationStateV1;

  private _invalidateActiveDirectCompilation(): void {
    this._activeDirectCompileResult = undefined;
    this._activeDirectSnapshot = undefined;
    this._activeVariantPair = undefined;
    this._activeDirectTraversal = undefined;
  }

  /**
   * DSE1: Executes direct deterministic representation compilation.
   * Compiles bounded spatial overview and reverse explanation without neural overhead or population search.
   */
  compileDirectEmbodiment(options?: {
    readonly snapshot?: SemanticSnapshotV1;
    readonly analyticalEvidence?: {
      readonly envelope: SemanticEmbodimentEnvelopeV1;
      readonly evidenceReferences: readonly EvidenceReferenceTupleV1[];
    };
    readonly budget?: DeviceCapabilityBudgetV1;
    readonly obligations?: SemanticObligationContractV1;
    readonly admissionOptions?: FormaAdmissionOptionsV1;
    readonly phenotype?: SpatialPhenotype;
    readonly critiqueFeedback?: readonly AttributableCritiqueV1[];
  }, binding?: ContextBinding): DirectEmbodimentCompileResult {
    let snapshot = options?.snapshot;
    if (!snapshot && options?.analyticalEvidence) {
      snapshot = normalizeEnvelopeToSnapshot(
        options.analyticalEvidence.envelope,
        options.analyticalEvidence.evidenceReferences
      );
    }
    if (!snapshot) {
      throw new Error(
        '[InvestigationAggregate] Direct compilation refused: analytical evidence is unavailable or ungrounded'
      );
    }

    const context = this.getActiveContext();
    if (!context) {
      throw new Error(
        '[InvestigationAggregate] Direct compilation refused: committed investigation context is strictly required'
      );
    }

    const ds = this.analytical.current;
    const result = compileDirectEmbodimentPlan({
      datasetFingerprint: ds.fingerprint,
      snapshot,
      context,
      budget: options?.budget,
      obligations: options?.obligations,
      admissionOptions: options?.admissionOptions,
      phenotype: options?.phenotype,
      critiqueFeedback: options?.critiqueFeedback,
      researchMode: this.researchMode,
    });
    if (binding) this.assertCanAdopt(binding);
    this._activeDirectCompileResult = result;
    this._activeDirectSnapshot = snapshot;
    this._activeVariantPair = undefined;
    this._activeDirectTraversal = undefined;
    this._activeFormaResult = undefined;
    this._formaState = undefined;
    return result;
  }

  getActiveDirectCompileResult(): DirectEmbodimentCompileResult | undefined {
    return this._activeDirectCompileResult;
  }

  getActiveDirectSnapshot(): SemanticSnapshotV1 | undefined {
    return this._activeDirectSnapshot;
  }

  /**
   * DSE2: Compiles desktop and constrained budget variants of the active
   * evidence, admitting the pair only when mandatory obligations survive in
   * both. The desktop result becomes the active direct compilation.
   */
  compileObligationPreservingVariants(options?: {
    readonly snapshot?: SemanticSnapshotV1;
    readonly analyticalEvidence?: {
      readonly envelope: SemanticEmbodimentEnvelopeV1;
      readonly evidenceReferences: readonly EvidenceReferenceTupleV1[];
    };
    readonly desktopBudget?: DeviceCapabilityBudgetV1;
    readonly constrainedBudget?: DeviceCapabilityBudgetV1;
    readonly obligations?: SemanticObligationContractV1;
    readonly admissionOptions?: FormaAdmissionOptionsV1;
    readonly phenotype?: SpatialPhenotype;
    readonly critiqueFeedback?: readonly AttributableCritiqueV1[];
  }): ObligationPreservingVariantPairV1 {
    let snapshot = options?.snapshot;
    if (!snapshot && options?.analyticalEvidence) {
      snapshot = normalizeEnvelopeToSnapshot(
        options.analyticalEvidence.envelope,
        options.analyticalEvidence.evidenceReferences
      );
    }
    if (!snapshot) {
      throw new Error(
        '[InvestigationAggregate] Variant compilation refused: analytical evidence is unavailable or ungrounded'
      );
    }

    const context = this.getActiveContext();
    if (!context) {
      throw new Error(
        '[InvestigationAggregate] Variant compilation refused: committed investigation context is strictly required'
      );
    }

    const ds = this.analytical.current;
    const pair = compileObligationPreservingVariants({
      datasetFingerprint: ds.fingerprint,
      snapshot,
      context,
      desktopBudget: options?.desktopBudget,
      constrainedBudget: options?.constrainedBudget,
      obligations: options?.obligations,
      admissionOptions: options?.admissionOptions,
      phenotype: options?.phenotype,
      critiqueFeedback: options?.critiqueFeedback,
      researchMode: this.researchMode,
    });
    this._activeVariantPair = pair;
    this._activeDirectCompileResult = pair.desktop;
    this._activeDirectSnapshot = snapshot;
    this._activeDirectTraversal = undefined;
    this._activeFormaResult = undefined;
    this._formaState = undefined;
    return pair;
  }

  getActiveVariantPair(): ObligationPreservingVariantPairV1 | undefined {
    return this._activeVariantPair;
  }

  /**
   * DSE2: Opens a reversible traversal session over the active direct
   * compilation. Detail authority is caller-established via governed builders;
   * the session binds to it explicitly and the analytical runtime refuses
   * closed when it is absent.
   */
  openDirectTraversal(
    planElementId: string,
    phenomenon: GovernedPhenomenonKind,
    detailAuthority: EstablishedDetailAuthorityV1
  ): DirectTraversalSession {
    const compilation = this._activeDirectCompileResult;
    if (!compilation) {
      throw new Error(
        '[InvestigationAggregate] Direct traversal refused: no active direct compilation'
      );
    }
    // DSE3: the session enforces the active investigation purpose; without a
    // committed context the session default (CLAIM_BEARING) applies.
    const outcome = DirectTraversalSession.open(
      compilation,
      planElementId,
      phenomenon,
      detailAuthority,
      {
        epistemicPurpose: this.getActiveContext()?.epistemicPurpose,
      }
    );
    if (outcome.status === 'REFUSED') {
      throw new Error(`[InvestigationAggregate] Direct traversal refused: ${outcome.message}`);
    }
    this._activeDirectTraversal = outcome.value;
    return outcome.value;
  }

  getActiveDirectTraversal(): DirectTraversalSession | undefined {
    return this._activeDirectTraversal;
  }

  /**
   * FM1/FM2 product integration: records an attributable investigator critique
   * against an element of the active direct compilation and recompiles so the
   * critique lands in the compilation ledger that
   * `resolveDirectAlternativeFromCritique` resolves from. The recompile carries
   * the same snapshot and a caller-selected budget (default desktop expansive).
   */
  recordDirectLedgerCritique(input: {
    readonly investigatorId: string;
    readonly targetElementId: string;
    readonly targetPhenomenon: GovernedPhenomenonKind;
    readonly critiqueKind: CritiqueKind;
    readonly note: string;
    readonly budget?: DeviceCapabilityBudgetV1;
  }): {
    readonly critique: AttributableCritiqueV1;
    readonly compilation: DirectEmbodimentCompileResult;
  } {
    const compilation = this._activeDirectCompileResult;
    if (!compilation) {
      throw new Error(
        '[InvestigationAggregate] Direct critique refused: no active direct compilation'
      );
    }
    const snapshot = this._activeDirectSnapshot;
    if (!snapshot) {
      throw new Error(
        '[InvestigationAggregate] Direct critique refused: active compilation snapshot is unavailable'
      );
    }
    const context = this.getActiveContext();
    if (!context) {
      throw new Error(
        '[InvestigationAggregate] Direct critique refused: committed investigation context is strictly required'
      );
    }
    const target = compilation.plan.elements.find((e) => e.id === input.targetElementId);
    if (!target) {
      throw new Error(
        `[InvestigationAggregate] Direct critique refused: target '${input.targetElementId}' is not an element of the active compilation`
      );
    }

    const ds = this.analytical.current;
    const critique = recordInvestigatorCritique({
      investigatorId: input.investigatorId,
      targetElementId: input.targetElementId,
      targetPhenomenon: input.targetPhenomenon,
      critiqueKind: input.critiqueKind,
      note: input.note,
      contextId: context.nodeId,
    });
    const recompiled = compileDirectEmbodimentPlan({
      datasetFingerprint: ds.fingerprint,
      snapshot,
      context,
      budget: input.budget,
      critiqueFeedback: [...compilation.critiqueLedger, critique],
      researchMode: this.researchMode,
    });
    this._activeDirectCompileResult = recompiled;
    this._activeDirectTraversal = undefined;
    return { critique, compilation: recompiled };
  }

  /**
   * DSE3: Visible disclosure of conjectural plan elements on the active
   * direct compilation, joined to the admitted proposals. Purpose defaults to
   * the active investigation context.
   */
  discloseDirectConjectural(
    proposals: readonly ConjecturalProposalV1[],
    admittedUnder?: EpistemicPurpose
  ): ConjecturalDisclosureResultV1 {
    const compilation = this._activeDirectCompileResult;
    if (!compilation) {
      throw new Error('[InvestigationAggregate] Disclosure refused: no active direct compilation');
    }
    const context = this.getActiveContext();
    const purpose = admittedUnder ?? context?.epistemicPurpose ?? 'CLAIM_BEARING';
    return discloseConjecturalElements(compilation, proposals, purpose);
  }

  /**
   * DSE3: Resolves an attributable critique on the active direct compilation
   * to a recompiled Road Not Taken alternative. The link is recorded as
   * investigation lineage; the active compilation is not switched silently.
   */
  resolveDirectAlternativeFromCritique(
    critiqueId: string,
    adjustment?: DirectAlternativeAdjustmentV1
  ): {
    readonly alternative: DirectEmbodimentCompileResult;
    readonly link: CritiqueAlternativeLinkV1;
  } {
    const compilation = this._activeDirectCompileResult;
    if (!compilation) {
      throw new Error('[InvestigationAggregate] Alternative refused: no active direct compilation');
    }
    const snapshot = this._activeDirectSnapshot;
    if (!snapshot) {
      throw new Error(
        '[InvestigationAggregate] Alternative refused: active compilation snapshot is unavailable'
      );
    }
    const context = this.getActiveContext();
    if (!context) {
      throw new Error(
        '[InvestigationAggregate] Alternative refused: committed investigation context is strictly required'
      );
    }
    const ds = this.analytical.current;
    const resolved = resolveCritiqueToAlternative({
      datasetFingerprint: ds.fingerprint,
      snapshot,
      context,
      compilation,
      critiqueId,
      adjustment,
      researchMode: this.researchMode,
    });
    this._directFeedbackLinks.push(resolved.link);
    return resolved;
  }

  getDirectFeedbackLinks(): readonly CritiqueAlternativeLinkV1[] {
    return this._directFeedbackLinks;
  }

  /**
   * DSE3: Records attributable outcome feedback on a critique->alternative
   * link through the FM6 critique record (author attribution and the
   * self-labeling prohibition travel with it) and binds the record to the link.
   */
  recordDirectAlternativeFeedback(
    linkId: string,
    feedback: EmbodimentCritiqueInputV1
  ): {
    readonly record: EmbodimentCritiqueRecordV1;
    readonly binding: AlternativeFeedbackBindingV1;
  } {
    const link = this._directFeedbackLinks.find((l) => l.linkId === linkId);
    if (!link) {
      throw new Error(
        `[InvestigationAggregate] Feedback refused: unknown critique->alternative link '${linkId}'`
      );
    }
    const record = this.recordEmbodimentCritique(feedback);
    const binding = bindAlternativeFeedback(link, record.critiqueId);
    this._directFeedbackBindings.push(binding);
    return { record, binding };
  }

  getDirectAlternativeFeedbackBindings(): readonly AlternativeFeedbackBindingV1[] {
    return this._directFeedbackBindings;
  }

  /**
   * FM8: Executes Controlled Adaptive Representation synthesis & adaptation.
   * Pure representation inquiry & adaptation; leaves analytical truth and historical digests invariant.
   */
  adaptRepresentation(options?: AdaptationOptions): FullMonetaSynthesisResult {
    const ds = this.analytical.current;
    const signature = buildDatasetSignature(ds);
    const result = FullMonetaEngine.synthesizeOrAdapt(
      signature,
      this.getActiveContext(),
      this.formaKnowledge,
      {
        ...options,
        researchMode: options?.researchMode ?? this.researchMode,
      }
    );
    this._activeFormaResult = result;
    this._formaState = undefined;
    return result;
  }

  getActiveFormaResult(): FullMonetaSynthesisResult | undefined {
    return this._activeFormaResult;
  }

  getActiveFormaSlice(): FormaCompiledSliceV1 | undefined {
    return (
      this._activeDirectCompileResult?.slice ??
      this._activeFormaResult?.resolutionVariant?.slice ??
      this._formaState?.slice
    );
  }

  setFormaState(state: FormaInvestigationStateV1): void {
    this._formaState = state;
    // Rehydrate direct-loop lineage so restored investigations serve their
    // critique->alternative links through the live getters. Non-array input
    // (legacy snapshots) restores to empty rather than throwing.
    this._directFeedbackLinks = Array.isArray(state.directFeedbackLinks)
      ? [...state.directFeedbackLinks]
      : [];
    this._directFeedbackBindings = Array.isArray(state.directAlternativeFeedbackBindings)
      ? [...state.directAlternativeFeedbackBindings]
      : [];
  }

  getFormaState(): FormaInvestigationStateV1 | undefined {
    if (this._formaState) return this._formaState;
    if (this._activeFormaResult) {
      return {
        schemaVersion: 1,
        slice: this._activeFormaResult.resolutionVariant.slice,
        proposals: this._activeFormaResult.conjecturalProposals,
        system1ProposalSet: this._activeFormaResult.system1ProposalSet,
        system1AdviceApplied: this._activeFormaResult.system1AdviceApplied,
        system1ProposalSource: this._activeFormaResult.system1ProposalSource,
        admission: this._activeFormaResult.resolutionVariant,
        context: this.getActiveContext(),
        directFeedbackLinks: [...this._directFeedbackLinks],
        directAlternativeFeedbackBindings: [...this._directFeedbackBindings],
      };
    }
    if (this._activeDirectCompileResult) {
      return {
        schemaVersion: 1,
        slice: this._activeDirectCompileResult.slice,
        context: this.getActiveContext(),
        directFeedbackLinks: [...this._directFeedbackLinks],
        directAlternativeFeedbackBindings: [...this._directFeedbackBindings],
      };
    }
    // Context turnover invalidates the active compilation, not the already
    // recorded critique->alternative lineage. Preserve that lineage as a
    // static, non-actionable snapshot so session/checkpoint/export restore can
    // show what was recorded without reviving stale compilation state.
    if (this._directFeedbackLinks.length > 0 || this._directFeedbackBindings.length > 0) {
      return {
        schemaVersion: 1,
        directFeedbackLinks: [...this._directFeedbackLinks],
        directAlternativeFeedbackBindings: [...this._directFeedbackBindings],
      };
    }
    return undefined;
  }

  exportFormaInvestigationBytes(): Uint8Array | undefined {
    const state = this.getFormaState();
    if (!state) return undefined;
    return new TextEncoder().encode(JSON.stringify(state));
  }

  /**
   * FM8: Explains a Full Moneta decision across evidence, intent, Pareto objectives, and budget adaptations.
   */
  explainFullMonetaDecision(
    result: FullMonetaSynthesisResult,
    preference?: ObjectivePreference
  ): string {
    return FullMonetaEngine.explainFullMonetaDecision(result, preference);
  }

  /** Clean up transient resources. */
  dispose(destroyer?: (handle: number) => void): void {
    this.analytical.invalidateHandle(destroyer);
  }
}
