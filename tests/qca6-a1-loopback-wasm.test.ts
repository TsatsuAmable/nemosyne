/** QCA6-A1: synthetic, test-only loopback. No product transport or device claim. */
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it } from 'vitest';
import type { DatasetJSON } from '../src/data/types.ts';
import type {
  AnalyticalExecutionRequest,
  AnalyticalExecutionResult,
  AnalyticalWorkerDiagnostic,
} from '../src/atlas/ports/AnalyticalExecutionPort.ts';
import type {
  DensityEmbodimentRequestV1,
  SemanticEmbodimentEnvelopeV1,
} from '../src/moneta/representation/SemanticEmbodimentPayload.ts';
import type { SemanticDetailEnvelopeV1 } from '../src/moneta/representation/SemanticDrillDown.ts';

const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const fixtures = {
  'smoke.csv': '9cee930cf858eb8abe8d2a8b42bbb72dcaa32ea13802de1efec86c196198e78a',
  'row-permuted.csv': '82383562240d448d4ad96a28a4abacd5ae0df54e1f70489e5e4768270a519399',
  'irrelevant-column.csv': '4351fb2f33527a5ba63c8e97315423ba8853ddd36284d6bf123a97cf477e1bf7',
} as const;
const fixedModel = {
  version: 'qca6-a1-test-only-fixed-density-v1',
  candidateId: 'DENSITY_FIELD',
  measureFieldX: 'x',
  measureFieldY: 'y',
  binsX: 10,
  binsY: 10,
} as const;
const modelHash = sha(JSON.stringify(fixedModel));
const plan: DensityEmbodimentRequestV1 = {
  schemaVersion: 1,
  candidateId: fixedModel.candidateId,
  measureFieldX: fixedModel.measureFieldX,
  measureFieldY: fixedModel.measureFieldY,
  binsX: fixedModel.binsX,
  binsY: fixedModel.binsY,
  decisionId: 'qca6-a1-forced-density',
  decisionModelVersion: fixedModel.version,
  decisionModelArtifactHash: modelHash,
};
const buildIdentity = () => ({
  wasmSha256: sha(readFileSync('wasm/pkg/nemosyne_wasm_bg.wasm')),
  glueSha256: sha(readFileSync('wasm/pkg/nemosyne_wasm.js')),
  workerSha256: sha(readFileSync('src/atlas/ports/analytical.worker.ts')),
});
type Build = ReturnType<typeof buildIdentity>;

function loadFixture(name: keyof typeof fixtures): DatasetJSON {
  const bytes = readFileSync(resolve('tests/fixtures/qca6', name));
  expect(sha(bytes)).toBe(fixtures[name]);
  const [header, ...lines] = bytes.toString('utf8').trimEnd().split(/\r?\n/);
  const extra = name === 'irrelevant-column.csv';
  expect(header).toBe(extra ? 'id,x,y,metamorphic_control' : 'id,x,y');
  const rows = lines.map((line) => {
    const [id, x, y, control] = line.split(',');
    expect(line.split(',')).toHaveLength(extra ? 4 : 3);
    expect(id).toMatch(/^\d+$/);
    expect(['-10', '10']).toContain(x);
    expect(y).toBe('0');
    if (extra) expect(control).toMatch(/^control-\d+$/);
    return { id, x: Number(x), y: Number(y), ...(extra ? { metamorphic_control: control } : {}) };
  });
  expect(rows).toHaveLength(1000);
  expect(new Set(rows.map((row) => row.id)).size).toBe(1000);
  return {
    name,
    columns: [
      { name: 'id', type: 'CATEGORICAL' },
      { name: 'x', type: 'NUMERIC' },
      { name: 'y', type: 'NUMERIC' },
      ...(extra ? [{ name: 'metamorphic_control', type: 'CATEGORICAL' as const }] : []),
    ],
    rows,
    rowIds: rows.map((row) => row.id),
  };
}

