// Native grammar validation plus bounded duplicate-key detection. JSON.parse alone
// silently accepts conflicting authority fields; decode escaped names before comparison.
function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
export function parseJson(input) {
  const bytes = typeof input === 'string' ? input : input.toString('utf8');
  requireThat(Buffer.byteLength(bytes) <= 1024 * 1024, 'JSON record exceeds input limit');
  const parsed = JSON.parse(bytes);
  let i = 0;
  const whitespace = () => {
    while (/\s/.test(bytes[i] ?? '') && i < bytes.length) i++;
  };
  function string() {
    const start = i++;
    while (i < bytes.length) {
      if (bytes[i] === '\\') {
        i += 2;
        continue;
      }
      if (bytes[i++] === '"') return JSON.parse(bytes.slice(start, i));
    }
    throw new Error('invalid JSON string');
  }
  function value(depth) {
    requireThat(depth <= 128, 'JSON nesting exceeds input limit');
    whitespace();
    if (bytes[i] === '"') {
      string();
      return;
    }
    if (bytes[i] === '{') {
      i++;
      whitespace();
      const keys = new Set();
      if (bytes[i] === '}') {
        i++;
        return;
      }
      while (true) {
        whitespace();
        const key = string();
        requireThat(!keys.has(key), 'duplicate JSON key');
        keys.add(key);
        whitespace();
        i++;
        value(depth + 1);
        whitespace();
        if (bytes[i++] === '}') return;
      }
    }
    if (bytes[i] === '[') {
      i++;
      whitespace();
      if (bytes[i] === ']') {
        i++;
        return;
      }
      while (true) {
        value(depth + 1);
        whitespace();
        if (bytes[i++] === ']') return;
      }
    }
    while (i < bytes.length && !/[\s,}\]]/.test(bytes[i])) i++;
  }
  value(0);
  return parsed;
}
