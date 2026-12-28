const test = require('node:test');
const assert = require('node:assert/strict');

// Match aryk.js Level.h (metres). Exercise the live solver, without a renderer.
const curb = .075;
const street = lift => ({
  lift, fl: {}, season: { wet: 0, snow: 0 }, s: { get: () => 2 }, ppl: [],
  push: (x, z) => [x, z, false], so: { out: (x, z) => [x, z, false] },
  wet: () => false, near8: () => []
});

test('one tyre on a kerb retains its own height after the body settles', async () => {
  const { drive, car0 } = await import('../city/src/drive.js');
  const o = car0({ k: 'sedan', x: 0, z: 0, h: 0, v: 0 });
  const S = street((x, z) => x > 0 && z > 0 ? curb : 0);
  // Compare to the resting pitch under the same idle drivetrain load.
  const flat = street(() => 0), ref = { ...o };
  const step = () => {
    drive(S, o, { gas: 0, turn: 0 }, 1 / 60);
    drive(flat, ref, { gas: 0, turn: 0 }, 1 / 60);
  };
  step();
  assert.ok(o.wy[0] > 0 && o.wy[0] < curb);
  for (let i = 0; i < 150; i++) step();
  assert.deepEqual(o.wy, [curb, 0, 0, 0]);
  assert.equal(o.gy, curb / 4);
  assert.ok(o.gp > 0 && o.gr > 0);
  assert.ok(Math.hypot(o.hy - ref.hy, o.pi - ref.pi, o.ro - ref.ro) < .0001);
  S.lift = () => 0;
  for (let i = 0; i < 150; i++) step();
  assert.deepEqual(o.wy, [0, 0, 0, 0]);
  assert.equal(Math.hypot(o.gy, o.gp, o.gr), 0);
  assert.ok(Math.hypot(o.hy - ref.hy, o.pi - ref.pi, o.ro - ref.ro) < .0001);
});

test('crossing a kerb squarely raises the front axle then rear without lateral tilt', async () => {
  const { drive, car0 } = await import('../city/src/drive.js');
  const o = car0({ k: 'sedan', x: 0, z: -3, h: 0, v: 2 });
  const S = street((x, z) => z >= 0 ? curb : 0);
  let front = false;
  for (let i = 0; i < 240; i++) {
    drive(S, o, { gas: .2, turn: 0 }, 1 / 60);
    if (o.wy[0] === curb && !o.wy[2] && o.gp > 0) front = true;
    assert.ok(Math.abs(o.gr) < 1e-10);
    if (o.gy === curb) break;
  }
  assert.ok(front);
  assert.deepEqual(o.wy, [curb, curb, curb, curb]);
  assert.ok(Math.abs(o.gp) < 1e-10);
});