type WorkerReply<T = unknown> = {
  type?: string;
  hostReady?: boolean;
  probed?: { fingerprint: string; kernelVersion: string };
  registrationId?: string;
  datasetFingerprint?: string;
  generation?: number;
  result?: AnalyticalExecutionResult<T>;
  diagnostic?: AnalyticalWorkerDiagnostic;
};
const workers = new Set<Worker>();
const servers = new Set<Server>();
afterEach(async () => {
  await Promise.all(
    [...servers].map(
      (server) =>
        new Promise<void>((done) => {
          server.close(() => done());
          server.closeAllConnections();
        })
    )
  );
  servers.clear();
  await Promise.all([...workers].map((worker) => worker.terminate()));
  workers.clear();
});

// Single outstanding request per worker. The actual analytical worker and
// Rust/WASM, not a mock nor a JS density implementation, produce both results.
function exchange<T>(
  worker: Worker,
  predicate: (reply: WorkerReply<T>) => boolean,
  message?: unknown
) {
  return new Promise<WorkerReply<T>>((res, rej) => {
    const cleanup = () => {
      clearTimeout(timeout);
      worker.off('message', receive);
      worker.off('error', fail);
      worker.off('exit', exited);
    };
    const fail = (error: Error) => {
      cleanup();
      rej(error);
    };
    const exited = (code: number) => fail(new Error('Worker exited: ' + code));
    const receive = (reply: WorkerReply<T>) => {
      if (!predicate(reply)) return;
      cleanup();
      res(reply);
    };
    const timeout = setTimeout(() => fail(new Error('Worker response timeout')), 15000);
    worker.on('message', receive);
    worker.once('error', fail);
    worker.once('exit', exited);
    if (message !== undefined) worker.postMessage(message);
  });
}

