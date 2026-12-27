import { createHash } from 'node:crypto';
import { expect } from 'vitest';
import type { DatasetJSON } from '../../src/data/types.ts';

export const graphFixtures = {
  'smoke.json': '6aebc2e12af54a0e2f81d08dac185270ce168c1060459113e5f9a7a758efb348',
  'row-permuted.json': '8787dc1b564569bbf8a6272826b5adfc60da010f505108c85701b2327324ba2f',
  'irrelevant-column.json': '6cb9a3415e9ec1aef2ea2f5d688486ea14edabd3b1ce09a690a02b92460f20bc',
} as const;
export type GraphFixture = keyof typeof graphFixtures;

/**
 * Reproduce the exact public nemosyne-data fixture bytes offline, rather than
 * vendor 405 KB of generated JSON or fetch from a network during CI.
 * The pinned source SHA-256s are independent of this generator. See fixture README.
 * These are test inputs, not analytical outputs or a graph engine.
 */
export function loadGraphFixture(name: GraphFixture): DatasetJSON {
  const rowIds = Array.from({ length: 1000 }, (_, i) => 'node-' + String(i).padStart(4, '0'));
  const columns: DatasetJSON['columns'] = [
    { name: 'node_id', type: 'TEXT' },
    { name: 'community', type: 'CATEGORICAL' },
  ];
  let rows: DatasetJSON['rows'] = rowIds.map((node_id, i) => ({
    node_id,
    community: 'c' + Math.floor(i / 250),
  }));
  const edges = rowIds.map((source, i) => ({
    source,
    target: rowIds[Math.floor(i / 250) * 250 + ((i + 1) % 250)],
    weight: 1,
  }));
  let datasetName = 'PT2B source-authoritative relationship graph';
  if (name === 'row-permuted.json') {
    datasetName += ' / row permutation';
    rowIds.reverse();
    rows.reverse();
  } else if (name === 'irrelevant-column.json') {
    datasetName += ' / irrelevant-column variant';
    columns.push({ name: 'metamorphic_control', type: 'TEXT' });
    rows = rows.map((row, i) => ({
      ...row,
      metamorphic_control: 'control-' + String((i * 37) % 101).padStart(3, '0'),
    }));
  }
  const value = { name: datasetName, columns, rows, rowIds, edges };
  const arrayProperty = (key: string, values: unknown[], comma = true) => [
    '  ' + JSON.stringify(key) + ': [',
    ...values.map((item, i) => '    ' + JSON.stringify(item) + (i + 1 < values.length ? ',' : '')),
    '  ]' + (comma ? ',' : ''),
  ];
  const bytes = [
    '{',
    '  "name": ' + JSON.stringify(value.name) + ',',
    ...arrayProperty('columns', columns),
    ...arrayProperty('rows', rows),
    ...arrayProperty('rowIds', rowIds),
    ...arrayProperty('edges', edges, false),
    '}',
    '',
  ].join('\n');
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(graphFixtures[name]);
  // Parse the verified byte stream, rather than giving the kernel a different object.
  return JSON.parse(bytes) as DatasetJSON;
}
