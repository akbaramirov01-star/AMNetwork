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
  return { life, step: context.loop };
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