async function resident(payload: DatasetJSON, generation: number, build: Build) {
  const worker = new Worker(resolve('tests/helpers/governedCaptureWorkerThread.ts'), {
    workerData: { resourceDiagnostics: true },
    execArgv: [
      ...(process.allowedNodeEnvironmentFlags.has('--experimental-transform-types')
        ? ['--experimental-transform-types']
        : ['--experimental-strip-types']),
      '--import',
      pathToFileURL(resolve('tests/helpers/runtimeBridgeEnvRegister.mjs')).href,
    ],
  });
  workers.add(worker);
  await exchange(worker, (m) => m.hostReady === true);
  const { probed } = await exchange(worker, (m) => !!m.probed, { probe: { payload } });
  expect(probed?.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  expect(probed?.kernelVersion).toBeTruthy();
  const fingerprint = probed!.fingerprint;
  const dataset = { fingerprint, version: 1 };
  const reg = await exchange(worker, (m) => m.registrationId === 'qca6-register', {
    type: 'REGISTER',
    registration: {
      registrationId: 'qca6-register',
      dataset,
      generation,
      payload: { type: 'json', data: payload },
    },
  });
  expect(reg.type).toBe('REGISTERED');
  expect(reg.datasetFingerprint).toBe(fingerprint);
  expect(reg.generation).toBe(generation);

  let sequence = 0;
  async function execute<T>(
    operation: AnalyticalExecutionRequest['operation'],
    params: Record<string, unknown>
  ) {
    const requestId = 'worker-' + ++sequence;
    const req: AnalyticalExecutionRequest = { requestId, generation, dataset, operation, params };
    const reply = await exchange<T>(worker, (m) => m.result?.requestId === requestId, {
      type: 'EXECUTE',
      request: req,
    });
    expect(reply.type).toBe('RESULT');
    expect(reply.result).toMatchObject({
      requestId,
      generation,
      datasetFingerprint: fingerprint,
      datasetVersion: 1,
    });
    expect(reply.result?.error).toBeUndefined();
    expect(reply.result?.value).not.toBeNull();
    expect(reply.diagnostic).toMatchObject({
      id: requestId,
      phase: 'execution',
      operation,
      resultKind: 'scalar',
    });
    const kernelMs = reply.diagnostic!.timingMs.kernel!;
    expect(Number.isFinite(kernelMs) && kernelMs >= 0).toBe(true);
    return { value: reply.result!.value as T, kernelMs };
  }
  const { value: density } = await execute<SemanticEmbodimentEnvelopeV1>('semanticEmbodiment', {
    ...plan,
  });
  expect(density.datasetFingerprint).toBe(fingerprint);
  expect(density.provenance).toMatchObject({
    kernelVersion: probed!.kernelVersion,
    decisionId: plan.decisionId,
    decisionModelVersion: fixedModel.version,
    decisionModelArtifactHash: modelHash,
  });
  expect(density.result.status).toBe('READY');
  if (density.result.status !== 'READY' || density.result.payload.kind !== 'BINNED_DENSITY') {
    throw new Error('Expected Rust binned density');
  }
  const grid = density.result.payload.data;
  expect(grid.grid).toHaveLength(100);
  expect(grid.binsX).toBe(10);
  expect(grid.binsY).toBe(10);

  async function detail(target: string, offset: number, limit: number) {
    const req = {
      schemaVersion: 1,
      target: {
        datasetFingerprint: fingerprint,
        decisionId: plan.decisionId,
        representationFamily: 'DENSITY',
        semanticObjectId: target,
      },
      offset,
      limit,
      investigationContext: 'QCA6-A1 synthetic loopback parity',
    };
    const result = await execute<SemanticDetailEnvelopeV1>('semanticDetail', {
      request: req,
      embodimentRequest: plan,
    });
    expect(result.value).toMatchObject({ schemaVersion: 1, generation, request: req });
    return result;
  }
  return { worker, fingerprint, generation, build, density, grid, detail };
}
type Resident = Awaited<ReturnType<typeof resident>>;

type Selection = {
  v: 1;
  type: 'DETAIL';
  session: string;
  hostEpoch: string;
  connectionEpoch: string;
  binding: string;
  requestId: string;
  decisionId: string;
  target: string;
  offset: number;
  limit: number;
};
const allowedTargets = new Set(
  Array.from({ length: 100 }, (_, i) => 'density-cell:' + Math.floor(i / 10) + '-' + (i % 10))
);
const MAX_REQUEST_BYTES = 2048;
const MAX_RESPONSE_BYTES = 32768;

// Explicit projection: never serialize Rust's compactViews (full row maps).
// Provenance is the kernel's density envelope provenance, not a fabricated
// detail-specific kernel ledger entry (the detail ABI has no such entry).
function bounded(host: Resident, envelope: SemanticDetailEnvelopeV1) {
  const result = envelope.result;
  const view =
    result.status === 'READY'
      ? {
          status: result.status,
          totalMemberCount: result.totalMemberCount,
          returnedCount: result.returnedCount,
          observationIds: [...result.observationIds],
        }
      : {
          status: result.status,
          refusal: { code: result.refusal.code, message: result.refusal.message },
        };
  return {
    datasetFingerprint: envelope.request.target.datasetFingerprint,
    generation: envelope.generation,
    decisionId: envelope.request.target.decisionId,
    target: envelope.request.target.semanticObjectId,
    offset: envelope.request.offset,
    limit: envelope.request.limit,
    provenance: {
      kernelVersion: host.density.provenance.kernelVersion,
      algorithmVersion: host.density.provenance.algorithmVersion,
      decisionId: host.density.provenance.decisionId,
      decisionModelVersion: host.density.provenance.decisionModelVersion,
      decisionModelArtifactHash: host.density.provenance.decisionModelArtifactHash,
    },
    view,
  };
}

type Reply = {
  selection: Selection;
  build: Build;
  detail: ReturnType<typeof bounded>;
  timing: { queueMs: number; kernelMs: number };
};
type Wire = {
  status: number;
  raw: string;
  requestBytes: number;
  responseBytes: number;
  rttMs: number;
  selection: Pick<
    Selection,
    'requestId' | 'hostEpoch' | 'connectionEpoch' | 'decisionId' | 'target' | 'offset' | 'limit'
  >;
};

async function loopback(host: Resident) {
  const binding = {
    v: 1 as const,
    type: 'DETAIL' as const,
    session: randomUUID(),
    hostEpoch: randomUUID(),
    connectionEpoch: randomUUID(),
    binding: randomUUID(),
    decisionId: plan.decisionId!,
  };
  const stringKeys = [...Object.keys(binding), 'requestId', 'target', 'offset', 'limit'].sort();
  let queue = Promise.resolve();
  const seen = new Set<string>();
  let executions = 0;
  const server = createServer(async (req, res) => {
    const send = (status: number, value: unknown) => {
      const bytes = Buffer.from(JSON.stringify(value), 'utf8');
      if (bytes.length > MAX_RESPONSE_BYTES) throw new Error('Response limit');
      res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': bytes.length });
      res.end(bytes);
    };
    try {
      if (req.method !== 'POST' || req.url !== '/detail') return send(404, { error: 'route' });
      const chunks: Buffer[] = [];
      let length = 0;
      for await (const part of req) {
        const chunk = Buffer.from(part);
        length += chunk.length;
        if (length > MAX_REQUEST_BYTES) return send(413, { error: 'size' });
        chunks.push(chunk);
      }
      const input = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Selection;
      if (
        !input ||
        typeof input !== 'object' ||
        Object.keys(input).sort().join() !== stringKeys.join() ||
        !Object.entries(binding).every(([k, v]) => input[k as keyof Selection] === v) ||
        typeof input.requestId !== 'string' ||
        !/^[\w-]{1,64}$/.test(input.requestId) ||
        !allowedTargets.has(input.target) ||
        !Number.isSafeInteger(input.offset) ||
        input.offset < 0 ||
        input.offset > 1000 ||
        !Number.isSafeInteger(input.limit) ||
        input.limit < 1 ||
        input.limit > 256 ||
        seen.has(input.requestId)
      ) {
        return send(409, { error: 'binding-or-selection' });
      }
      seen.add(input.requestId);
      const queued = performance.now();
      const task = queue.then(async () => {
        const queueMs = performance.now() - queued;
        executions += 1;
        const { value, kernelMs } = await host.detail(input.target, input.offset, input.limit);
        const reply: Reply = {
          selection: input,
          build: host.build,
          detail: bounded(host, value),
          timing: { queueMs, kernelMs },
        };
        send(200, reply);
      });
      queue = task.catch(() => {});
      await task;
    } catch {
      if (!res.headersSent) send(500, { error: 'experiment-failed' });
      else res.destroy();
    }
  });
  servers.add(server);
  await new Promise<void>((res, rej) => {
    server.once('error', rej);
    server.listen(0, '127.0.0.1', () => res());
  });
  const address = server.address();
  if (!address || typeof address === 'string' || address.address !== '127.0.0.1')
    throw new Error('Not loopback');
  const port = address.port;
  const selection = (target: string, offset = 0, limit = 256): Selection => ({
    ...binding,
    requestId: randomUUID(),
    target,
    offset,
    limit,
  });
  function post(input: Selection & { fields?: string[] }): Promise<Wire> {
    const bytes = Buffer.from(JSON.stringify(input), 'utf8');
    const started = performance.now();
    return new Promise((res, rej) => {
      const req = request(
        {
          method: 'POST',
          hostname: '127.0.0.1',
          port,
          path: '/detail',
          headers: { 'Content-Type': 'application/json', 'Content-Length': bytes.length },
        },
        (response) => {
          const chunks: Buffer[] = [];
          response.on('data', (chunk: Buffer) => chunks.push(chunk));
          response.on('error', rej);
          response.on('end', () => {
            const buffer = Buffer.concat(chunks);
            expect(buffer.length).toBe(Number(response.headers['content-length']));
            res({
              status: response.statusCode!,
              raw: buffer.toString('utf8'),
              requestBytes: bytes.length,
              responseBytes: buffer.length,
              rttMs: performance.now() - started,
              selection: {
                requestId: input.requestId,
                hostEpoch: input.hostEpoch,
                connectionEpoch: input.connectionEpoch,
                decisionId: input.decisionId,
                target: input.target,
                offset: input.offset,
                limit: input.limit,
              },
            });
          });
        }
      );
      req.on('error', rej);
      req.setTimeout(20000, () => req.destroy(new Error('HTTP timeout')));
      req.end(bytes);
    });
  }
  return {
    selection,
    post,
    executions: () => executions,
    close: async () => {
      await new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
      });
      servers.delete(server);
    },
  };
}

