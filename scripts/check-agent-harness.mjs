#!/usr/bin/env node
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep, basename } from 'node:path';

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--root')) {
  console.error('Usage: node scripts/check-agent-harness.mjs [--root <repository>]');
  process.exit(1);
}
const root = realpathSync(resolve(args[1] ?? process.cwd()));
const failures = [];
const markdown = new Set();
const visited = new Set();
const names = new Map();
let skillCount = 0;
const label = path => relative(root, path).split(sep).join('/');
const fail = (path, message) => failures.push(`${label(path)}: ${message}`);
function inside(path) {
  const rel = relative(root, path);
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
}
function local(path) {
  if (!existsSync(path)) { fail(path, 'missing file or broken link'); return null; }
  const real = realpathSync(path);
  if (!inside(real)) { fail(path, 'reference resolves outside repository; not inspected'); return null; }
  return real;
}
function text(path) {
  const real = local(path);
  if (!real) return null;
  if (!statSync(real).isFile()) { fail(path, 'expected a regular file'); return null; }
  return readFileSync(real, 'utf8');
}
function walk(path) {
  if (!lstatSync(path).isDirectory() && !lstatSync(path).isSymbolicLink()) return;
  const real = local(path);
  if (!real || visited.has(real)) return;
  visited.add(real);
  if (!statSync(real).isDirectory()) { fail(path, 'expected a directory'); return; }
  for (const entry of readdirSync(real, { withFileTypes: true })) {
    const child = resolve(real, entry.name);
    if (entry.isDirectory() || entry.isSymbolicLink()) walk(child);
    else if (entry.isFile() && entry.name.endsWith('.md')) markdown.add(child);
  }
}

function descriptionScalar(value) {
  if (!value) return null;
  if (value.startsWith('"')) {
    const quoted = value.match(/^("(?:\\.|[^"\\])*")[ \t]*(?:#.*)?$/)?.[1];
    try { return quoted ? JSON.parse(quoted).trim() || null : null; }
    catch { return null; }
  }
  if (value.startsWith("'")) {
    const quoted = value.match(/^'((?:''|[^'])*)'[ \t]*(?:#.*)?$/)?.[1];
    return quoted?.replaceAll("''", "'").trim() || null;
  }
  const plain = value.replace(/[ \t]+#.*$/, '').trim();
  if (!plain || /^[#\[\]{}&*!|>]/.test(plain) || /:\s/.test(plain)) return null;
  if (/^(?:null|true|false|~|[-+]?\.(?:inf|nan))$/i.test(plain) || !Number.isNaN(Number(plain))) return null;
  return plain;
}

const contract = resolve(root, 'AGENTS.md');
const contractText = text(contract);
if (!contractText?.trim()) fail(contract, 'canonical contract must not be empty');
for (const name of ['CLAUDE.md', 'GEMINI.md']) {
  const path = resolve(root, name);
  const content = text(path);
  if (content !== null && content.replaceAll('\r\n', '\n') !== '@AGENTS.md\n') {
    fail(path, 'expected import-only entry point: @AGENTS.md followed by one newline');
  }
}
let scripts = {};
try {
  const packageText = text(resolve(root, 'package.json'));
  if (packageText !== null) scripts = JSON.parse(packageText).scripts ?? {};
} catch (error) { fail(resolve(root, 'package.json'), `cannot parse package metadata: ${error.message}`); }
for (const folder of ['.agents/skills', '.agents/memory']) {
  const path = resolve(root, folder);
  if (existsSync(path)) walk(path);
  else if (folder.endsWith('/skills')) fail(path, 'shared skills directory is missing');
}
for (const path of markdown) {
  const content = text(path);
  if (content === null) continue;
  if (basename(path) === 'SKILL.md') {
    skillCount++;
    const frontmatter = content.replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1];
    if (!frontmatter) { fail(path, 'missing delimited skill frontmatter'); continue; }
    // Check required fields only; this is not a general YAML/schema validator.
    const name = frontmatter.match(/^name:\s*([a-z0-9]+(?:-[a-z0-9]+)*)\s*$/m)?.[1];
    const description = descriptionScalar(frontmatter.match(/^description:[ \t]*(.*)$/m)?.[1]?.trim());
    for (const key of ['name', 'description']) {
      if ([...frontmatter.matchAll(new RegExp(`^${key}:`, 'gm'))].length > 1) fail(path, `duplicate required field '${key}'`);
    }
    if (!name) fail(path, 'name must be a non-empty unquoted lowercase hyphenated identity');
    else {
      if (names.has(name)) fail(path, `duplicate skill name '${name}' also in ${label(names.get(name))}`);
      names.set(name, path);
      if (basename(dirname(path)) !== name) fail(path, 'skill name does not match its directory');
    }
    if (!description) {
      fail(path, 'description must be a non-empty supported single-line string scalar; unsupported syntax needs an explicit validator extension');
    }
  }
  // Check ordinary inline Markdown file links, not code snippets or prose paths.
  for (const match of content.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
    let target = match[1].trim();
    if (target.startsWith('<')) target = target.slice(1, target.indexOf('>'));
    else target = target.split(/\s+["']/)[0];
    if (!target || target.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(target)) continue;
    try { target = decodeURIComponent(target.split('#')[0]); }
    catch { fail(path, 'invalid encoded local reference'); continue; }
    if (!target) continue;
    const destination = resolve(dirname(path), target);
    if (!existsSync(destination)) fail(path, `missing local reference '${target}'`);
    else local(destination);
  }
  for (const match of content.matchAll(/\bnpm run ([a-zA-Z0-9][\w:-]*)/g)) {
    if (!Object.hasOwn(scripts, match[1])) fail(path, `unknown npm script '${match[1]}'`);
  }
}
if (!skillCount) fail(resolve(root, '.agents/skills'), 'no SKILL.md files inspected');
if (failures.length) {
  console.error(`AGENT HARNESS STRUCTURE CHECK FAILED\n${failures.map(f => `- ${f}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`AGENT HARNESS STRUCTURE CHECK PASSED: ${skillCount} skills; ${markdown.size} shared Markdown files; ${Buffer.byteLength(contractText)} contract bytes.`);
}
console.log('Scope: static adapter/required-field/reference/npm-name checks only; not native loading, skill behavior, security, YAML completeness or project qualification. No referenced commands were executed.');
