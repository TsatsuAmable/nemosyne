import type { DiscoveryEpisode } from '../../investigation/DiscoveryEpisode.ts';
import type { InvestigationGraph } from './InvestigationGraph.ts';

export type InvestigationIntentTransition =
  | {
      readonly kind: 'question';
      readonly graph: InvestigationGraph;
      readonly episode: DiscoveryEpisode;
      readonly questionNodeId: string;
      readonly variablesOfInterest?: readonly string[];
      readonly currentTask?: string;
    }
  | {
      readonly kind: 'hypothesis';
      readonly graph: InvestigationGraph;
      readonly episode: DiscoveryEpisode;
      readonly questionNodeId: string;
    }
  | { readonly kind: 'selection'; readonly discoveryId: string };
