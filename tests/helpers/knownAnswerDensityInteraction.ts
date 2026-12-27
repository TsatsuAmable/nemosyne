import * as THREE from 'three';
import { expect, vi } from 'vitest';
import { SemanticDetailTransition } from '../../src/app/dataset/SemanticDetailTransition.ts';
import { mountSemanticDatumInspector } from '../../src/app/dataset/SemanticDatumInspector.ts';
import { mountSemanticDetailReturnControl } from '../../src/app/dataset/SemanticDetailReturnControl.ts';
import { DENSITY_INSTANCED_SURFACE_NAME } from '../../src/moneta/embodiment/DensitySemanticEmbodiment.ts';
import type { RepresentationDecision } from '../../src/moneta/representation/RepresentationDecision.ts';
import type {
  DensityEmbodimentRequestV1,
  SemanticEmbodimentEnvelopeV1,
} from '../../src/moneta/representation/SemanticEmbodimentPayload.ts';
import type {
  SemanticDetailEnvelopeV1,
  SemanticDetailRequestV1,
} from '../../src/moneta/representation/SemanticDrillDown.ts';
import type { MonetaFacts } from '../../src/moneta/types.ts';
import { SEMANTIC_DETAIL_OVERLAY_NAME } from '../../src/vr/presentation/representation/SemanticDetailObservationOverlay.ts';
import { densityFixtures, loadDensityFixture } from './knownAnswerDensityFixture.ts';
import {
  createKnownAnswerSurface,
  openKnownAnswerWorker,
  snapshotKnownAnswerParent,
} from './knownAnswerInteractionHarness.ts';

const DECISION = 'monetabench-mbi-01-fixed-density';
const request: DensityEmbodimentRequestV1 = {
  schemaVersion: 1,
  candidateId: 'DENSITY_FIELD',
  measureFieldX: 'x',
  measureFieldY: 'y',
  binsX: 10,
  binsY: 10,
  decisionId: DECISION,
};
const facts: MonetaFacts = {
  topology: 'TABULAR',
  rowCount: 1000,
  nodeCount: 1000,
  edgeCount: 0,
  depth: 0,
  numericColumns: 2,
  categoricalColumns: 1,
  temporalColumns: 0,
  hasTimeSeries: false,
  hasContinuousValues: true,
  density: 0,
  estimatedDensity: 0,
  outlierCount: 0,
  cardinalityOfColor: 0,
  hasHighCardinality: false,
  isLargeDataset: false,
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
  chosenCandidateId: 'DENSITY_FIELD',
  decisionStatus: 'DECISIVE',
  utilityScore: 0,
  embodiment: {
    primaryLayout: 'GRID_3D',
    primaryGeometry: 'DENSITY_FIELD',
    primaryBehavior: 'STATIC',
    primaryInteraction: 'INSPECT_CELL',
  },
} as unknown as RepresentationDecision;