function verified(wire: Wire, input: Selection, host: Resident): Reply {
  expect(wire.status).toBe(200);
  expect(wire.responseBytes).toBeLessThanOrEqual(MAX_RESPONSE_BYTES);
  expect(wire.raw).not.toMatch(
    /compactViews|metamorphic_control|control-\d+|datasetPayload|rowIds|"rows"|"handle"|\.csv/
  );
  const result = JSON.parse(wire.raw) as Reply;
  expect(Object.keys(result).sort()).toEqual(['build', 'detail', 'selection', 'timing']);
  expect(Object.keys(result.detail).sort()).toEqual([
    'datasetFingerprint',
    'decisionId',
    'generation',
    'limit',
    'offset',
    'provenance',
    'target',
    'view',
  ]);
  expect(Object.keys(result.detail.view).sort()).toEqual(
    result.detail.view.status === 'READY'
      ? ['observationIds', 'returnedCount', 'status', 'totalMemberCount']
      : ['refusal', 'status']
  );
  expect(result.detail.provenance).toEqual(host.density.provenance);
  expect(Object.keys(result.timing).sort()).toEqual(['kernelMs', 'queueMs']);
  if (result.detail.view.status === 'READY') {
    expect(result.detail.view.observationIds.every((id) => typeof id === 'string')).toBe(true);
    expect(result.detail.view.returnedCount).toBe(result.detail.view.observationIds.length);
    expect(result.detail.view.returnedCount).toBeLessThanOrEqual(input.limit);
    expect(result.detail.view.totalMemberCount).toBeLessThanOrEqual(1000);
    expect(result.detail.view.returnedCount).toBe(
      Math.min(input.limit, Math.max(0, result.detail.view.totalMemberCount - input.offset))
    );
    expect(new Set(result.detail.view.observationIds).size).toBe(result.detail.view.returnedCount);
  } else {
    expect(result.detail.view.status).toBe('REFUSED');
    expect(Object.keys(result.detail.view.refusal).sort()).toEqual(['code', 'message']);
  }
  expect(result.detail).toMatchObject({
    decisionId: input.decisionId,
    target: input.target,
    offset: input.offset,
    limit: input.limit,
  });
  expect(result.selection).toEqual(input);
  expect(result.build).toEqual(host.build);
  expect(result.detail.datasetFingerprint).toBe(host.fingerprint);
  expect(result.detail.generation).toBe(host.generation);
  expect(result.timing.queueMs >= 0 && Number.isFinite(result.timing.queueMs)).toBe(true);
  expect(result.timing.kernelMs >= 0 && Number.isFinite(result.timing.kernelMs)).toBe(true);
  return result;
}
// Evidence logs include no observation IDs, values, or rows.
function evidence(
  label: string,
  wire: Wire,
  reply: Reply | null,
  disposition: string,
  directKernelMs?: number,
  rejectedBuild?: Build
) {
  if (!reply) {
    expect(wire.status).toBe(409);
    expect(JSON.parse(wire.raw)).toEqual({ error: 'binding-or-selection' });
    expect(rejectedBuild).toBeDefined();
  }
  console.info(
    'QCA6-A1',
    JSON.stringify({
      label,
      requestBytes: wire.requestBytes,
      responseBytes: wire.responseBytes,
      rttMs: wire.rttMs,
      httpStatus: wire.status,
      disposition,
      selection: wire.selection,
      ...(reply
        ? {
            build: reply.build,
            fingerprint: reply.detail.datasetFingerprint,
            target: reply.detail.target,
            offset: reply.detail.offset,
            limit: reply.detail.limit,
            provenance: reply.detail.provenance,
            timing: reply.timing,
            directKernelMs,
          }
        : { build: rejectedBuild, timing: null, error: 'binding-or-selection' }),
    })
  );
}

