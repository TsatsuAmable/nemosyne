import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect } from 'vitest';
import type { DatasetJSON } from '../../src/data/types.ts';

// The one pinned fixture source shared by QCA6 and MonetaBench MBI-01.
const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
export const densityFixtures = {
  'smoke.csv': '9cee930cf858eb8abe8d2a8b42bbb72dcaa32ea13802de1efec86c196198e78a',
  'row-permuted.csv': '82383562240d448d4ad96a28a4abacd5ae0df54e1f70489e5e4768270a519399',
  'irrelevant-column.csv': '4351fb2f33527a5ba63c8e97315423ba8853ddd36284d6bf123a97cf477e1bf7',
} as const;
export function loadDensityFixture(name: keyof typeof densityFixtures): DatasetJSON {
  const bytes = readFileSync(resolve('tests/fixtures/qca6', name));
  expect(sha(bytes)).toBe(densityFixtures[name]);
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