/** Baseline for T06: product first page is proven; the direct second page is NOT a product traversal. */
export async function verifyKnownAnswerDensityInteraction(
  name: keyof typeof densityFixtures
): Promise<void> {
  const payload = loadDensityFixture(name);
  const worker = await openKnownAnswerWorker(payload, 'mbi-01-' + name);
  const { port, dataset, generation, fingerprint, posted } = worker;
  const { surface, scene, registered } = createKnownAnswerSurface(facts);
  const transition = new SemanticDetailTransition(surface, {
    executionPort: port,
    generation,
    datasetVersion: dataset.version,
    datasetFingerprint: fingerprint,
    sessionId: 'mbi-01',
  });
  const root = document.createElement('div');
  const inspector = mountSemanticDatumInspector(transition, root);
  const back = mountSemanticDetailReturnControl(transition, root);
  try {
    const result = await port.execute<SemanticEmbodimentEnvelopeV1>({
      requestId: 'mbi-01-density',
      operation: 'semanticEmbodiment',
      dataset,
      generation,
      params: { ...request },
    });
    const envelope = result.value;
    expect(result.error).toBeFalsy();
    expect(envelope?.datasetFingerprint).toBe(fingerprint);
    expect(envelope?.provenance.decisionId).toBe(DECISION);
    expect(envelope?.approximation).toMatchObject({ mode: 'BINNED', representedRowCount: 1000 });
    if (
      !envelope ||
      envelope.result.status !== 'READY' ||
      envelope.result.payload.kind !== 'BINNED_DENSITY'
    ) {
      throw new Error('Expected authoritative READY density grid');
    }
    const density = envelope.result.payload.data;
    expect(density.domainX).toEqual({ min: -10, max: 10 });
    expect(density.domainY).toEqual({ min: 0, max: 0 });
    expect(density.counts).toEqual({ sourceCount: 1000, validCount: 1000, excludedCount: 0 });
    expect(
      density.grid
        .filter((c) => c.count > 0)
        .map((c) => [c.semanticId, c.count])
        .sort()
    ).toEqual([
      ['density-cell:0-9', 500],
      ['density-cell:9-9', 500],
    ]);
    const node = surface.replace({ topology: 'TABULAR', semanticEmbodiment: envelope }, decision);
    const parent = node.group!;
    const meshes = node.artifact!.nodeMeshes;
    const assertParent = snapshotKnownAnswerParent(scene, node);
    expect(meshes).toHaveLength(100);
    expect(registered.size).toBe(100);
    const batch = parent.getObjectByName(DENSITY_INSTANCED_SURFACE_NAME) as THREE.InstancedMesh;
    expect(batch.isInstancedMesh).toBe(true);
    expect(batch.count).toBe(100);
    // The visible batch owns geometry separate from the invisible per-cell proxies.
    const unitCube = new THREE.BoxGeometry(1, 1, 1);
    const geometryValues = (geometry: THREE.BufferGeometry) => ({
      vertices: Array.from(geometry.getAttribute('position').array),
      indices: geometry.index ? Array.from(geometry.index.array) : null,
    });
    const unitCubeValues = geometryValues(unitCube);
    unitCube.dispose();
    expect(geometryValues(batch.geometry)).toEqual(unitCubeValues);
    expect(batch.parent).toBe(parent);
    expect(batch.visible).toBe(true);
    const batchTransform = () => ({
      position: batch.position.toArray(),
      quaternion: batch.quaternion.toArray(),
      scale: batch.scale.toArray(),
    });
    const originalBatchTransform = batchTransform();
    expect(originalBatchTransform).toEqual({
      position: [0, 0, 0],
      quaternion: [0, 0, 0, 1],
      scale: [1, 1, 1],
    });
    const originalBatchGeometry = batch.geometry;
    const originalMatrices = Array.from(batch.instanceMatrix.array);
    expect(new Set(meshes.map((mesh) => mesh.userData.semanticId)).size).toBe(100);
    expect(meshes.map((mesh) => mesh.userData.densityInstanceIndex).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 100 }, (_, i) => i)
    );
    // Every visible instance, not just metadata, encodes the known bin position and occupancy.
    const matrix = new THREE.Matrix4();
    const pos = new THREE.Vector3(),
      scale = new THREE.Vector3(),
      rotation = new THREE.Quaternion();
    for (const mesh of meshes) {
      const { xIndex, yIndex, semanticId, count, densityInstanceIndex } = mesh.userData;
      const occupied = semanticId === 'density-cell:0-9' || semanticId === 'density-cell:9-9';
      expect(count).toBe(occupied ? 500 : 0);
      expect(Number.isInteger(xIndex) && xIndex >= 0 && xIndex < 10).toBe(true);
      expect(Number.isInteger(yIndex) && yIndex >= 0 && yIndex < 10).toBe(true);
      expect(semanticId).toBe('density-cell:' + xIndex + '-' + yIndex);
      batch.getMatrixAt(densityInstanceIndex, matrix);
      matrix.decompose(pos, rotation, scale);
      expect(pos.x).toBeCloseTo(-2 + (xIndex + 0.5) * 0.4, 5);
      expect(pos.z).toBeCloseTo(-2 + (yIndex + 0.5) * 0.4, 5);
      expect(scale.x).toBeCloseTo(0.352, 5);
      expect(scale.y).toBeCloseTo(occupied ? 2.58 : 0.035, 5);
      expect(scale.z).toBeCloseTo(0.352, 5);
      expect(rotation.toArray()).toEqual([
        expect.closeTo(0, 5),
        expect.closeTo(0, 5),
        expect.closeTo(0, 5),
        expect.closeTo(1, 5),
      ]);
      expect(mesh.quaternion.toArray()).toEqual([0, 0, 0, 1]);
      expect(geometryValues(mesh.geometry)).toEqual(unitCubeValues);
      expect(mesh.scale.toArray()).toEqual([
        expect.closeTo(scale.x, 5),
        expect.closeTo(scale.y, 5),
        expect.closeTo(scale.z, 5),
      ]);
      expect(pos.y).toBeCloseTo(scale.y / 2, 5);
      expect(mesh.position.toArray()).toEqual([
        expect.closeTo(pos.x, 5),
        expect.closeTo(pos.y, 5),
        expect.closeTo(pos.z, 5),
      ]);
    }
    const selector = inspector.element.querySelector('select') as HTMLSelectElement;
    const inspect = inspector.element.querySelector('#semantic-datum-inspect') as HTMLElement;
    const assertParentUnchanged = () => {
      assertParent();
      expect(parent.getObjectByName(DENSITY_INSTANCED_SURFACE_NAME)).toBe(batch);
      expect(batch.parent).toBe(parent);
      expect(batch.visible).toBe(true);
      expect(batch.geometry).toBe(originalBatchGeometry);
      expect(geometryValues(batch.geometry)).toEqual(unitCubeValues);
      expect(batchTransform()).toEqual(originalBatchTransform);
      expect(Array.from(batch.instanceMatrix.array)).toEqual(originalMatrices);
    };
    const pageCounts = [];
    const firstPageIds: string[][] = [];
    for (const [id, x] of [
      ['density-cell:0-9', -10],
      ['density-cell:9-9', 10],
    ] as const) {
      const cell = meshes.find((mesh) => mesh.userData.semanticId === id)!;
      const expectedRows = payload.rows.filter((row) => row.x === x);
      expect(expectedRows).toHaveLength(500);
      const expected = expectedRows.map((row) => String(row.id));
      const before = posted.length;
      registered.get(cell)!.onSelect!(cell);
      await vi.waitFor(() => expect(transition.snapshot.status).toBe('READY'), { timeout: 5000 });
      const target = {
        datasetFingerprint: fingerprint,
        decisionId: DECISION,
        representationFamily: 'DENSITY' as const,
        semanticObjectId: id,
      };
      expect(posted.slice(before)).toHaveLength(1);
      expect(posted[before]).toMatchObject({
        type: 'EXECUTE',
        request: {
          operation: 'semanticDetail',
          dataset,
          generation,
          params: { request: { target, limit: 256, offset: 0 } },
        },
      });
      expect(transition.snapshot).toMatchObject({ returnedCount: 256, totalMemberCount: 500 });
      expect(transition.snapshot.observationIds).toEqual(expected.slice(0, 256));
      firstPageIds.push([...transition.snapshot.observationIds]);
      expect(root.contains(inspector.element)).toBe(true);
      expect(inspector.element.hidden).toBe(false);
      expect(inspector.element.getAttribute('aria-hidden')).toBe('false');
      expect(root.contains(back.element)).toBe(true);
      expect(back.element.hidden).toBe(false);
      expect(back.element.getAttribute('aria-hidden')).toBe('false');
      expect(inspector.element.textContent).toContain('256 of 500 observations');
      expect(Array.from(selector.options, (option) => [option.value, option.textContent])).toEqual(
        expected.slice(0, 256).map((id) => [id, id])
      );
      const overlay = parent.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)!;
      expect(overlay.userData).toMatchObject({
        datasetFingerprint: fingerprint,
        decisionId: DECISION,
        parentSemanticId: id,
        returnedCount: 256,
        totalMemberCount: 500,
      });
      expect((overlay.children[0] as THREE.InstancedMesh).count).toBe(256);
      expect(overlay.children[0].userData.observationIds).toEqual(expected.slice(0, 256));
      assertParentUnchanged();
      // The real desktop inspector dispatches an exact Worker read of the last visible record.
      selector.value = expected[255];
      selector.dispatchEvent(new Event('change'));
      const beforeInspect = posted.length;
      inspect.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await vi.waitFor(
        () =>
          expect(inspector.element.textContent).toContain('Exact datum ready · ' + expected[255]),
        { timeout: 5000 }
      );
      expect(posted.slice(beforeInspect)).toHaveLength(1);
      expect(posted[beforeInspect]).toMatchObject({
        type: 'EXECUTE',
        request: {
          operation: 'semanticDetail',
          dataset,
          generation,
          params: { request: { target, limit: 1, offset: 255 } },
        },
      });
      const renderedRows = (section: string) =>
        Object.fromEntries(
          Array.from(inspector.element.querySelectorAll(section + ' > div'), (row) => [
            row.children[0].textContent,
            row.children[1].textContent,
          ])
        );
      expect(renderedRows('#semantic-datum-fields')).toEqual(
        Object.fromEntries(
          Object.entries(expectedRows[255]).map(([key, value]) => [key, String(value)])
        )
      );
      expect(renderedRows('#semantic-datum-lineage')).toMatchObject({
        Observation: expected[255],
        'Semantic target': id,
        Decision: DECISION,
        Dataset: fingerprint,
        Family: 'DENSITY',
        'Source provenance': expect.stringMatching(/^Unavailable · /),
      });
      // ID outside the visible page is not silently presented as an exact record.
      const beforeWrong = posted.length;
      expect(await transition.inspectObservation(expected[499])).toMatchObject({
        status: 'REFUSED',
        observationId: expected[499],
      });
      const other = payload.rows.find((row) => row.x !== x)!;
      expect(await transition.inspectObservation(String(other.id))).toMatchObject({
        status: 'REFUSED',
        observationId: String(other.id),
      });
      expect(posted).toHaveLength(beforeWrong);

      // Explicitly separate the Worker capability from the product interaction.
      // T06 must eventually route this through the page controller; this query
      // does not mutate the product page or qualify the entire MBI-01 task.
      const detail: SemanticDetailRequestV1 = {
        schemaVersion: 1,
        target,
        offset: 256,
        limit: 256,
        investigationContext: 'MBI-01 direct authority control, not UI navigation',
      };
      const second = await port.execute<SemanticDetailEnvelopeV1>({
        requestId: 'mbi-01-page2-' + id,
        operation: 'semanticDetail',
        dataset,
        generation,
        params: { request: detail, embodimentRequest: request },
      });
      expect(second.error).toBeFalsy();
      expect(second.value).toMatchObject({ schemaVersion: 1, generation, request: detail });
      if (!second.value || second.value.result.status !== 'READY')
        throw new Error('Expected authoritative second page');
      expect(second.value.result).toMatchObject({
        totalMemberCount: 500,
        returnedCount: 244,
        observationIds: expected.slice(256),
      });
      expect([
        ...transition.snapshot.observationIds,
        ...second.value.result.observationIds,
      ]).toEqual(expected);
      expect(
        new Set([...transition.snapshot.observationIds, ...second.value.result.observationIds]).size
      ).toBe(500);
      expect(Array.from(selector.options, (option) => [option.value, option.textContent])).toEqual(
        expected.slice(0, 256).map((id) => [id, id])
      );
      expect(transition.snapshot.returnedCount).toBe(256);
      pageCounts.push([transition.snapshot.returnedCount, second.value.result.returnedCount]);
      const beforeReturn = posted.length;
      back.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(transition.snapshot.status).toBe('IDLE');
      expect(inspector.element.hidden).toBe(true);
      expect(inspector.element.getAttribute('aria-hidden')).toBe('true');
      expect(back.element.hidden).toBe(true);
      expect(back.element.getAttribute('aria-hidden')).toBe('true');
      expect(selector.options).toHaveLength(0);
      expect(parent.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)).toBeUndefined();
      expect(posted).toHaveLength(beforeReturn);
      assertParentUnchanged();
    }
    expect(
      posted.filter((message) => (message as { type?: string }).type === 'REGISTER')
    ).toHaveLength(1);
    for (const message of posted.filter(
      (message) => (message as { type?: string }).type === 'EXECUTE'
    )) {
      expect(JSON.stringify(message)).not.toContain('"rows"');
    }
    // Record a public development observation, never a human or full product pass.
    console.info(
      'MBI-01 baseline',
      JSON.stringify({
        fixture: name,
        fingerprint,
        productFirstPage: 256,
        directAuthoritySecondPage: 244,
        cells: pageCounts,
        firstPageBoundaryIds: firstPageIds.map((ids) => [ids[0], ids.at(-1)]),
        qualification: 'PARTIAL_T06_DEPENDENCY',
      })
    );
  } finally {
    inspector.dispose();
    back.dispose();
    transition.dispose();
    surface.dispose();
    await worker.dispose();
  }
}
