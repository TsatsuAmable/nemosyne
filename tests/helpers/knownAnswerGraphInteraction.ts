import * as THREE from 'three';
import { expect, vi } from 'vitest';
import * as bridge from '../../src/wasm/RuntimeBridge.ts';
import { SemanticDetailTransition } from '../../src/app/dataset/SemanticDetailTransition.ts';
import { mountSemanticDatumInspector } from '../../src/app/dataset/SemanticDatumInspector.ts';
import { mountSemanticDetailReturnControl } from '../../src/app/dataset/SemanticDetailReturnControl.ts';
import {
  GRAPH_EDGE_SURFACE_NAME,
  GRAPH_NODE_SURFACE_NAME,
} from '../../src/moneta/embodiment/GraphSemanticEmbodiment.ts';
import type {
  GraphEmbodimentEnvelopeV1,
  GraphEmbodimentRequestV1,
} from '../../src/moneta/representation/GraphEmbodimentPayload.ts';
import type { RepresentationDecision } from '../../src/moneta/representation/RepresentationDecision.ts';
import { createSourceRelationshipGraphAuthority } from '../../src/moneta/representation/RelationshipGraphAuthority.ts';
import type {
  SemanticDetailEnvelopeV1,
  SemanticDetailRequestV1,
} from '../../src/moneta/representation/SemanticDrillDown.ts';
import type { MonetaFacts } from '../../src/moneta/types.ts';
import { SEMANTIC_DETAIL_OVERLAY_NAME } from '../../src/vr/presentation/representation/SemanticDetailObservationOverlay.ts';
import { graphFixtures, loadGraphFixture, type GraphFixture } from './knownAnswerGraphFixture.ts';
import {
  createKnownAnswerSurface,
  openKnownAnswerWorker,
  snapshotKnownAnswerParent,
} from './knownAnswerInteractionHarness.ts';

const DECISION = 'monetabench-mbi-03-fixed-graph';
const request: GraphEmbodimentRequestV1 = {
  schemaVersion: 1,
  candidateId: 'RELATIONSHIP_GRAPH',
  graphAuthority: createSourceRelationshipGraphAuthority('DIRECTED'),
  decisionId: DECISION,
};
const facts: MonetaFacts = {
  topology: 'GRAPH',
  rowCount: 1000,
  nodeCount: 1000,
  edgeCount: 1000,
  depth: 0,
  numericColumns: 0,
  categoricalColumns: 1,
  temporalColumns: 0,
  hasTimeSeries: false,
  hasContinuousValues: false,
  density: 0,
  estimatedDensity: 0,
  outlierCount: 0,
  cardinalityOfColor: 4,
  hasHighCardinality: false,
  isLargeDataset: true,
  clusterCount: 0,
  columnStats: {},
  correlationMatrix: {},
  categoryDistribution: {},
  trendDirection: 'flat',
  seasonalityHint: false,
  hasOutliers: false,
  hasHighVariance: false,
  numericSkew: 0,
  topCategory: null,
};
const decision = {
  id: DECISION,
  chosenCandidateId: 'RELATIONSHIP_GRAPH',
  decisionStatus: 'DECISIVE',
  utilityScore: 0,
  embodiment: {
    primaryLayout: 'FORCE_DIRECTED_3D',
    primaryGeometry: 'ICOSA_NODE',
    primaryBehavior: 'STATIC',
    primaryInteraction: 'INSPECT_CELL',
  },
} as unknown as RepresentationDecision;

// V1 occurrence-0, directed weight-1 edge IDs for two specific source pairs,
// computed independently from the frozen kernel identity encoding. The real
// existing edge is a positive control for the absent cross-cycle target.
const SOURCE_EDGE_ID =
  'graph-edge:ba06f4b43af5fe0a69eb9129e62c962a2a6e0ac09839d36c8ef1b29489932d3c';
const ABSENT_EDGE_ID =
  'graph-edge:0f2dc895cf039ac5421302dd4d0dd8ef5f9dd478b1727e4ef6ff1a99c2542a95';

