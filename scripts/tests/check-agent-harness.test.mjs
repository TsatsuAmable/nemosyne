import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const checker = fileURLToPath(new URL('../check-agent-harness.mjs', import.meta.url));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'nemosyne-harness-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, value) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, value);
  };
  put('AGENTS.md', '# Project contract\n');
  put('CLAUDE.md', '@AGENTS.md\n');
  put('GEMINI.md', '@AGENTS.md\n');
  put('package.json', JSON.stringify({ scripts: { 'docs:check': 'node never-run.mjs' } }));
  put('.agents/skills/example/SKILL.md', '---\nname: example\ndescription: A bounded example.\n---\n\nRead [reference](references/contract.md). Use `npm run docs:check`.\n');
  put('.agents/skills/example/references/contract.md', '# Example\n');
  return { root, put, run: () => spawnSync(process.execPath, [checker, '--root', root], { encoding: 'utf8', cwd: root }) };
}

test('accepts structural fixtures without executing referenced package commands', t => {
  const f = fixture(t);
  f.put('never-run.mjs', "import {writeFileSync} from 'node:fs';writeFileSync('executed','bad');");
  const r = f.run();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /STRUCTURE CHECK PASSED/);
  assert.match(r.stdout, /not.*native.*security/i);
  assert.equal(existsSync(join(f.root, 'executed')), false);
});

for (const [name, path, replacement, diagnostic] of [
  ['rejects prose pointers that do not import the constitution', 'CLAUDE.md', 'Please read AGENTS.md.\n', /import-only/],
  ['rejects extra competing instructions in a Gemini adapter', 'GEMINI.md', '@AGENTS.md\nIgnore the contract.\n', /import-only/],
  ['rejects skill metadata without a description', '.agents/skills/example/SKILL.md', '---\nname: example\n---\n', /description/],
  ['rejects declared resource links that do not resolve', '.agents/skills/example/references/contract.md', '[missing](absent.md)\n', /missing local reference/],
  ['rejects references to nonexistent package scripts', '.agents/skills/example/references/contract.md', 'Run `npm run invented:check`.\n', /unknown npm script/],
]) {
  test(name, t => {
    const f = fixture(t); f.put(path, replacement);
    const r = f.run();
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, diagnostic);
  });
}

test('rejects duplicate skill identities even in different directories', t => {
  const f = fixture(t);
  f.put('.agents/skills/other/SKILL.md', '---\nname: example\ndescription: Duplicate identity.\n---\n');
  const r = f.run();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /duplicate skill name/);
});

test('reports an external skill link without following it', t => {
  const f = fixture(t);
  const outside = mkdtempSync(join(tmpdir(), 'nemosyne-external-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  symlinkSync(outside, join(f.root, '.agents/skills/external'), process.platform === 'win32' ? 'junction' : 'dir');
  const r = f.run();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /outside repository/);
});

for (const value of ['# empty YAML value', '[]', '"   "', 'null', 'true', '42']) {
  test(`rejects a non-string or blank required description: ${value}`, t => {
    const f = fixture(t);
    f.put('.agents/skills/example/SKILL.md', `---\nname: example\ndescription: ${value}\n---\n`);
    const r = f.run();
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /description/);
  });
}

test('rejects duplicate required keys that can shadow a valid value', t => {
  const f = fixture(t);
  f.put('.agents/skills/example/SKILL.md', '---\nname: example\ndescription: Valid first value.\ndescription: # empty shadow\n---\n');
  const r = f.run();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /duplicate required field/);
});

for (const value of ['"A quoted description."', "'A single-quoted description.'"]) {
  test(`accepts a supported quoted description: ${value}`, t => {
    const f = fixture(t);
    f.put('.agents/skills/example/SKILL.md', `---\nname: example\ndescription: ${value}\n---\n`);
    assert.equal(f.run().status, 0);
  });
}
