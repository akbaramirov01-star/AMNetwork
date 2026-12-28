const test = require('node:test'), assert = require('node:assert/strict');

async function setup() {
  const { FrameStats } = await import('../city/src/frame-stats.js');
  const info = { autoReset: true, reset() { this.render = { calls: 0, triangles: 0 }; } };
  const life = { st: {}, frame() {
    for (const n of [1, 2, 3]) {
      if (info.autoReset) info.reset();
      info.render.calls += n;
      info.render.triangles += 1000 * n;
    }
  } };
  const stats = new FrameStats();
  return { life, info, stats, frame: now => stats.measure(life, info, .1, now) };
}

test('Life measures wall intervals including stalls, independent of capped animation time', async () => {
  for (const rate of [60, 30, 8, 4, .2]) {
    const { frame, stats } = await setup();
    for (let i = 0; i <= 125; i++) frame(i * 1000 / rate);
    assert.ok(stats.summary().startsWith(rate.toFixed(1) + ' fps'));
    assert.match(stats.summary(), /n=120 · 6 calls · 6k/);
  }
});

test('Life reports nearest-rank p95, excludes pauses and separates cockpit from chase', async () => {
  const { frame, stats, life } = await setup();
  for (let i = 0; i <= 18; i++) frame(i * 20);
  frame(440); frame(700);
  assert.match(stats.summary(), /p50\/p95 20\/80 ms · n=20/);
  stats.pause(); frame(50000);
  assert.match(stats.summary(), /n=20 /);
  life.st.ride = 2; life.st.view = 2; frame(50020); frame(50045);
  assert.match(stats.summary(), /40.0 fps .*n=1 /);
  life.st.view = 0; frame(50065);
  assert.equal(stats.summary(), '… fps');
  frame(50085); stats.leave();
  assert.equal(stats.summary(), '… fps');
});

test('Life restores renderer counters on failed or skipped frames', async () => {
  const { frame, info, life, stats } = await setup();
  life.frame = () => {};
  frame(0); frame(10); assert.equal(stats.summary(), '… fps');
  life.frame = () => { throw Error('lost'); };
  assert.throws(() => frame(20), /lost/);
  assert.equal(info.autoReset, true);
});
