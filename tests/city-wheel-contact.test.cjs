const test = require('node:test');
const assert = require('node:assert/strict');

// Match street-level.js Level.h (metres). Exercise the live solver, without a renderer.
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

// Detailed sedan geometry from Auto. Distinct front/rear offsets are important.
const rig = { x: .815, zf: 1.612, zr: -1.33, r: .358 };
const make = async (lift, v = 0) => {
  const { drive, car0, lean } = await import('../city/src/drive.js');
  const o = car0({ k: 'sedan', x: 0, z: 0, h: 0, v, vz: v });
  const S = { ...street(lift), rig: { o, S: rig } };
  const run = (hz, seconds, gas = 0, turn = 0) => {
    for (let i = 0; i < Math.round(hz * seconds); i++) drive(S, o, { gas, turn }, 1 / hz);
  };
  return { o, S, run, lean };
};

// Independently rotate each actual hub around Z then X as in Auto.place.
// World yaw cannot change its height.
function clearance(o, i) {
  const x = i % 2 ? -rig.x : rig.x, z = i < 2 ? rig.zf : rig.zr;
  const y = x * Math.sin(o.gr) + (rig.r + o.sus[i]) * Math.cos(o.gr);
  return o.gy + y * Math.cos(o.gp) + z * Math.sin(o.gp) - rig.r - o.wy[i];
}

test('each detailed hub compensates just the plane residual on a kerb', async () => {
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? -rig.x : rig.x, z = i < 2 ? rig.zf : rig.zr;
    const { o, S, run } = await make((a, b) => Math.hypot(a - x, b - z) < .01 ? curb : 0);
    run(60, .5);
    assert.equal(o.wy[i], curb);
    for (let j = 0; j < 4; j++) assert.ok(Math.abs(clearance(o, j)) < 1e-8);
    assert.ok(o.sus[i] > 0 && o.sus[i] < .025);
    const buffer = o.sus;
    S.rig = null;
    run(60, .1);
    assert.equal(o.sus, buffer);
    assert.deepEqual(o.sus, [0, 0, 0, 0]);
  }
});

test('synthetic depression contact is bounded and scripted travel releases the old plane smoothly', async () => {
  for (const hz of [30, 60]) {
    const { o, run, lean } = await make((x, z) => x > 0 && z > 0 ? -.34 : 0);
    run(hz, .5);
    assert.equal(o.ditch, 1);
    assert.equal(o.wy[0], -.34);
    assert.ok(o.sus[0] < 0 && o.sus.every(x => Math.abs(x) <= .12));
    const first = o.sus[0];
    lean(o, 1 / hz, 0, 0);
    assert.ok(o.sus[0] > first && o.sus[0] < 0);
    for (let i = 1; i < hz; i++) lean(o, 1 / hz, 0, 0);
    assert.deepEqual(o.sus, [0, 0, 0, 0]);
    assert.equal(Math.hypot(o.gy, o.gp, o.gr), 0);
  }
});

for (const [name, speed, gas, turn, seconds, check] of [
  ['brake', 3, -1, 0, .2, o => o.v < 3 && o.pi < 0],
  ['turn', 2, .1, .6, .6, o => o.h > 0 && o.st > 0],
  ['reverse', 0, -.6, 0, 1, o => o.v < 0 && o.gear === -1]
]) test(name + ' retains 30/60 Hz wheel agreement', async () => {
  const states = [];
  for (const hz of [30, 60]) {
    const { o, run } = await make((x, z) => x > 0 && z > 0 ? curb : 0, speed);
    run(hz, seconds, gas, turn);
    assert.ok(check(o), name);
    states.push([o.x, o.z, o.h, o.v, o.st, o.sp, o.hy, o.ro, o.pi, ...o.wy, ...o.sus]);
  }
  states[0].forEach((v, i) => assert.ok(Math.abs(v - states[1][i]) < 1e-6, name + ' index ' + i));
});

test('a solid wall still stops the vehicle on mixed kerb heights', async () => {
  for (const hz of [30, 60]) {
    const { o, S, run } = await make(x => x > 0 ? curb : 0, 2);
    const wall = 4;
    S.push = (x, z, radius) => [x, Math.min(z, wall - radius), z + radius > wall];
    run(hz, 2, .25);
    assert.ok(o.z > 1 && o.z + 4.6 / 2 <= wall + .01);
  }
});

test('a street crossing keeps the former channel strip on the pavement at 30 and 60 Hz', async () => {
  const { Level, UP } = await import('../city/src/street-level.js');
  const { drive, car0 } = await import('../city/src/drive.js');
  const level = new Level(20);
  level.band([[-10, 0], [10, 0]], 1, .1, 3.4, 1);
  for (let z = .24; z <= .94; z += .05) assert.equal(level.h(0, z), UP);
  for (const hz of [30, 60]) {
    const o = car0({ k: 'sedan', x: 0, z: -4, h: 0, v: 3 });
    const S = street((x, z) => level.h(x, z));
    let up = false;
    for (let i = 0; i < 5 * hz && o.z < 6; i++) {
      drive(S, o, { gas: .25, turn: 0 }, 1 / hz);
      assert.ok(!o.ditch && o.wy.every(y => y >= 0 && y <= UP));
      up ||= o.wy[0] === UP;
    }
    assert.ok(up && o.z >= 6);
  }
});
