const test = require('node:test');
const assert = require('node:assert/strict');

test('a shadow inside a mirror is counted once and the probe detaches even on failure', async () => {
  const { passes } = await import('../city/tools/render-passes.mjs');
  const info = { autoReset: true, render: { calls: 13, triangles: 24 } };
  function submit(n) { info.render.calls++; info.render.triangles += n; }
  const shadowMap = { amn: submit, far: { pass: false } };
  const proto = { behind() {
    submit(2); shadowMap.amn(3);
    shadowMap.far.pass = true; shadowMap.amn(4); shadowMap.far.pass = false;
  } };
  const s = Object.assign(Object.create(proto), { r: { info, shadowMap },
    mir: { frame() { submit(5); } }, sheen: { frame() { submit(6); } } });
  const result = passes(s, () => { submit(1); s.behind(); s.mir.frame(); s.sheen.frame(); });
  for (const [i, name] of ['main', 'mirrors', 'near', 'far', 'puddles', 'paint'].entries())
    assert.deepEqual(result[name], { calls: 1, triangles: i + 1 });
  assert.throws(() => passes(s, () => { throw Error('interrupted'); }), /interrupted/);
  assert.equal(info.autoReset, true);
  assert.equal(shadowMap.amn, submit);
  assert.equal(Object.hasOwn(s, 'behind'), false);
});
