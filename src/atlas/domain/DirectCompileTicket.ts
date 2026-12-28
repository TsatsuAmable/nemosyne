import type { ContextBinding } from './CommittedInvestigationContext.ts';
import type { AnalyticalExecutionPort } from '../ports/AnalyticalExecutionPort.ts';
import type { DistributionEmbodimentRequestV1 } from '../../moneta/representation/SemanticEmbodimentPayload.ts';

/** Atlas-local ownership of one pending distribution read. Never persisted. */
export interface DirectCaptureTicket {
  readonly sequence: number;
  readonly port: AnalyticalExecutionPort;
  readonly generation: number;
  readonly datasetVersion: number;
  readonly replacementEpoch: number;
  readonly fingerprint: string;
  readonly kernelVersion: string | null;
  readonly handle: number;
  readonly request: DistributionEmbodimentRequestV1;
}

/** A governed preview additionally belongs to one specific question activation. */
export interface DirectCompileTicket extends DirectCaptureTicket {
  readonly context: ContextBinding;
}
