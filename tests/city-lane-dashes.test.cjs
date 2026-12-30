const test = require('node:test');
const assert = require('node:assert/strict');

test('lane dashes stop at the trimmed junction and omit tiny remnants', async () => {
  const { laneDashes } = await import('../city/src/lines.js');
  function segments(len) {
    const out = [];
    laneDashes(Object.assign([[0, 0], [5, 0], [len, 0]], {len}),
      (x, z, ux, uz, length) => out.push([x, x + ux * length]));
    return out;
  }
  assert.deepEqual(segments(10), [[2, 4.6], [9, 10]]);
  assert.deepEqual(segments(9.2), [[2, 4.6]]);
  assert.deepEqual(segments(12), [[2, 4.6], [9, 11.6]]);
});
