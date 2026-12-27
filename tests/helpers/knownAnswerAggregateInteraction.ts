import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import * as THREE from 'three';
import { expect, vi } from 'vitest';
import {
  WorkerAnalyticalPort,
  type WorkerTransport,
} from '../../src/atlas/ports/WorkerAnalyticalPort.ts';
import { SemanticDetailTransition } from '../../src/app/dataset/SemanticDetailTransition.ts';
import type { RepresentationDecision } from '../../src/moneta/representation/RepresentationDecision.ts';
import type {
  AggregateEmbodimentRequestV1,
  SemanticEmbodimentEnvelopeV1,
} from '../../src/moneta/representation/SemanticEmbodimentPayload.ts';
import type { MonetaFacts } from '../../src/moneta/types.ts';
import {
  RepresentationSurface,
  type RepresentationInteractableOptions,
} from '../../src/vr/presentation/representation/RepresentationSurface.ts';
import { SEMANTIC_DETAIL_OVERLAY_NAME } from '../../src/vr/presentation/representation/SemanticDetailObservationOverlay.ts';
import type { MonetaDiagnosticHUD } from '../../src/vr/ui/MonetaDiagnosticHUD.ts';

const DECISION = 'monetabench-mbi-02-fixed-control';

// An explicitly fixed candidate, not a test of arbitration or scientific promotion.
// Only presentation context is supplied here; analytical values come from real WASM.
const facts: MonetaFacts = {
  topology: 'TABULAR',
  rowCount: 1000,
  nodeCount: 1000,
  edgeCount: 0,
  depth: 0,
  numericColumns: 1,
  categoricalColumns: 2,
  temporalColumns: 0,
  hasTimeSeries: false,
  hasContinuousValues: false,
  density: 0,
  estimatedDensity: 0,
  outlierCount: 0,
  cardinalityOfColor: 4,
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

export async function verifyKnownAnswerAggregateInteraction(): Promise<void> {
  const source = readFileSync(resolve('tests/fixtures/monetabench/aggregate-smoke.csv'));
  expect(createHash('sha256').update(source).digest('hex')).toBe(
    'fdf00e605fa243afe557b2043fddb63cf899081d2f108aed491d13e05a1500e1'
  );
  const [header, ...lines] = source.toString('utf8').trimEnd().split('\n');
  expect(header).toBe('id,group,value');
  const rows = lines.map((line) => {
    const [id, group, value] = line.split(',');
    return { id, group, value: Number(value) };
  });
  expect(rows).toHaveLength(1000);
  expect(new Set(rows.map((row) => row.id)).size).toBe(1000);
  const payload = {
    name: 'monetabench-aggregate-smoke',
    columns: [
      { name: 'id', type: 'CATEGORICAL' },
      { name: 'group', type: 'CATEGORICAL' },
      { name: 'value', type: 'NUMERIC' },
    ],
    rows,
    rowIds: rows.map((row) => row.id),
  };
  const worker = new Worker(
    pathToFileURL(resolve('tests/helpers/governedCaptureWorkerThread.ts')),
    {
      execArgv: [
        ...(process.allowedNodeEnvironmentFlags.has('--experimental-transform-types')
          ? ['--experimental-transform-types']
          : process.allowedNodeEnvironmentFlags.has('--experimental-strip-types')
            ? ['--experimental-strip-types']
            : []),
        '--import',
        pathToFileURL(resolve('tests/helpers/runtimeBridgeEnvRegister.mjs')).href,
      ],
    }
  );
  let port: WorkerAnalyticalPort | undefined;
  let surface: RepresentationSurface | undefined;
  let transition: SemanticDetailTransition | undefined;
  try {
    const [ready] = await once(worker, 'message');
    expect(ready).toEqual({ hostReady: true });
    const probedMessage = once(worker, 'message');
    worker.postMessage({ probe: { payload } });
    const [probe] = await probedMessage;
    const fingerprint: string = probe.probed.fingerprint;
    expect(fingerprint).toBeTruthy();
    const posted: unknown[] = [];
    const transport: WorkerTransport = {
      onmessage: null,
      onerror: null,
      postMessage(message) {
        posted.push(message);
        worker.postMessage(message);
      },
    };
    worker.on('message', (data) => transport.onmessage?.({ data } as MessageEvent));
    worker.on('error', (error) => transport.onerror?.(error));
    port = new WorkerAnalyticalPort(transport);
    const dataset = { fingerprint, version: 1 };
    const generation = 1;
    await port.registerDataset({
      registrationId: 'mbi-02-register',
      dataset,
      generation,
      payload: { type: 'json', data: payload },
    });
    const request: AggregateEmbodimentRequestV1 = {
      schemaVersion: 1,
      candidateId: 'AGGREGATE_VOLUME',
      groupingField: 'group',
      measure: { function: 'SUM', field: 'value' },
      decisionId: DECISION,
    };
    const result = await port.execute<SemanticEmbodimentEnvelopeV1>({
      requestId: 'mbi-02-aggregate',
      operation: 'semanticEmbodiment',
      dataset,
      generation,
      params: { ...request },
    });
    expect(result.error).toBeFalsy();
    const envelope = result.value;
    expect(envelope?.datasetFingerprint).toBe(fingerprint);
    expect(envelope?.provenance.decisionId).toBe(DECISION);
    expect(envelope?.approximation).toMatchObject({ mode: 'EXACT', representedRowCount: 1000 });
    if (
      !envelope ||
      envelope.result.status !== 'READY' ||
      envelope.result.payload.kind !== 'AGGREGATE_VOLUME'
    ) {
      throw new Error('Expected authoritative READY aggregate envelope');
    }
    const sums = { A: 250, B: 500, C: 750, D: 1000 };
    expect(envelope.result.payload.data.groups).toHaveLength(4);
    expect(
      Object.fromEntries(
        envelope.result.payload.data.groups.map((group) => [group.key, group.aggregateValue])
      )
    ).toEqual(sums);
    expect(envelope.result.payload.data.groups.every((group) => group.count === 250)).toBe(true);
    expect(
      envelope.result.payload.data.groups.reduce(
        (sum, group) => sum + (group.aggregateValue ?? NaN),
        0
      )
    ).toBe(2500);

    const scene = new THREE.Scene();
    const registered = new Map<THREE.Mesh, RepresentationInteractableOptions>();
    const noop = () => undefined;
    surface = new RepresentationSurface(
      {
        scene,
        cameraGroup: new THREE.Group(),
        analystAnchor: new THREE.Group(),
        getColorblindMode: () => 'none',
        getFactProvider: () => ({ facts: () => facts }),
        addUpdatable: noop,
        removeUpdatable: noop,
        addInteractable: (mesh, options) => {
          registered.set(mesh, options);
        },
        removeInteractable: (mesh) => {
          registered.delete(mesh);
        },
        addDiagnosticPanel: noop,
        removeDiagnosticPanel: noop,
        setTooltipTargets: noop,
        clearStructureHandles: noop,
        rebuildStructureHandles: noop,
        onSelectNode: noop,
      },
      {
        createDiagnostic: () =>
          ({
            mesh: new THREE.Group(),
            dispose: noop,
            render: noop,
          }) as unknown as MonetaDiagnosticHUD,
      }
    );
    const decision = {
      id: DECISION,
      chosenCandidateId: 'AGGREGATE_VOLUME',
      decisionStatus: 'DECISIVE',
      utilityScore: 0,
      embodiment: {
        primaryLayout: 'GRID_3D',
        primaryGeometry: 'AGGREGATE_BARS',
        primaryBehavior: 'STATIC',
        primaryInteraction: 'INSPECT_CELL',
      },
    } as unknown as RepresentationDecision;
    const node = surface.replace({ topology: 'TABULAR', semanticEmbodiment: envelope }, decision);
    expect(node.artifact?.nodeMeshes).toHaveLength(4);
    expect(registered.size).toBe(4);
    expect(scene.children).toContain(node.group);
    const parentGroup = node.group!;
    const parentMeshes = [...node.artifact!.nodeMeshes];
    // Copy numeric geometry and transforms rather than retaining mutable aliases.
    // A renderer that reuses the same Mesh while altering its geometry must fail.
    const geometryState = (mesh: THREE.Mesh) => ({
      position: mesh.position.toArray(),
      quaternion: mesh.quaternion.toArray(),
      scale: mesh.scale.toArray(),
      vertices: Array.from(mesh.geometry.getAttribute('position').array),
      indices: mesh.geometry.index ? Array.from(mesh.geometry.index.array) : null,
    });
    const originalParents = parentMeshes.map((mesh) => ({
      mesh,
      geometry: mesh.geometry,
      state: geometryState(mesh),
    }));
    const originalGroupTransform = {
      position: parentGroup.position.toArray(),
      quaternion: parentGroup.quaternion.toArray(),
      scale: parentGroup.scale.toArray(),
    };
    const assertOriginalParentGeometry = () => {
      expect(node.group).toBe(parentGroup);
      expect(scene.children).toContain(parentGroup);
      expect({
        position: parentGroup.position.toArray(),
        quaternion: parentGroup.quaternion.toArray(),
        scale: parentGroup.scale.toArray(),
      }).toEqual(originalGroupTransform);
      expect(node.artifact!.nodeMeshes).toHaveLength(originalParents.length);
      for (const [index, original] of originalParents.entries()) {
        const current = node.artifact!.nodeMeshes[index];
        expect(current).toBe(original.mesh);
        expect(current.parent).toBe(parentGroup);
        expect(current.geometry).toBe(original.geometry);
        expect(geometryState(current)).toEqual(original.state);
      }
    };
    const authority = {
      executionPort: port,
      generation,
      datasetVersion: 1,
      datasetFingerprint: fingerprint,
      sessionId: 'mbi-02',
    };
    transition = new SemanticDetailTransition(surface, authority);

    for (const [group, sum] of Object.entries(sums)) {
      const parent = parentMeshes.find((mesh) => mesh.userData.category === group)!;
      expect(parent).toBeDefined();
      expect(parent.userData).toMatchObject({
        count: 250,
        aggregateValue: sum,
        representationKind: 'AGGREGATE_VOLUME',
        provenance: { decisionId: DECISION },
      });
      const semanticGroup = envelope.result.payload.data.groups.find((item) => item.key === group)!;
      expect(parent.userData.semanticId).toBe(semanticGroup.semanticId);
      // Actual mesh geometry, not merely its metadata, must encode the documented
      // min-to-max visual scale. This is ordinal/normalized, not a zero-baseline ratio claim.
      parent.geometry.computeBoundingBox();
      const height = parent.geometry.boundingBox!.getSize(new THREE.Vector3()).y;
      expect(height).toBeCloseTo(0.3 + 3.2 * ((sum - 250) / 750), 5);
      const members = rows.filter((row) => row.group === group);
      expect(members).toHaveLength(250);
      const select = registered.get(parent)?.onSelect;
      expect(select).toBeTypeOf('function');
      const beforeSelect = posted.length;
      select!(parent);
      await vi.waitFor(() => expect(transition!.snapshot.status).toBe('READY'), { timeout: 5000 });
      expect(posted.slice(beforeSelect)).toEqual([
        expect.objectContaining({
          type: 'EXECUTE',
          request: expect.objectContaining({
            operation: 'semanticDetail',
            dataset,
            generation,
            params: expect.objectContaining({
              request: expect.objectContaining({
                target: {
                  datasetFingerprint: fingerprint,
                  decisionId: DECISION,
                  representationFamily: 'AGGREGATE',
                  semanticObjectId: semanticGroup.semanticId,
                },
                offset: 0,
                limit: 256,
              }),
            }),
          }),
        }),
      ]);
      expect(transition.snapshot.returnedCount).toBe(250);
      expect(transition.snapshot.totalMemberCount).toBe(250);
      const expectedIds = members.map((row) => row.id).sort();
      expect([...transition.snapshot.observationIds].sort()).toEqual(expectedIds);
      const overlay = parentGroup.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)!;
      expect(overlay).toBeDefined();
      expect(overlay.userData).toMatchObject({
        datasetFingerprint: fingerprint,
        decisionId: DECISION,
        parentSemanticId: semanticGroup.semanticId,
      });
      const batch = overlay.children[0] as THREE.InstancedMesh;
      expect(batch.isInstancedMesh).toBe(true);
      expect(batch.count).toBe(250);
      expect([...batch.userData.observationIds].sort()).toEqual(expectedIds);
      expect(parentGroup.children).toContain(parent);
      assertOriginalParentGeometry();
      // Verify exact fields at a nontrivial offset, not just a cached overview.
      const member = members[123];
      const beforeInspect = posted.length;
      const inspection = await transition.inspectObservation(member.id);
      expect(posted.length).toBe(beforeInspect + 1);
      expect(posted[beforeInspect]).toMatchObject({
        type: 'EXECUTE',
        request: {
          operation: 'semanticDetail',
          dataset,
          generation,
          params: {
            request: {
              limit: 1,
              offset: transition.snapshot.observationIds.indexOf(member.id),
              target: { semanticObjectId: semanticGroup.semanticId },
            },
          },
        },
      });
      expect(inspection).toMatchObject({
        status: 'READY',
        observationId: member.id,
        fields: member,
        lineage: {
          datasetFingerprint: fingerprint,
          observationId: member.id,
          decisionId: DECISION,
          representationFamily: 'AGGREGATE',
          semanticObjectId: semanticGroup.semanticId,
          generation,
          datasetVersion: 1,
        },
        sourceProvenance: { status: 'UNAVAILABLE' },
      });
      const wrong = rows.find((row) => row.group !== group)!;
      const beforeWrong = posted.length;
      expect(await transition.inspectObservation(wrong.id)).toMatchObject({
        status: 'REFUSED',
        observationId: wrong.id,
      });
      expect(posted.length).toBe(beforeWrong);
      select!(parent);
      expect(posted.length).toBe(beforeWrong);
      expect(transition.snapshot.status).toBe('IDLE');
      expect(parentGroup.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)).toBeUndefined();
      assertOriginalParentGeometry();
      expect(surface.currentNode).toBe(node);
    }
    // Dataset identity mismatch must not dispatch a detail request.
    authority.datasetFingerprint = '0'.repeat(64);
    const beforeStale = posted.length;
    registered.get(parentMeshes[0])!.onSelect!(parentMeshes[0]);
    expect(transition.snapshot.status).toBe('REFUSED');
    expect(posted.length).toBe(beforeStale);
    expect(parentGroup.getObjectByName(SEMANTIC_DETAIL_OVERLAY_NAME)).toBeUndefined();
    authority.datasetFingerprint = fingerprint;
    registered.get(parentMeshes[0])!.onSelect!(parentMeshes[0]);
    await vi.waitFor(() => expect(transition!.snapshot.status).toBe('READY'), { timeout: 5000 });
    expect(transition.snapshot.returnedCount).toBe(250);
    expect([...transition.snapshot.observationIds].sort()).toEqual(
      rows
        .filter((row) => row.group === parentMeshes[0].userData.category)
        .map((row) => row.id)
        .sort()
    );
    // Only the original registration may transport raw rows; refinement uses identity and bounded parameters.
    expect(
      posted.filter((message) => (message as { type?: string }).type === 'REGISTER')
    ).toHaveLength(1);
    for (const message of posted.filter(
      (message) => (message as { type?: string }).type === 'EXECUTE'
    )) {
      expect(JSON.stringify(message)).not.toContain('"rows"');
    }
  } finally {
    transition?.dispose();
    surface?.dispose();
    port?.dispose();
    await worker.terminate();
  }
}
