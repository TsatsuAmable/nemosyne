#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { parseJson } from './json.mjs';
import { openStore } from './store.mjs';
import { runFixture } from './runner.mjs';
import { requireThat, record, text } from './contracts.mjs';
import { buildContextManifest, assessRoute } from './context.mjs';
const usage =
  'delivery <init|migrate|record-spec|admit|block|cancel|readmit|status|context|assess-route|run-fixture|resume-fixture|recover-fixture> --repository-root PATH --repository-identity ORIGIN_URL --state-dir PATH [--input JSON_FILE] [--format json|human]';
let store;
let removeSignals = () => {};
try {
  const [cmd, ...args] = process.argv.slice(2);
  requireThat(
    [
      'init',
      'migrate',
      'run-fixture',
      'resume-fixture',
      'recover-fixture',
      'record-spec',
      'admit',
      'block',
      'cancel',
      'readmit',
      'status',
      'context',
      'assess-route',
    ].includes(cmd),
    usage
  );
  const opts = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i];
    requireThat(
      ['--repository-root', '--repository-identity', '--state-dir', '--input', '--format'].includes(
        key
      ) && !Object.hasOwn(opts, key),
      'unknown or duplicate option'
    );
    text(args[i + 1]);
    opts[key] = args[i + 1];
  }
  for (const key of ['--repository-root', '--repository-identity', '--state-dir']) text(opts[key]);
  const format = opts['--format'] ?? 'json';
  requireThat(['json', 'human'].includes(format), 'invalid output format');
  const needsInput = !['init', 'migrate', 'status'].includes(cmd);
  requireThat(
    needsInput === Object.hasOwn(opts, '--input'),
    needsInput ? 'explicit input file required' : 'input not accepted'
  );
  let input;
  if (needsInput) {
    requireThat(
      statSync(opts['--input']).isFile() && statSync(opts['--input']).size <= 1024 * 1024,
      'input must be a regular file at most 1 MiB'
    );
    input = parseJson(readFileSync(opts['--input'], 'utf8'));
  }
  store = openStore({
    stateDir: opts['--state-dir'],
    repositoryRoot: opts['--repository-root'],
    repositoryIdentity: opts['--repository-identity'],
    create: cmd === 'init',
    migrate: cmd === 'migrate',
  });
  let result;
  if (cmd === 'init')
    result = { initialized: true, repositoryIdentity: opts['--repository-identity'] };
  else if (cmd === 'migrate') result = { migrated: true, schemaVersion: 2 };
  else if (['run-fixture', 'resume-fixture'].includes(cmd)) {
    requireThat(input.command === cmd, 'input command does not match CLI command');
    const controller = new AbortController();
    const stop = () => controller.abort();
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    removeSignals = () => {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
    };
    result = await runFixture({ store, envelope: input, signal: controller.signal });
    if (!result.replay && result.task.storedState !== 'fixture-ready') process.exitCode = 1;
  } else if (cmd === 'recover-fixture') {
    requireThat(input.command === cmd, 'input command does not match CLI command');
    result = store.fixture.recover(input);
  } else if (cmd === 'status') result = store.listTasks();
  else if (cmd === 'context') {
    record(input, ['taskId', 'selectedSkillNames']);
    text(input.taskId);
    result = buildContextManifest({
      repositoryRoot: opts['--repository-root'],
      repositoryIdentity: opts['--repository-identity'],
      task: store.getTask(input.taskId),
      selectedSkillNames: input.selectedSkillNames,
    });
  } else if (cmd === 'assess-route') {
    record(input, ['taskId', 'policySource', 'qualificationSource', 'request']);
    text(input.taskId);
    result = assessRoute({
      ...input,
      repositoryRoot: opts['--repository-root'],
      repositoryIdentity: opts['--repository-identity'],
      task: store.getTask(input.taskId),
    });
  } else {
    requireThat(input.command === cmd, 'input command does not match CLI command');
    result = store.applyCommand(input);
  }
  if (format === 'human' && cmd === 'status') {
    console.log(
      result.length
        ? result
            .map(
              (t) =>
                `${t.taskId} r${t.revision}: ${t.effectiveState} (stored ${t.storedState}; authorization ${t.effectiveAuthorization}; evidence ${t.evidence.state})${t.reasons.length ? ` — ${t.reasons.join('; ')}` : ''}`
            )
            .join('\n')
        : 'No tasks.'
    );
  } else console.log(JSON.stringify(result, null, format === 'human' ? 2 : undefined));
} catch (error) {
  // Input values, transcripts and exception stacks are deliberately not dumped.
  console.error(
    JSON.stringify({
      error:
        error instanceof SyntaxError
          ? 'invalid JSON input'
          : error.code
            ? 'filesystem or repository operation failed'
            : error.message,
    })
  );
  process.exitCode = 1;
} finally {
  removeSignals();
  store?.close();
}
