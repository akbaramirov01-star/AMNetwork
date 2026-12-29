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

test('eco paint yields once to mirrors without losing ticks or drifting off cadence', async () => {
  const { paintDue } = await import('../city/src/paint-cadence.js');
  const s = { eco: true }, ticks = [];
  for (let fr = 1; fr <= 16; fr++) {
    s.fr = fr;
    if ([4, 12, 13].includes(fr)) s.mirrorFrame = fr;
    if (paintDue(s)) ticks.push(fr);
  }
  assert.deepEqual(ticks, [5, 8, 13, 16]);
  assert.equal(paintDue({ fr: 3, mirrorFrame: 3, eco: false }), true);
});

test('moving probe yields to shadows and mirrors with bounded delay', async () => {
  const { faceDue } = await import('../city/src/paint-cadence.js');
  const s = { wheels: {} }, probe = { n: 0 }, ticks = [];
  for (let fr = 1; fr <= 60; fr++) {
    s.fr = fr;
    if (fr % 4 === 2) s.shadowFrame = fr;
    if (fr % 5 === 3) s.mirrorFrame = fr;
    if (faceDue(probe, s)) {
      assert.notEqual(s.shadowFrame, fr);
      assert.notEqual(s.mirrorFrame, fr);
      assert.ok(fr - (ticks.at(-1) || 0) <= 4);
      ticks.push(fr);
    }
  }
  assert.ok(ticks.length >= 20);
  for (const [mode, expected] of [[{ wheels: {}, high: true }, 8], [{ eco: true }, 4], [{}, 4], [{ wheels: {} }, 2]]) {
    const p = { n: 0 };
    let count = 0;
    for (let fr = 1; fr <= 8; fr++) if (faceDue(p, { ...mode, fr, mirrorFrame: fr })) count++;
    assert.equal(count, expected);
  }
});
