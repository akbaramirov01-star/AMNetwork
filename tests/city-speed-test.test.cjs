const test = require('node:test');
const assert = require('node:assert/strict');
const make = async () => new (await import('../city/src/frame-stats.js')).RouteStats();

test('the track runs for a minute of visible time, excluding hidden frames and the resume gap', async () => {
  const s = await make();
  s.tick(5000); s.draw(20);
  s.tick(5020); s.draw(40);
  s.pause();
  assert.equal(s.tick(100000), 20);
  s.draw(40);
  s.tick(100030); s.draw(20);
  assert.equal(s.report('Touch', '390×844'), 'Life R1 · Touch · 390×844 · 40.0 FPS · p50/p95 20/30 ms · 30 calls');
  assert.equal(s.tick(159979), 59999);
  assert.equal(s.tick(159995), 60000);
});

test('an empty draw does not inflate FPS and stalls remain in the distribution', async () => {
  const s = await make();
  s.tick(100); s.draw(10);
  s.tick(120); s.draw(0);
  assert.equal(s.report('Touch', '1×1'), null);
  s.tick(1100); s.draw(10);
  assert.match(s.report('Touch', '1×1'), /1.0 FPS · p50\/p95 1000\/1000 ms/);
});
