import { spawn } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest, canonical } from './contracts.mjs';
import { parseJson } from './json.mjs';
// Fixture safety bounds only. Provider operating/resource policy is still unselected.
export const FIXTURE_LIMITS = Object.freeze({
  phaseMs: 2000,
  outputBytes: 65536,
  pollMs: 50,
  killGraceMs: 100,
  closeWaitMs: 1000,
});
const worker = fileURLToPath(new URL('./fixture-worker.mjs', import.meta.url));
function adapterDigest() {
  return digest(
    canonical({
      node: process.version,
      files: [
        'runner.mjs',
        'fixture-worker.mjs',
        'fixture-store.mjs',
        'store.mjs',
        'sources.mjs',
        'contracts.mjs',
        'json.mjs',
      ].map((name) => [name, digest(readFileSync(new URL(name, import.meta.url)))]),
    })
  );
}
async function supervise(store, start, attempt, revision, signal) {
  const cwd = mkdtempSync(join(tmpdir(), 'nemosyne-fixture-worker-'));
  let child,
    closed = false,
    output = [],
    bytes = 0,
    failureReason = null,
    killTimer,
    closeTimer,
    pollTimer,
    phaseTimer;
  const outputHash = [];
  return new Promise((resolve, reject) => {
    function stop(reason) {
      if (failureReason || closed) return;
      failureReason = reason;
      if (child) {
        child.kill('SIGTERM');
        killTimer = setTimeout(() => {
          if (!closed) child.kill('SIGKILL');
        }, FIXTURE_LIMITS.killGraceMs);
        closeTimer = setTimeout(() => {
          if (!closed) done(false);
        }, FIXTURE_LIMITS.killGraceMs + FIXTURE_LIMITS.closeWaitMs);
      }
    }
    const onAbort = () => stop('supervisor interrupted');
    let settled = false;
    function done(provenClosed) {
      if (settled) return;
      settled = true;
      for (const timer of [killTimer, closeTimer, pollTimer, phaseTimer]) clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (provenClosed) rmSync(cwd, { recursive: true, force: true });
      if (!provenClosed) {
        reject(new Error('child close unproven; fixture custody retained'));
        return;
      }
      let result;
      try {
        if (!failureReason) {
          if (adapterDigest() !== revision) throw new Error('adapter changed');
          result = parseJson(Buffer.concat(output));
        }
      } catch {
        failureReason = 'fixture output refused';
      }
      resolve({
        ...(result ? { result } : {}),
        ...(failureReason ? { failureReason } : {}),
        outputDigest: digest(Buffer.concat(outputHash)),
        outputBytes: bytes,
        childClosed: true,
      });
    }
    try {
      child = spawn(process.execPath, [worker], {
        cwd,
        env: {},
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
        detached: false,
        windowsHide: true,
      });
      child.stdin.on('error', () => stop('worker input closed'));
      child.on('error', () => {
        failureReason = 'fixture launch failed';
      });
      child.on('close', (code, terminationSignal) => {
        closed = true;
        if (code !== 0 || terminationSignal) failureReason ??= 'fixture process failed';
        done(true);
      });
      const consume = (chunk, stderr) => {
        bytes += chunk.length;
        // Bounded retained bytes; total byte count can exceed the retention limit.
        const retained = Buffer.concat(outputHash).length;
        if (retained < FIXTURE_LIMITS.outputBytes)
          outputHash.push(chunk.subarray(0, FIXTURE_LIMITS.outputBytes - retained));
        if (stderr) stop('fixture stderr refused');
        else if (bytes <= FIXTURE_LIMITS.outputBytes) output.push(chunk);
        if (bytes > FIXTURE_LIMITS.outputBytes) stop('fixture output limit');
      };
      child.stdout.on('data', (chunk) => consume(chunk, false));
      child.stderr.on('data', (chunk) => consume(chunk, true));
      // PID is durable before the fixed worker receives permission/input to proceed.
      if (child.pid) {
        try {
          store.fixture.child(attempt.id, start.token, child.pid);
          if (signal?.aborted) stop('supervisor interrupted');
          else child.stdin.write(JSON.stringify(attempt.request) + '\n');
        } catch {
          stop('fixture dispatch authority refused');
        }
      }
      signal?.addEventListener('abort', onAbort, { once: true });
      phaseTimer = setTimeout(() => stop('fixture phase timeout'), FIXTURE_LIMITS.phaseMs);
      pollTimer = setInterval(() => {
        try {
          store.fixture.check(start.runId, start.token);
        } catch {
          stop('fixture task/source stopped');
        }
      }, FIXTURE_LIMITS.pollMs);
    } catch {
      failureReason = 'fixture launch failed';
      done(!child);
    }
  });
}
export async function runFixture({ store, envelope, signal }) {
  const start = store.fixture.start(envelope);
  if (start.replay) return { replay: true, task: store.getTask(envelope.payload.taskId) };
  const revision = adapterDigest();
  try {
    while (store.getTask(envelope.payload.taskId).fixtureRun.state === 'active') {
      if (signal?.aborted) {
        store.fixture.stop(start.runId, start.token, 'supervisor interrupted');
        break;
      }
      const attempt = store.fixture.prepare(start.runId, start.token, revision);
      const completion = await supervise(store, start, attempt, revision, signal);
      store.fixture.finish(attempt.id, start.token, completion);
    }
  } catch (error) {
    // stop refuses while any attempt's close is unproven; never clear unknown custody.
    try {
      store.fixture.stop(start.runId, start.token, 'fixture supervisor stopped');
    } catch {}
    throw error;
  }
  return { replay: false, task: store.getTask(envelope.payload.taskId) };
}
