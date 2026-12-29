// Exercise Street.behind with an existing mirror texture and no WebGL context.
const test = require('node:test'), assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../city/src/street.js'), 'utf8');
const method = source.match(/^  behind\(\) \{[\s\S]*?^  \}/m)[0];
const behind = Function('dev', 'return ({' + method + '}).behind')({ lite: false });
function setup() {
  const s = {
    behind, eco: true, own: { v: 0 }, E: { seat: true, gear: 'D' }, time: 0,
    mrT: {}, mrC: { position: { copy() {} }, lookAt() {} },
    rig: { g: { visible: true }, glassOf() {}, at() {} },
    me: { g: { visible: false } }, rider: { hm: { mesh: { visible: true } } },
    r: { target: 42, getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; },
      clear() {}, render() { s.count++; } },
    count: 0
  };
  s.frames = (n, dt = 1 / 30) => { while (n--) { s.time += dt; s.behind(); } return s.count; };
  return s;
}
test('rear view throttles only at rest under sustained pressure, with a bounded delay', () => {
  for (const high of [true, false]) {
    const n = high ? 3 : 5;
    for (const change of [s => s.eco = false, s => s.own.v = 2, s => s.E.gear = 'R', s => s.E.gas = .5]) {
      const s = setup(); s.high = high;
      assert.equal(s.frames(2 * n, 1 / 60), 1);
      change(s);
      assert.equal(s.frames(1), 2);
      assert.equal(s.frames(n), 3);
    }
  }
  assert.equal(setup().frames(6, .1), 2);
  assert.equal(setup().frames(10), 2);
});
test('cockpit reentry refreshes immediately and a failed render restores visibility and target', () => {
  const s = setup();
  s.frames(1); s.E.seat = false; s.frames(1); s.E.seat = true;
  assert.equal(s.frames(1), 2);
  s.rig = { ...s.rig };
  s.r.render = () => { throw Error('render failed'); };
  assert.throws(() => s.frames(1), /render failed/);
  assert.deepEqual([s.r.target, s.rig.g.visible, s.me.g.visible, s.rider.hm.mesh.visible], [42, true, false, true]);
});
