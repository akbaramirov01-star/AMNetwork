const test = require('node:test');
const assert = require('node:assert/strict');

function audio(t) {
  const contexts = [];
  class Context {
    currentTime = 5;
    state = 'running';
    targets = [];
    constructor() { contexts.push(this); }
    resume() { return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    decodeAudioData() { return { duration: 21 }; }
    createGain() {
      return { connect() {}, disconnect: () => this.disconnected = true,
        gain: { setTargetAtTime: (...a) => this.targets.push(a) } };
    }
    createBufferSource() {
      return { connect() {}, disconnect() {}, start: () => this.playing = true,
        stop: at => this.stopAt = at };
    }
  }
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  return { Context, contexts };
}

test('opening respects mute, fades the local loop and releases its context on repeat and exit', async t => {
  const { OpeningWind } = await import('../city/src/opening.js');
  const { Context, contexts } = audio(t);
  const wind = new OpeningWind(() => 'snd/n_leaves.mp3');
  await wind.start(Context, false);
  await wind.start(null, true);
  assert.equal(contexts.length, 0);
  await wind.start(Context, true);
  const first = contexts[0];
  assert.ok(first.playing && wind.src.loop);
  assert.ok(first.targets[0][0] > 0 && first.targets[0][0] < .2);
  await wind.start(Context, true);
  assert.equal(first.targets.at(-1)[0], 0);
  assert.equal(first.stopAt, 5.25);
  wind.stop();
  wind.stop();
  await new Promise(resolve => setTimeout(resolve, 330));
  assert.ok(contexts.every(c => c.disconnected && c.state === 'closed'));
  assert.equal(wind.ctx, null);
});

test('skipping during slow loading cancels the pending sound without affecting the next start', async t => {
  const { OpeningWind } = await import('../city/src/opening.js');
  const { Context, contexts } = audio(t);
  const wind = new OpeningWind(() => 'snd/n_leaves.mp3');
  let cancel, signal;
  fetch.mock.mockImplementationOnce((url, opts) => new Promise((resolve, reject) => {
    signal = opts.signal;
    cancel = reject;
  }));
  const old = wind.start(Context, true);
  await Promise.resolve();
  wind.stop();
  assert.ok(signal.aborted);
  await wind.start(Context, true);
  cancel(Error('cancelled'));
  await old;
  assert.equal(contexts[0].state, 'closed');
  assert.equal(wind.ctx, contexts[1]);
  assert.ok(wind.ctx.playing);
  wind.stop();
});