// Client adoption requires the complete current selection (including request
// identity for ABA) and current host-issued binding/epoch, not target equality.
function expectedAuthority(host: Resident) {
  // Out-of-band pre-established test binding metadata; no resident handles,
  // payload, or host API are made available to the adoption fence.
  return {
    generation: host.generation,
    fingerprint: host.fingerprint,
    build: host.build,
    provenance: host.density.provenance,
  };
}
class ViewFence {
  current: Selection | null = null;
  view: Reply['detail'] | null = null;
  constructor(private host: ReturnType<typeof expectedAuthority>) {}
  rebind(host: ReturnType<typeof expectedAuthority>) {
    this.host = host;
    this.current = null;
    this.view = null;
  }
  select(input: Selection) {
    this.current = input;
  }
  adopt(reply: Reply) {
    if (
      !this.current ||
      !Object.entries(this.current).every(
        ([k, v]) => reply.selection[k as keyof Selection] === v
      ) ||
      reply.detail.generation !== this.host.generation ||
      reply.detail.datasetFingerprint !== this.host.fingerprint ||
      reply.detail.decisionId !== this.current.decisionId ||
      reply.detail.target !== this.current.target ||
      reply.detail.offset !== this.current.offset ||
      reply.detail.limit !== this.current.limit ||
      JSON.stringify(reply.build) !== JSON.stringify(this.host.build) ||
      Object.entries(this.host.provenance).some(
        ([key, value]) =>
          reply.detail.provenance[key as keyof Reply['detail']['provenance']] !== value
      )
    )
      return false;
    this.view = reply.detail;
    return true;
  }
}

