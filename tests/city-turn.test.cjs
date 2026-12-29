const test = require('node:test'), assert = require('node:assert/strict');
const load = () => import('../city/src/turn.js');
function mock() {
  const log = [];
  const doc = {
    documentElement: { async requestFullscreen() { log.push('enter'); doc.fullscreenElement = this; } },
    async exitFullscreen() { log.push('exit'); doc.fullscreenElement = null; }
  };
  const orientation = { async lock(value) { log.push(value); }, unlock() { log.push('unlock'); } };
  return { doc, orientation, log };
}

test('failed rotation leaves only fullscreen acquired by Life', async () => {
  const { requestWide } = await load();
  const { doc, log } = mock(), denied = { async lock() { throw Error('denied'); } };
  assert.equal(await requestWide(doc, denied), false);
  assert.deepEqual(log, ['enter', 'exit']);
  doc.fullscreenElement = doc.documentElement;
  assert.equal(await requestWide(doc, denied), false);
  assert.deepEqual(log, ['enter', 'exit']);
  assert.equal(doc.fullscreenElement, doc.documentElement);
});
test('manual phone rotation requires no fullscreen or lock API', async () => {
  const { requestWide } = await load();
  assert.equal(await requestWide({ documentElement: {} }, undefined), false);
});
test('returning to title releases landscape and owned fullscreen just once', async () => {
  const { requestWide, leaveWide } = await load(), { doc, orientation, log } = mock();
  assert.equal(await requestWide(doc, orientation), true);
  await leaveWide(doc, orientation);
  await leaveWide(doc, orientation);
  assert.deepEqual(log, ['enter', 'landscape', 'unlock', 'exit']);
});
