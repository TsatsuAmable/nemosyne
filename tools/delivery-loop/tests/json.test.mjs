import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJson } from '../json.mjs';
test('strict record parsing preserves nested legal JSON and rejects ambiguous/oversize input', () => {
  const value = {
    nested: [null, true, false, -1.5, { quote: '" \\ } [', unicode: '𐐀' }],
    repeatedNamesInSeparateObjects: [{ a: 1 }, { a: 2 }],
  };
  assert.deepEqual(parseJson(JSON.stringify(value)), value);
  for (const bytes of [
    '{"a":{"k":1,"k":2}}',
    '{"a":1,"\\u0061":2}',
    '{bad}',
    '[1,]',
    ' '.repeat(1024 * 1024 + 1),
  ])
    assert.throws(() => parseJson(bytes));
  assert.throws(() => parseJson('['.repeat(130) + '0' + ']'.repeat(130)), /nesting/);
});
