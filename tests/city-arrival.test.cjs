const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the actual entry loop without loading WebGL into Node.
function game() {
  const src = fs.readFileSync(require.resolve('../city/src/main.js'), 'utf8');
  const life = { ready: false, ap: null, inn: null, inside: false };
  const context = vm.createContext({
    life, mode: 'life', last: 0, played: 0, still: 0, modal: null,
    requestAnimationFrame() {}, document: {}, kid: { tick() {} },
    W: { high: true, anim: [], frames: { leave() {} }, pace() {} }
  });
  vm.runInContext(src.slice(src.indexOf('let odd ='), src.indexOf('(async function init()')), context);
  return { life, step: context.loop, W: context.W };
}

test('DYU to DXB keeps the cabin, boarding bus and arrivals clock alive until exit', () => {
  const { life, step } = game();
  const calls = [];
  const street = () => { throw Error('street ran before loading finished'); };
  Object.setPrototypeOf(life, { frame: street });
  step(16);
  life.ap = {};
  life.frame = () => calls.push('flight');
  step(32);
  life.ap = null;
  life.inside = true;
  delete life.frame;
  step(48); // Ui constructed but run() not installed
  for (const scene of ['cabin', 'bus', 'arrivals']) {
    life.inn = scene === 'bus' ? null : {};
    life.frame = dt => { assert.ok(dt > 0); calls.push(scene); };
    step(64 + calls.length * 16);
  }
  life.inside = false;
  life.inn = null;
  delete life.frame;
  step(160);
  assert.deepEqual(calls, ['flight', 'cabin', 'bus', 'arrivals']);
});

test('standard quality reserves idle throttling for a stationary street, not the intro or flight', () => {
  for (const scene of ['intro', 'ap', 'inside', 'idle']) {
    const { life, step, W } = game();
    W.high = false;
    W.r = { info: {} };
    W.frames.measure = (l, info, dt) => l.frame(dt);
    let frames = 0;
    life.frame = () => frames++;
    life.ready = scene === 'intro' || scene === 'idle';
    if (life.ready) life.st = { p: { v: 0 } };
    if (scene !== 'idle') life[scene] = true;
    for (let i = 1; i <= 300; i++) step(i * 16);
    assert.equal(frames, scene === 'idle' ? 275 : 300, scene);
  }
});