const numberArrayClose = (actual: number[], expected: number[]) => {
  expect(actual).toEqual(expected.map((value) => expect.closeTo(value, 5)));
};
const geometryState = (geometry: THREE.BufferGeometry) => ({
  positions: Array.from(geometry.getAttribute('position').array),
  indices: geometry.index ? Array.from(geometry.index.array) : null,
  drawRange: { ...geometry.drawRange },
});
const transformState = (object: THREE.Object3D) => ({
  position: object.position.toArray(),
  quaternion: object.quaternion.toArray(),
  scale: object.scale.toArray(),
  visible: object.visible,
});
const identityTransform = {
  position: [0, 0, 0],
  quaternion: [0, 0, 0, 1],
  scale: [1, 1, 1],
  visible: true,
};

async function verifyFixture(name: GraphFixture) {
  const source = loadGraphFixture(name);
  const worker = await openKnownAnswerWorker(source, 'mbi-03-' + name);
  const { port, dataset, generation, fingerprint, posted } = worker;
  const { surface, scene, registered } = createKnownAnswerSurface(facts);
  const transition = new SemanticDetailTransition(surface, {
    executionPort: port,
    generation,
    datasetVersion: dataset.version,
    datasetFingerprint: fingerprint,
    sessionId: 'mbi-03',
  });
  const root = document.createElement('div');
  const inspector = mountSemanticDatumInspector(transition, root);
  const back = mountSemanticDetailReturnControl(transition, root);
  try {
    const result = await port.execute<GraphEmbodimentEnvelopeV1>({
      requestId: 'mbi-03-graph',
      operation: 'semanticEmbodiment',
      dataset,
      generation,
      params: { ...request },
    });
    expect(result.error).toBeFalsy();
    expect(result).toMatchObject({
      generation,
      datasetVersion: dataset.version,
      datasetFingerprint: fingerprint,
    });
    const envelope = result.value;
    expect(envelope).toMatchObject({
      schemaVersion: 1,
      datasetFingerprint: fingerprint,
      candidateId: 'RELATIONSHIP_GRAPH',
      representationFamily: 'GRAPH',
      provenance: { decisionId: DECISION },
      approximation: { mode: 'EXACT', representedRowCount: 1000 },
    });
    if (!envelope || envelope.result.status !== 'READY')
      throw new Error('Expected READY source graph');
    const graph = envelope.result.payload.data;
    expect(graph.directionality).toBe('DIRECTED');
    expect(graph.counts).toEqual({
      sourceNodeCount: 1000,
      sourceEdgeCount: 1000,
      retainedNodeCount: 1000,
      retainedEdgeCount: 1000,
      refusedEdgeCount: 0,
    });
    expect(graph.nodes.map((node) => node.sourceRowId)).toEqual([...source.rowIds!].sort());
    expect(new Set(graph.nodes.map((node) => node.semanticId)).size).toBe(1000);
    expect(graph.edges).toHaveLength(1000);
    expect(new Set(graph.edges.map((edge) => edge.semanticId)).size).toBe(1000);
    const actualEdges = graph.edges.map((edge) => ({
      source: graph.nodes[edge.sourceNodeIndex].sourceRowId,
      target: graph.nodes[edge.targetNodeIndex].sourceRowId,
      weight: edge.weight,
    }));
    expect(actualEdges).toEqual(source.edges);
    const successor = new Map(actualEdges.map((edge) => [edge.source, edge.target]));
    expect(successor.size).toBe(1000);
    expect(new Set(actualEdges.map((edge) => edge.target)).size).toBe(1000);
    // Independently walk the four known cycles in the transported payload.
    // All nodes must occur exactly once before each cycle closes at its start.
    const visited = new Set<string>();
    for (const start of ['node-0000', 'node-0250', 'node-0500', 'node-0750']) {
      let current = start;
      for (let i = 0; i < 250; i++) {
        expect(visited.has(current)).toBe(false);
        visited.add(current);
        const next = successor.get(current);
        if (!next) throw new Error('Missing cycle successor: ' + current);
        current = next;
      }
      expect(current).toBe(start);
    }
    expect(visited.size).toBe(1000);

    const node = surface.replace(
      {
        topology: 'GRAPH',
        semanticEmbodiment: envelope,
        semanticEmbodimentCandidateId: 'RELATIONSHIP_GRAPH',
        semanticEmbodimentDatasetFingerprint: fingerprint,
      },
      decision
    );
    const parent = node.group!;
    expect(surface.currentNode).toBe(node);
    expect(parent.parent).toBe(scene);
    expect(parent.visible).toBe(true);
    expect(scene.visible).toBe(true);
    const proxies = node.artifact!.nodeMeshes;
    expect(proxies).toHaveLength(2000);
    expect(registered.size).toBe(2000);
    const nodeBatch = parent.getObjectByName(GRAPH_NODE_SURFACE_NAME) as THREE.InstancedMesh;
    const segments = parent.getObjectByName(GRAPH_EDGE_SURFACE_NAME) as THREE.LineSegments;
    expect(nodeBatch.isInstancedMesh).toBe(true);
    expect(segments.isLineSegments).toBe(true);
    expect(nodeBatch.count).toBe(1000);
    expect(node.artifact!.edgeMeshes).toEqual([segments]);
    expect(nodeBatch.parent).toBe(parent);
    expect(segments.parent).toBe(parent);
    expect(transformState(nodeBatch)).toEqual(identityTransform);
    expect(transformState(segments)).toEqual(identityTransform);
    expect(nodeBatch.material).toMatchObject({ visible: true, opacity: expect.any(Number) });
    expect((nodeBatch.material as THREE.Material).opacity).toBeGreaterThan(0);
    expect(segments.material).toMatchObject({ visible: true, opacity: expect.any(Number) });
    expect((segments.material as THREE.Material).opacity).toBeGreaterThan(0);
    const unit = new THREE.IcosahedronGeometry(0.11, 1);
    const unitState = geometryState(unit);
    unit.dispose();
    expect(geometryState(nodeBatch.geometry)).toEqual(unitState);
    const segmentPosition = segments.geometry.getAttribute('position');
    expect(segmentPosition.count).toBe(2000);
    expect(segments.geometry.index).toBeNull();
    expect(segments.geometry.drawRange.start).toBe(0);
    expect(segments.geometry.drawRange.count).toBeGreaterThanOrEqual(2000);
    // Map every rendered instance and line endpoint back to its semantic proxy.
    const nodeProxies = new Map(
      proxies
        .filter((p) => p.userData.semanticRole === 'node')
        .map((p) => [p.userData.semanticId as string, p])
    );
    const edgeProxies = new Map(
      proxies
        .filter((p) => p.userData.semanticRole === 'edge')
        .map((p) => [p.userData.semanticId as string, p])
    );
    expect(nodeProxies.size).toBe(1000);
    expect(edgeProxies.size).toBe(1000);
    const proxyUnit = new THREE.BoxGeometry(1, 1, 1);
    const proxyState = geometryState(proxyUnit);
    proxyUnit.dispose();
    for (const proxy of proxies) {
      expect(proxy.parent).toBe(parent);
      expect(geometryState(proxy.geometry)).toEqual(proxyState);
      expect(proxy.material).toMatchObject({ visible: false });
      expect(proxy.visible).toBe(true);
    }
    const nodePositions: THREE.Vector3[] = [];
    const matrix = new THREE.Matrix4();
    for (const [i, entry] of graph.nodes.entries()) {
      const proxy = nodeProxies.get(entry.semanticId)!;
      expect(proxy.userData).toMatchObject({
        nodeInstanceIndex: i,
        sourceRowId: entry.sourceRowId,
        semanticId: entry.semanticId,
        directionality: 'DIRECTED',
        datasetFingerprint: fingerprint,
      });
      expect(registered.get(proxy)?.semantic?.kind).toBe('graph-node');
      nodeBatch.getMatrixAt(i, matrix);
      const position = new THREE.Vector3(),
        orientation = new THREE.Quaternion(),
        scale = new THREE.Vector3();
      matrix.decompose(position, orientation, scale);
      expect(position.toArray().every(Number.isFinite)).toBe(true);
      numberArrayClose(scale.toArray(), [1, 1, 1]);
      numberArrayClose(orientation.toArray(), [0, 0, 0, 1]);
      numberArrayClose(proxy.position.toArray(), position.toArray());
      numberArrayClose(proxy.scale.toArray(), [0.22, 0.22, 0.22]);
      nodePositions.push(position);
    }
    // This fixture has no self-loops. A collapsed layout can otherwise make
    // every endpoint/proxy agree while all 1,000 visible marks coincide.
    expect(
      new Set(
        nodePositions.map((p) =>
          p
            .toArray()
            .map((v) => v.toFixed(5))
            .join(',')
        )
      ).size
    ).toBe(1000);
    for (const [i, edge] of graph.edges.entries()) {
      const proxy = edgeProxies.get(edge.semanticId)!;
      const a = nodePositions[edge.sourceNodeIndex],
        b = nodePositions[edge.targetNodeIndex];
      expect(proxy.userData).toMatchObject({
        edgePayloadIndex: i,
        semanticId: edge.semanticId,
        directionality: 'DIRECTED',
        sourceNodeSemanticId: graph.nodes[edge.sourceNodeIndex].semanticId,
        targetNodeSemanticId: graph.nodes[edge.targetNodeIndex].semanticId,
        sourceRowId: actualEdges[i].source,
        targetRowId: actualEdges[i].target,
      });
      expect(registered.get(proxy)?.semantic?.kind).toBe('graph-edge');
      numberArrayClose(
        [segmentPosition.getX(2 * i), segmentPosition.getY(2 * i), segmentPosition.getZ(2 * i)],
        a.toArray()
      );
      numberArrayClose(
        [
          segmentPosition.getX(2 * i + 1),
          segmentPosition.getY(2 * i + 1),
          segmentPosition.getZ(2 * i + 1),
        ],
        b.toArray()
      );
      numberArrayClose(proxy.position.toArray(), a.clone().add(b).multiplyScalar(0.5).toArray());
      numberArrayClose(proxy.scale.toArray(), [0.14, 0.14, Math.max(0.14, a.distanceTo(b))]);
      expect(a.distanceTo(b)).toBeGreaterThan(1e-5);
      numberArrayClose(
        new THREE.Vector3(0, 0, 1).applyQuaternion(proxy.quaternion).toArray(),
        b.clone().sub(a).normalize().toArray()
      );
    }
    expect(
      graph.edges.find((edge) => graph.nodes[edge.sourceNodeIndex].sourceRowId === 'node-0000')
        ?.semanticId
    ).toBe(SOURCE_EDGE_ID);
    expect(edgeProxies.has(ABSENT_EDGE_ID)).toBe(false);

    const originalNodeGeometry = nodeBatch.geometry;
    const originalSegmentGeometry = segments.geometry;
    const segmentState = geometryState(segments.geometry);
    const originalMatrices = Array.from(nodeBatch.instanceMatrix.array);
    const assertProxies = snapshotKnownAnswerParent(scene, node);
    const assertParent = () => {
      assertProxies();
      expect(surface.currentNode).toBe(node);
      expect(parent.parent).toBe(scene);
      expect(parent.visible).toBe(true);
      expect(scene.visible).toBe(true);
      expect(parent.getObjectByName(GRAPH_NODE_SURFACE_NAME)).toBe(nodeBatch);
      expect(parent.getObjectByName(GRAPH_EDGE_SURFACE_NAME)).toBe(segments);
      expect(nodeBatch.parent).toBe(parent);
      expect(segments.parent).toBe(parent);
      expect(transformState(nodeBatch)).toEqual(identityTransform);
      expect(transformState(segments)).toEqual(identityTransform);
      expect(nodeBatch.count).toBe(1000);
      expect(nodeBatch.geometry).toBe(originalNodeGeometry);
      expect(segments.geometry).toBe(originalSegmentGeometry);
      expect(geometryState(nodeBatch.geometry)).toEqual(unitState);
      expect(geometryState(segments.geometry)).toEqual(segmentState);
      expect(Array.from(nodeBatch.instanceMatrix.array)).toEqual(originalMatrices);
      expect(nodeBatch.material).toMatchObject({ visible: true, opacity: expect.any(Number) });
      expect((nodeBatch.material as THREE.Material).opacity).toBeGreaterThan(0);
      expect(segments.material).toMatchObject({ visible: true, opacity: expect.any(Number) });
      expect((segments.material as THREE.Material).opacity).toBeGreaterThan(0);
    };
    const selector = inspector.element.querySelector('select') as HTMLSelectElement;
    const inspect = inspector.element.querySelector('#semantic-datum-inspect') as HTMLElement;
    // Dispatching a synthetic DOM event bypasses a disabled or hidden control.
    // Validate the actual exposed/enabled state before using the test seam.
    const assertActionAvailable = (element: HTMLElement) => {
      expect(root.contains(element)).toBe(true);
      expect(element.hidden).toBe(false);
      expect(element.getAttribute('aria-hidden')).not.toBe('true');
      expect(element.hasAttribute('disabled')).toBe(false);
      expect((element as HTMLButtonElement).disabled).toBeFalsy();
      expect(element.getAttribute('aria-disabled')).not.toBe('true');
    };
    const fields = (section: string) =>
      Object.fromEntries(
        Array.from(inspector.element.querySelectorAll(section + ' > div'), (row) => [
          row.children[0].textContent,
          row.children[1].textContent,
        ])
      );
    const rowsById = new Map(source.rowIds!.map((id, i) => [id, source.rows[i]]));
    const target = (semanticObjectId: string) => ({
      datasetFingerprint: fingerprint,
      decisionId: DECISION,
      representationFamily: 'GRAPH' as const,
      semanticObjectId,
    });
    const visit = async (proxy: THREE.Mesh, ids: string[]) => {
      const semanticId = proxy.userData.semanticId as string;
      const before = posted.length;
      registered.get(proxy)!.onSelect!(proxy);
      await vi.waitFor(() => expect(transition.snapshot.status).toBe('READY'), { timeout: 5000 });
      expect(posted.slice(before)).toHaveLength(1);
      expect(posted[before]).toMatchObject({
        type: 'EXECUTE',
        request: {
          operation: 'semanticDetail',
          dataset,
          generation,
          params: { request: { target: target(semanticId), offset: 0, limit: 256 } },
        },
      });
      expect(transition.snapshot).toMatchObject({
        returnedCount: ids.length,
        totalMemberCount: ids.length,
        observationIds: ids,
      });
      expect(transition.snapshot.parent?.semanticId).toBe(semanticId);
      expect(root.contains(inspector.element)).toBe(true);
      expect(inspector.element.hidden).toBe(false);
      expect(inspector.element.getAttribute('aria-hidden')).toBe('false');
      assertActionAvailable(back.element);
      assertActionAvailable(selector);
      assertActionAvailable(inspect);
      expect(back.element.getAttribute('aria-hidden')).toBe('false');
      expect(Array.from(selector.options, (option) => [option.value, option.textContent])).toEqual(
        ids.map((id) => [id, id])
      );
      expect(
        parent.children.filter((child) => child.name === SEMANTIC_DETAIL_OVERLAY_NAME)
      ).toHaveLength(1);
      const overlay = parent.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)!;
      expect(overlay.userData).toMatchObject({
        parentSemanticId: semanticId,
        observationIds: ids,
        datasetFingerprint: fingerprint,
        decisionId: DECISION,
        representationFamily: 'GRAPH',
      });
      expect((overlay.children[0] as THREE.InstancedMesh).count).toBe(ids.length);
      expect(overlay.children[0].userData.observationIds).toEqual(ids);
      for (const [offset, id] of ids.entries()) {
        assertActionAvailable(selector);
        assertActionAvailable(inspect);
        selector.value = id;
        selector.dispatchEvent(new Event('change'));
        const exactBefore = posted.length;
        inspect.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await vi.waitFor(
          () => expect(inspector.element.textContent).toContain('Exact datum ready · ' + id),
          { timeout: 5000 }
        );
        expect(posted.slice(exactBefore)).toHaveLength(1);
        expect(posted[exactBefore]).toMatchObject({
          type: 'EXECUTE',
          request: {
            operation: 'semanticDetail',
            dataset,
            generation,
            params: { request: { target: target(semanticId), offset, limit: 1 } },
          },
        });
        expect(fields('#semantic-datum-fields')).toEqual(
          Object.fromEntries(
            Object.entries(rowsById.get(id)!).map(([key, value]) => [key, String(value)])
          )
        );
        expect(fields('#semantic-datum-lineage')).toMatchObject({
          Observation: id,
          'Semantic target': semanticId,
          Dataset: fingerprint,
          Decision: DECISION,
          Family: 'GRAPH',
          'Source provenance': expect.stringMatching(/^Unavailable · /),
        });
      }
      const beforeWrong = posted.length;
      expect(await transition.inspectObservation('node-0250')).toMatchObject({
        status: 'REFUSED',
        observationId: 'node-0250',
      });
      expect(posted).toHaveLength(beforeWrong);
      assertParent();
    };
    const returnToStructure = () => {
      assertActionAvailable(back.element);
      const before = posted.length;
      back.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(transition.snapshot.status).toBe('IDLE');
      expect(inspector.element.hidden).toBe(true);
      expect(back.element.hidden).toBe(true);
      expect(inspector.element.getAttribute('aria-hidden')).toBe('true');
      expect(back.element.getAttribute('aria-hidden')).toBe('true');
      expect(selector.options).toHaveLength(0);
      expect(parent.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)).toBeUndefined();
      expect(posted).toHaveLength(before);
      assertParent();
    };
    const sourceProxy = nodeProxies.get(
      graph.nodes.find((n) => n.sourceRowId === 'node-0000')!.semanticId
    )!;
    const destinationProxy = nodeProxies.get(
      graph.nodes.find((n) => n.sourceRowId === 'node-0001')!.semanticId
    )!;
    await visit(sourceProxy, ['node-0000']);
    await visit(edgeProxies.get(SOURCE_EDGE_ID)!, ['node-0000', 'node-0001']);
    await visit(destinationProxy, ['node-0001']);
    returnToStructure();

    // No cross-cycle edge exists to select. A direct request with the validly
    // encoded absent pair's ID exercises the authority refusal, NOT a UI affordance.
    const absent: SemanticDetailRequestV1 = {
      schemaVersion: 1,
      target: target(ABSENT_EDGE_ID),
      limit: 1,
      offset: 0,
      investigationContext: 'MBI-03 direct absent edge control',
    };
    const refused = await port.execute<SemanticDetailEnvelopeV1>({
      requestId: 'mbi-03-absent-edge',
      operation: 'semanticDetail',
      dataset,
      generation,
      params: { request: absent, embodimentRequest: request },
    });
    expect(refused.error).toBeFalsy();
    expect(refused.value).toMatchObject({
      schemaVersion: 1,
      generation,
      request: absent,
      result: { status: 'REFUSED', refusal: { code: 'DELETED_TARGET' } },
    });
    expect(transition.snapshot.status).toBe('IDLE');
    assertParent();
    expect(
      posted.filter((message) => (message as { type?: string }).type === 'REGISTER')
    ).toHaveLength(1);
    for (const message of posted.filter((m) => (m as { type?: string }).type === 'EXECUTE')) {
      expect(JSON.stringify(message)).not.toContain('"rows"');
      expect(JSON.stringify(message)).not.toContain('"edges"');
    }
    return {
      nodes: graph.nodes.map((n) => [n.sourceRowId, n.semanticId]),
      edges: graph.edges.map((edge, i) => [
        actualEdges[i].source,
        actualEdges[i].target,
        edge.weight,
        edge.semanticId,
      ]),
    };
  } finally {
    inspector.dispose();
    back.dispose();
    transition.dispose();
    surface.dispose();
    await worker.dispose();
  }
}

export async function verifyKnownAnswerGraphInteraction() {
  // Separate presentation layout WASM; analytical worker holds its own dataset.
  if (!bridge.isReady()) await bridge.initRuntime('/wasm/pkg/nemosyne_wasm_bg.wasm');
  const baseline = await verifyFixture('smoke.json');
  for (const variant of ['row-permuted.json', 'irrelevant-column.json'] as const) {
    expect(await verifyFixture(variant)).toEqual(baseline);
  }
  expect(Object.keys(graphFixtures)).toHaveLength(3);
}
