// Deliberately fixed, read-only fixture. Never a provider adapter or command interpreter.
import { basename } from 'node:path';
import { parseJson } from './json.mjs';
let input = '';
let released = false;
process.stdin.setEncoding('utf8');
process.stdin.on('end', () => process.exit(0)); // Supervisor death revokes this worker via pipe EOF.
process.stdin.on('data', (chunk) => {
  input += chunk;
  if (Buffer.byteLength(input) > 8192) process.exit(2);
  if (released || !input.includes('\n')) return;
  released = true;
  let request;
  try {
    request = parseJson(input.slice(0, input.indexOf('\n')));
  } catch {
    process.exit(2);
  }
  const {
    schemaVersion,
    taskId,
    runId,
    attemptId,
    generation,
    phase,
    receiptDigest,
    candidateCommit,
    requestDigest,
    adapterDigest,
    behaviour,
  } = request;
  const finish = () => {
    if (behaviour === 'malformed') {
      process.stdout.write('done\n');
      process.exit(0);
    }
    if (behaviour === 'oversized') {
      process.stdout.write('x'.repeat(256 * 1024));
      setTimeout(() => process.exit(0), 200);
      return;
    }
    const isolated =
      Object.keys(process.env).every(
        (key) => process.platform === 'darwin' && key === '__CF_USER_TEXT_ENCODING'
      ) && basename(process.cwd()).startsWith('nemosyne-fixture-worker-');
    const result = {
      schemaVersion,
      evidenceClass: 'fixture-only',
      taskId,
      runId,
      attemptId,
      generation,
      phase,
      receiptDigest,
      candidateCommit,
      requestDigest,
      adapterDigest,
      outcome: behaviour === 'fail' || !isolated ? 'failed' : 'passed',
    };
    if (behaviour === 'wrong-identity') result.generation++;
    process.stdout.write(JSON.stringify(result) + '\n', () => process.exit(0));
  };
  if (behaviour === 'ignore-term') {
    process.on('SIGTERM', () => {});
    setInterval(() => {}, 1000);
    return;
  }
  if (behaviour === 'hang') {
    setInterval(() => {}, 1000);
    return;
  }
  if (behaviour === 'delayed-success') {
    setTimeout(finish, 600);
    return;
  }
  finish();
});
