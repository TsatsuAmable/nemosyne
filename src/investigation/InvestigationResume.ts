import type { EpistemicPurpose } from '../atlas/domain/CommittedInvestigationContext.ts';
import type { InvestigationIntentV1 } from '../atlas/domain/InvestigationIntent.ts';
import type { InvestigationPerspectiveV1 } from '../atlas/domain/InvestigationPerspective.ts';

/**
 * Local checkpoint meaning only. Never a live adoption ticket or a portable
 * package claim. A reader validates the record against dataset and lineage
 * before issuing a fresh activation.
 */
export interface InvestigationResumeV1 {
  readonly schemaVersion: 1;
  readonly sessionId: string;
  readonly discoveryId: string;
  readonly nodeId: string;
  readonly graphNodeId: string;
  readonly revision: number;
  readonly originalDatasetFingerprint: string;
  readonly workingDatasetFingerprint: string;
  readonly datasetVersion: number;
  readonly scopeId?: string;
  readonly intent: InvestigationIntentV1;
  readonly epistemicPurpose: EpistemicPurpose;
  readonly perspective?: InvestigationPerspectiveV1;
}
