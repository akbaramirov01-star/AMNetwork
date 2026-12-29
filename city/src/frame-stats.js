// Wall time between submitted frames, independent of the simulation time step.
// Keep only the current camera's last 120 intervals. Sort only on menu open.
export class FrameStats {
  times = [];
  leave() { this.scene = null; this.times.length = 0; this.pause(); }
  pause() { this.last = null; }
  measure(life, info, dt, now = performance.now()) {
    const s = life.st, scene = life.ap || life.inn || s;
    const view = scene === s && s?.ride ? s.ride + '/' + s.view : 'walk';
    if (scene !== this.scene || view !== this.view) {
      this.scene = scene; this.view = view;
      this.times.length = this.pos = 0;
      this.pause();
    }
    const auto = info.autoReset;
    info.autoReset = false;
    try {
      info.reset();
      life.frame(dt);
    } finally { info.autoReset = auto; }
    if (!info.render.calls) return;
    if (this.last != null && now > this.last) {
      this.times[this.pos] = now - this.last;
      this.pos = (this.pos + 1) % 120;
    }
    this.last = now;
    this.calls = info.render.calls;
    this.triangles = info.render.triangles;
  }
  summary() {
    const a = this.times.slice().sort((x, y) => x - y), n = a.length;
    if (!n) return '… fps';
    const fps = 1000 * n / a.reduce((x, y) => x + y, 0);
    const ms = p => Math.round(a[Math.ceil(p * n) - 1]);
    return fps.toFixed(1) + ' fps · p50/p95 ' + ms(.5) + '/' + ms(.95) + ' ms · n=' + n +
      ' · ' + this.calls + ' calls · ' + Math.round(this.triangles / 1000) + 'k △';
  }
}

// Independent of the rolling HUD sample. Measure visible wall time across
// camera switches, with no interval spanning a pause or counting a blank draw.
export class RouteStats {
  elapsed = 0;
  samples = [];
  calls = 0;
  frames = 0;
  pause() { this.last = this.drawn = null; }
  tick(now) {
    if (this.last != null) this.elapsed += Math.max(0, now - this.last);
    this.last = now;
    return Math.min(60000, this.elapsed);
  }
  draw(calls) {
    if (!(calls > 0)) return;
    if (this.drawn != null && this.last > this.drawn) this.samples.push(this.last - this.drawn);
    this.drawn = this.last;
    this.calls += calls;
    this.frames++;
  }
  report(device, size) {
    const a = this.samples.sort((x, y) => x - y), n = a.length;
    if (!n) return null;
    const ms = p => Math.round(a[Math.ceil(n * p) - 1]);
    return 'Life R1 · ' + device + ' · ' + size + ' · ' +
      (1000 * n / a.reduce((x, y) => x + y, 0)).toFixed(1) + ' FPS · p50/p95 ' +
      ms(.5) + '/' + ms(.95) + ' ms · ' + Math.round(this.calls / this.frames) + ' calls';
  }
}
