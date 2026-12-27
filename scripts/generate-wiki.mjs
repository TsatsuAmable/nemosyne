#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';

const root = process.cwd();
const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const outputDir = resolve(root, outIndex >= 0 ? args[outIndex + 1] : '.wiki-build');
const checkOnly = args.includes('--check');
const repository = process.env.GITHUB_REPOSITORY || 'TsatsuAmable/nemosyne';
const manifestPath = resolve(root, 'docs/DOCS_MANIFEST.json');

if (!existsSync(manifestPath)) {
  throw new Error('docs/DOCS_MANIFEST.json is required to generate the wiki');
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const pageByAuthority = new Map([
  ['distributed-compute-capability-plan', 'Distributed-Compute-Capability-Expansion'],
  ['proposed-interchangeable-compute-transport-contract', 'Interchangeable-Compute-Transport-RFC'],
  ['layered-datasphere-target-design', 'Layered-Generative-Datasphere'],
  ['layered-datasphere-execution-detail', 'Layered-Datasphere-Roadmap'],
  ['software-reuse-static-audit', 'Software-Reuse-Audit'],
  ['proposed-software-reuse-design', 'Software-Reuse-Design'],
  ['software-reuse-comparative-plan', 'Software-Reuse-Prototypes'],
  ['product-research-architecture', 'Vision-and-Roadmap'],
  ['semantic-embodiment-vision-clarification', 'Semantic-Embodiment-Vision-Clarification'],
  ['full-moneta-semantic-embodiment-architecture', 'Full-Moneta-Semantic-Embodiment-Architecture'],
  ['proposed-dataset-first-semantic-embodiment-design', 'Dataset-First-Semantic-Embodiment'],
  ['proposed-minimum-architecture-rfc', 'Minimum-Nemosyne-Architecture-RFC'],
  ['full-moneta-completeness-audit', 'Full-Moneta-Completeness-Audit'],
  ['moneta-forma-design-review', 'Moneta-Forma-Design-Review'],
  ['moneta-forma-repair-plan', 'Moneta-Forma-Repair-Plan'],
  ['investigation-repair-plan', 'Nemosyne-Repair-Plan'],
  ['dse0-preflight-removal-inventory', 'DSE0-Preflight-and-Removal-Inventory'],
  ['architecture-2027-review', 'Architecture-2027-Review'],
  ['dual-epistemic-architecture-reassessment', 'A27-1-Dual-Epistemic-Reassessment'],
  ['dual-epistemic-preservation-rfc', 'Dual-Epistemic-Preservation-RFC'],
  ['fm8-composition-evidence-binding-rfc', 'FM8-Composition-Evidence-Binding-RFC'],
  ['stationary-workspace-target-policy', 'Stationary-Workspace-and-Explicit-Home-RFC'],
  ['bounded-delivery-control-core-rfc', 'Nemosyne-Delivery-Control-Core-RFC'],
  ['delivery-core-implementation-plan', 'Nemosyne-Delivery-Core-Plan'],
  ['local-delivery-control-core-decision', 'Local-Delivery-Control-Core-ADR'],
  ['foreground-fixture-runner-plan', 'Foreground-Fixture-Runner-Plan'],
  ['foreground-fixture-runner-decision', 'Foreground-Fixture-Runner-ADR'],
  ['proposed-mac-assisted-analysis-rfc', 'Mac-Assisted-Analysis-RFC'],
  ['mac-quest-architecture-proposal', 'Mac-and-Quest-Architecture'],
  ['qca6-mac-assisted-analysis-plan', 'QCA6-Mac-Assisted-Analysis'],
  ['a27-0-authority-version-decision', 'A27-0-Authority-Version-Decision'],
  ['semantic-snapshot-forma-admission-rfc', 'Semantic-Snapshot-Forma-Admission-RFC'],
  ['product-ux-design-doctrine', 'User-Experience-Design-Doctrine'],
  ['implementation-status', 'Current-Status'],
  ['engineering-agent-contract', 'Engineering-Agent-Contract'],
  ['documentation-index', 'Documentation-Index'],
  ['architecture-reference', 'Architecture'],
  ['contribution-process', 'Contributing'],
  ['security-reporting-policy', 'Security'],
  ['semantic-ownership-map', 'Ownership'],
  ['architecture-change-process', 'RFC-Process'],
  ['accepted-production-data-contract', 'Production-Data-Lifecycle-RFC'],
  ['accepted-governed-data-plane-contract', 'Governed-Data-Plane-RFC'],
  ['accepted-persistence-architecture', 'Persistence-Architecture-RFC'],
  ['accepted-persisted-evidence-contract', 'Persisted-Evidence-Replay-RFC'],
  ['architecture-decisions-index', 'Architecture-Decisions'],
  ['implementation-sequencing-reference', 'Implementation-Plan'],
  ['implementation-quality-policy', 'Implementation-Quality'],
  ['security-assurance-findings', 'Security-Assurance'],
  ['ci-strategy', 'CI-Strategy'],
  ['production-readiness-projection', 'Production-Readiness'],
  ['statistical-methods', 'Statistical-Methods'],
  ['study-index', 'Study'],
]);

const activeDocuments = (manifest.documents ?? []).filter((document) => document.status !== 'historical');
const pageByPath = new Map();
for (const document of activeDocuments) {
  const page = pageByAuthority.get(document.authority);
  if (!page) {
    throw new Error(`No wiki page mapping for active authority '${document.authority}' (${document.path})`);
  }
  if (!existsSync(resolve(root, document.path))) {
    throw new Error(`Wiki source does not exist: ${document.path}`);
  }
  pageByPath.set(document.path, page);
}

function toPosix(path) {
  return path.replaceAll('\\', '/');
}

function sourceLink(path) {
  return `https://github.com/${repository}/blob/main/${encodeURI(toPosix(path))}`;
}

function rewriteInlineLinks(markdown, sourcePath) {
  return markdown.replace(/(!?\[[^\]]*\])\(([^)]+)\)/g, (full, label, rawTarget) => {
    const target = rawTarget.trim();
    if (!target || target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target)) return full;

    const [pathPart, fragment = ''] = target.split('#', 2);
    if (!pathPart) return full;
    const absoluteTarget = resolve(root, dirname(sourcePath), decodeURI(pathPart));
    const repositoryPath = toPosix(relative(root, absoluteTarget));
    const wikiPage = pageByPath.get(repositoryPath);
    if (wikiPage && !label.startsWith('!')) {
      return `${label}(${wikiPage}${fragment ? `#${fragment}` : ''})`;
    }

    const suffix = fragment ? `#${fragment}` : '';
    const url = `https://github.com/${repository}/blob/main/${encodeURI(repositoryPath)}${suffix}`;
    return `${label}(${url})`;
  });
}

