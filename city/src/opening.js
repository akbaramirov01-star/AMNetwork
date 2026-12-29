// A temporary wind bed for the loading screen and the descent. Only the
// start gesture can open it. The street owns its own mixer once play begins.
export class OpeningWind {
  constructor(url) { this.url = url; }

  async start(Context, enabled) {
    this.stop();
    if (!enabled || !Context) return;
    let ctx;
    try {
      ctx = this.ctx = new Context();
      const request = this.request = new AbortController();
      // Resume synchronously in the click handler, before awaiting network I/O.
      await ctx.resume();
      if (ctx !== this.ctx) return;
      const res = await fetch(this.url(), { signal: request.signal });
      if (!res.ok) throw Error('wind');
      const data = await res.arrayBuffer();
      if (ctx !== this.ctx) return;
      const buffer = await ctx.decodeAudioData(data);
      if (ctx !== this.ctx) return;
      const src = this.src = ctx.createBufferSource(), gain = this.gain = ctx.createGain();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = .12;
      src.loopEnd = Math.min(20.12, buffer.duration);
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(.13, ctx.currentTime, .65);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, .12);
    } catch {
      // A slow response from an earlier start must not stop a newer one.
      if (ctx && this.ctx === ctx) this.stop();
    }
  }

  stop() {
    const { ctx, src, gain, request } = this;
    if (!ctx) return;
    this.ctx = this.src = this.gain = this.request = null;
    request.abort();
    const close = () => {
      src?.disconnect();
      gain?.disconnect();
      ctx.close().catch(() => {});
    };
    if (src && ctx.state === 'running') {
      gain.gain.setTargetAtTime(0, ctx.currentTime, .045);
      src.stop(ctx.currentTime + .25);
      setTimeout(close, 300);
    } else close();
  }
}