describe('QCA6-A1: independent production workers, synthetic loopback only', () => {
  it('preserves ordered pages, density provenance, refusal and ABA/restart fences', async () => {
    const build = buildIdentity();
    // Hash every source before any analytical run.
    const inputs = Object.keys(fixtures).map((name) => loadFixture(name as keyof typeof fixtures));
    console.info(
      'QCA6-A1 identities',
      JSON.stringify({ build, fixtures, plan, model: fixedModel })
    );
    const fingerprints = new Set<string>();
    for (const payload of inputs) {
      const direct = await resident(payload, 1, build);
      const host = await resident(payload, 1, build);
      expect(direct.worker.threadId).not.toBe(host.worker.threadId);
      expect(direct.fingerprint).toBe(host.fingerprint);
      fingerprints.add(host.fingerprint);
      expect(host.density).toEqual(direct.density);
      expect(host.grid.domainX).toEqual({ min: -10, max: 10 });
      expect(host.grid.domainY).toEqual({ min: 0, max: 0 });
      expect(host.grid.counts).toEqual({ sourceCount: 1000, validCount: 1000, excludedCount: 0 });
      expect(
        host.grid.grid
          .filter((c) => c.count > 0)
          .map((c) => [c.semanticId, c.count])
          .sort()
      ).toEqual([
        ['density-cell:0-9', 500],
        ['density-cell:9-9', 500],
      ]);
      const transport = await loopback(host);
      for (const [target, x] of [
        ['density-cell:0-9', -10],
        ['density-cell:9-9', 10],
      ] as const) {
        const ids: string[] = [];
        for (const offset of [0, 256]) {
          const input = transport.selection(target, offset);
          const local = await direct.detail(target, offset, 256);
          if (local.value.result.status !== 'READY') throw new Error('Direct detail refused');
          if (payload.name === 'irrelevant-column.csv') {
            // Demonstrate the source really contains the forbidden field before projection.
            expect(local.value.result.compactViews?.[0]).toHaveProperty('metamorphic_control');
          }
          const wire = await transport.post(input);
          const remote = verified(wire, input, host);
          expect(remote.detail).toEqual(bounded(direct, local.value));
          expect(remote.detail.view.status).toBe('READY');
          if (remote.detail.view.status !== 'READY') throw new Error('Remote detail refused');
          expect(remote.detail.view.totalMemberCount).toBe(500);
          expect(remote.detail.view.returnedCount).toBe(offset === 0 ? 256 : 244);
          ids.push(...remote.detail.view.observationIds);
          evidence(payload.name, wire, remote, 'parity', local.kernelMs);
        }
        expect(ids).toEqual(payload.rows.filter((r) => r.x === x).map((r) => r.id));
        expect(new Set(ids).size).toBe(500);
      }

      if (payload.name === 'smoke.csv') {
        const a = transport.selection('density-cell:0-9');
        const b = transport.selection('density-cell:9-9');
        const a2 = transport.selection('density-cell:0-9');
        expect({ ...a2, requestId: a.requestId }).toEqual(a);
        const fence = new ViewFence(expectedAuthority(host));
        fence.select(a);
        const heldWire = await transport.post(a);
        const held = verified(heldWire, a, host);
        fence.select(b);
        const bWire = await transport.post(b);
        const bReply = verified(bWire, b, host);
        expect(fence.adopt(bReply)).toBe(true);
        evidence('ABA-B', bWire, bReply, 'adopted');
        fence.select(a2);
        const latestWire = await transport.post(a2);
        const latest = verified(latestWire, a2, host);
        expect(fence.adopt(latest)).toBe(true);
        expect(held.detail).toEqual(latest.detail);
        expect(fence.adopt(held)).toBe(false);
        expect(fence.view).toEqual(latest.detail);
        evidence('ABA-A2', latestWire, latest, 'adopted');
        evidence('ABA-first-A', heldWire, held, 'discarded-stale');

        const previousExecutions = transport.executions();
        const forbidden = await transport.post({
          ...transport.selection(a.target),
          fields: ['metamorphic_control'],
        });
        expect(forbidden.status).toBe(409);
        evidence('field-injection', forbidden, null, 'rejected', undefined, host.build);
        const replay = await transport.post(a);
        expect(replay.status).toBe(409);
        evidence('same-connection-replay', replay, null, 'rejected', undefined, host.build);
        const changedDecision = await transport.post({
          ...transport.selection(a.target),
          decisionId: 'changed',
        });
        expect(changedDecision.status).toBe(409);
        evidence('changed-decision', changedDecision, null, 'rejected', undefined, host.build);
        expect(transport.executions()).toBe(previousExecutions);
        await transport.close();

        await host.worker.terminate();
        workers.delete(host.worker);
        const restarted = await resident(payload, 2, build);
        const replacement = await loopback(restarted);
        const replayAfterRestart = await replacement.post(a);
        expect(replayAfterRestart.status).toBe(409);
        evidence(
          'restart-old-binding',
          replayAfterRestart,
          null,
          'rejected',
          undefined,
          restarted.build
        );
        expect(replacement.executions()).toBe(0);
        const newInput = replacement.selection(a.target);
        const newWire = await replacement.post(newInput);
        const newReply = verified(newWire, newInput, restarted);
        fence.rebind(expectedAuthority(restarted));
        fence.select(newInput);
        expect(fence.adopt(newReply)).toBe(true);
        expect(fence.adopt(held)).toBe(false);
        expect(
          fence.adopt({ ...newReply, detail: { ...newReply.detail, generation: host.generation } })
        ).toBe(false);
        expect(
          fence.adopt({
            ...newReply,
            detail: {
              ...newReply.detail,
              provenance: { ...newReply.detail.provenance, kernelVersion: 'forged' },
            },
          })
        ).toBe(false);
        expect(fence.view).toEqual(newReply.detail);
        await replacement.close();
        evidence('restart-current', newWire, newReply, 'adopted');
      }
    }
    // Canonical Rust fingerprint includes source name, ordered values and schema.
    expect(fingerprints.size).toBe(inputs.length);
    const rows = Array.from({ length: 1001 }, (_, i) => ({ id: 'over-' + i, x: 0, y: 0 }));
    const oversized: DatasetJSON = {
      name: 'synthetic-1001',
      columns: inputs[0].columns,
      rows,
      rowIds: rows.map((r) => r.id),
    };
    const direct = await resident(oversized, 1, build);
    const host = await resident(oversized, 1, build);
    expect(host.fingerprint).toBe(direct.fingerprint);
    expect(host.density).toEqual(direct.density);
    expect(host.grid.grid.filter((c) => c.count > 0).map((c) => [c.semanticId, c.count])).toEqual([
      ['density-cell:9-9', 1001],
    ]);
    const transport = await loopback(host);
    const input = transport.selection('density-cell:9-9', 0, 1);
    const local = await direct.detail(input.target, 0, 1);
    const wire = await transport.post(input);
    const remote = verified(wire, input, host);
    expect(remote.detail).toEqual(bounded(direct, local.value));
    expect(remote.detail.view).toMatchObject({
      status: 'REFUSED',
      refusal: { code: 'RESOURCE_LIMIT' },
    });
    evidence('resource-limit-1001', wire, remote, 'kernel-refusal', local.kernelMs);
    expect(buildIdentity()).toEqual(build);
  }, 120000);
});