function rewriteLinks(markdown, sourcePath) {
  const lines = markdown.split('\n');
  let fence = null;
  return lines
    .map((line) => {
      const match = line.match(/^\s*(`{3,}|~{3,})/);
      if (match) {
        const marker = match[1];
        if (fence === null) {
          fence = { char: marker[0], length: marker.length };
        } else if (marker[0] === fence.char && marker.length >= fence.length) {
          fence = null;
        }
        return line;
      }
      return fence === null ? rewriteInlineLinks(line, sourcePath) : line;
    })
    .join('\n');
}

function renderDocument(document) {
  const source = readFileSync(resolve(root, document.path), 'utf8').trimEnd();
  const notice = [
    '> **Generated reference.** This page is published automatically from the version-controlled repository.',
    `> Canonical source: [\`${document.path}\`](${sourceLink(document.path)}). Do not edit this wiki page directly.`,
    '',
  ].join('\n');
  return `${notice}${rewriteLinks(source, document.path)}\n`;
}

function readRoadmapFrontier() {
  const roadmap = readFileSync(resolve(root, 'docs/ROADMAP.md'), 'utf8');
  const snapshotMatch = roadmap.match(/^## Status snapshot - (.+)$/m);
  const orderMatch = roadmap.match(/Current order:\s*\n\n```text\n([\s\S]*?)\n```/);

  if (!snapshotMatch || !orderMatch) {
    throw new Error('docs/ROADMAP.md must expose a status snapshot heading and Current order text block');
  }

  return {
    snapshot: snapshotMatch[1].trim(),
    order: orderMatch[1].trim(),
  };
}

function walkTypescript(directory) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkTypescript(path));
    else if (entry.isFile() && extname(entry.name) === '.ts' && !entry.name.endsWith('.d.ts')) files.push(path);
  }
  return files;
}

function exportedSymbols(source) {
  const patterns = [
    /export\s+(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/g,
    /export\s+interface\s+([A-Za-z_$][\w$]*)/g,
    /export\s+type\s+([A-Za-z_$][\w$]*)/g,
    /export\s+enum\s+([A-Za-z_$][\w$]*)/g,
    /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g,
    /export\s+const\s+([A-Za-z_$][\w$]*)/g,
  ];
  const names = new Set();
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) names.add(match[1]);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

function renderCodebaseIndex() {
  const rows = [];
  for (const absolutePath of walkTypescript(resolve(root, 'src')).sort()) {
    const repositoryPath = toPosix(relative(root, absolutePath));
    const symbols = exportedSymbols(readFileSync(absolutePath, 'utf8'));
    if (symbols.length === 0) continue;
    const moduleLink = `[\`${repositoryPath}\`](${sourceLink(repositoryPath)})`;
    rows.push(`| ${moduleLink} | ${symbols.map((symbol) => `\`${symbol}\``).join(', ')} |`);
  }

  return [
    '# Codebase index',
    '',
    '> **Generated reference.** This index is rebuilt from exported TypeScript symbols under `src/` whenever the wiki workflow runs.',
    '> Source code and executable configuration remain authoritative.',
    '',
    '| Module | Exported symbols |',
    '| --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

function write(path, content) {
  writeFileSync(resolve(outputDir, path), content, 'utf8');
}

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

for (const document of activeDocuments) {
  write(`${pageByPath.get(document.path)}.md`, renderDocument(document));
}
write('Codebase-Index.md', renderCodebaseIndex());

const canonical = activeDocuments.filter((document) => document.status === 'canonical');
const active = activeDocuments.filter((document) => document.status === 'active');
const roadmapFrontier = readRoadmapFrontier();
const home = [
  '# Nemosyne wiki',
  '',
  'This wiki is a **generated navigation and reference surface** for the Nemosyne repository. It is not an independent source of truth.',
  '',
  'The source repository owns all canonical content. Wiki pages are rebuilt after relevant changes land on `main`, preventing the historical wiki from silently drifting behind the implementation.',
  '',
  '## Live execution frontier',
  '',
  `Roadmap snapshot: **${roadmapFrontier.snapshot}**. [Open the full current status](Current-Status).`,
  '',
  '```text',
  roadmapFrontier.order,
  '```',
  '',
  'This sequence is projected directly from `docs/ROADMAP.md`; the wiki does not maintain a second status authority.',
  '',
  '## Canonical authorities',
  '',
  ...canonical.map((document) => `- [${document.authority}](${pageByPath.get(document.path)})`),
  '',
  '## Current engineering reference',
  '',
  ...active.map((document) => `- [${document.authority}](${pageByPath.get(document.path)})`),
  '',
  '## Generated code reference',
  '',
  '- [Codebase index](Codebase-Index)',
  '',
  `Repository: https://github.com/${repository}`,
  '',
].join('\n');
write('Home.md', home);

const sidebar = [
  '**Nemosyne**',
  '',
  '- [Home](Home)',
  '- [Current status](Current-Status)',
  '- [Vision & roadmap](Vision-and-Roadmap)',
  '- [UX doctrine](User-Experience-Design-Doctrine)',
  '- [Architecture](Architecture)',
  '- [Engineering agent contract](Engineering-Agent-Contract)',
  '- [Implementation plan](Implementation-Plan)',
  '- [Production readiness](Production-Readiness)',
  '- [Codebase index](Codebase-Index)',
  '- [Documentation index](Documentation-Index)',
  '- [Statistical methods](Statistical-Methods)',
  '- [Study](Study)',
  '- [Security](Security)',
  '',
  '_Generated from `main`._',
  '',
].join('\n');
write('_Sidebar.md', sidebar);

const generatedFiles = readdirSync(outputDir).sort();
if (generatedFiles.length !== activeDocuments.length + 3) {
  throw new Error(`Expected ${activeDocuments.length + 3} generated wiki files, found ${generatedFiles.length}`);
}

if (checkOnly) {
  console.log(`WIKI GENERATION CHECK PASSED (${generatedFiles.length} pages)`);
} else {
  console.log(`Generated ${generatedFiles.length} wiki pages in ${relative(root, outputDir) || '.'}`);
}
