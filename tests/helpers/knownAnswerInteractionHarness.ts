import { once } from 'node:events';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import * as THREE from 'three';
import { expect } from 'vitest';
import {
  WorkerAnalyticalPort,
  type WorkerTransport,
} from '../../src/atlas/ports/WorkerAnalyticalPort.ts';
import type { MonetaFacts } from '../../src/moneta/types.ts';
import type { MonetaTopologyNode } from '../../src/moneta/MonetaTopologyNode.ts';
import {
  RepresentationSurface,
  type RepresentationInteractableOptions,
} from '../../src/vr/presentation/representation/RepresentationSurface.ts';
import type { MonetaDiagnosticHUD } from '../../src/vr/ui/MonetaDiagnosticHUD.ts';

/** Test-only: the worker hosts production analytical.worker.ts and a separate WASM instance. */
export async function openKnownAnswerWorker(payload: unknown, sessionId: string) {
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
      registrationId: `${sessionId}-register`,
      dataset,
      generation,
      payload: { type: 'json', data: payload },
    });
    return {
      port,
      dataset,
      generation,
      fingerprint,
      posted,
      dispose: async () => {
        port?.dispose();
        await worker.terminate();
      },
    };
  } catch (error) {
    port?.dispose();
    await worker.terminate();
    throw error;
  }
}

/** Keep the production scene and selection callback, omit only diagnostic chrome/device input. */
export function createKnownAnswerSurface(facts: MonetaFacts) {
  const scene = new THREE.Scene();
  const registered = new Map<THREE.Mesh, RepresentationInteractableOptions>();
  const noop = () => undefined;
  const surface = new RepresentationSurface(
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
  return { scene, surface, registered };
}

/** Copy geometry/transform values; do not compare only mutable object aliases. */
export function snapshotKnownAnswerParent(scene: THREE.Scene, node: MonetaTopologyNode) {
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
  return assertOriginalParentGeometry;
}
