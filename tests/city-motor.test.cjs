const test = require('node:test');
const assert = require('node:assert/strict');
const sound = import('../city/src/sound.js');

test('actual transmission owns pitch and torque cut even past the synthetic shift threshold', async () => {
  const { Sound } = await sound;
  const a = Object.create(Sound.prototype), layers = {};
  a.loop = (id, _, gain, rate) => { layers[id] = { gain, rate }; };
  const run = (rpm, gear, sh, gas = 1) => {
    a.engine('grand', 25, gas, 1 / 30, null, .8, '#me', 0, { rpm, gear, sh });
    return layers['e_high#me'];
  };
  const pull = run(5000, 2, 0);
  assert.equal(a.g, 1);
  assert.equal(a.cut, 0);
  assert.ok(run(5000, 2, 0, 0).gain < pull.gain);
  const shift = run(4600, 3, .22);
  assert.ok(shift.rate < pull.rate && shift.gain < pull.gain);
  assert.ok(run(4600, 3, 0).gain > shift.gain);
  assert.equal(a.rpm, 4600);
});

test('rolling loops crossfade at constant power and soften in cabin and off asphalt', async () => {
  const { Sound } = await sound;
  const a = Object.create(Sound.prototype);
  a.c = { currentTime: 1 };
  a.motor = { frequency: { setTargetAtTime(hz) { a.hz = hz; } } };
  const mix = (v, seat = false, code = 1, snow = 0) => {
    const layers = [];
    a.loop = (id, bus, gain, rate) => layers.push({ gain, rate });
    a.rolling(v, seat, code, snow);
    return { hz: a.hz, power: Math.hypot(...layers.map(l => l.gain)), layers };
  };
  assert.equal(mix(0).power, 0);
  const mid = mix(17.5);
  assert.ok(Math.abs(mid.layers[0].gain - mid.layers[1].gain) < 1e-6);
  assert.ok(Math.abs(mid.power - mix(22).power) < 1e-6);
  assert.ok(mix(17.5, true).power < mid.power);
  for (const m of [mix(17.5, true), mix(17.5, false, 0), mix(17.5, false, 4), mix(17.5, false, 1, 1)]) assert.ok(m.hz < mid.hz);
});
