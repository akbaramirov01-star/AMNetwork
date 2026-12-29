// What one hears: real recordings (all CC0, see README), no music. The engine has four layers that follow the revolutions and the
// gas; an electric car hums and rolls; a hybrid starts its engine only under load. Birds in the morning, crickets at night, leaves,
// water, the market where a market is, cars that pass from one ear to the other, steps on stone, grass and snow. And voices.
import { A, has } from './asset.js';
const { min, max, abs, hypot, random, sin, cos, exp, floor, atan2, PI } = Math, KEY = 'amn_city_snd', cl = (x, a, b) => max(a, min(b, x));
// how a car is driven: electric, hybrid, diesel, petrol
const EV = /^(ev|byd|aion|mini)/, HY = /^hyb/, DI = /^(offroad|van|bus|truck)/, GEAR = [118, 66, 45, 33, 26, 21];
// starter, idling and horn were recorded at the real car or at one of the same maker (tools and credits: credits.html)
const PACK = { lux: 'e', grand: 'e', camry1: 'camry', camry2: 'camry', camry3: 'camry', camry4: 'camry', monj: 'santafe', bmw5: 'bmw', rx: 'rx', astra: 'astra', cclass: 'c', byd: 'byd', aion: 'aion', noor: 'e', mini: 'byd', duster: 'santafe', saab: 'vectra', sedan80: 'astra', lsuv: 'rx', suv: 'santafe', sedan: 'camry', hatch: 'astra', hatch90: 'vectra', sedan90: 'avante', gt: 'bmw', super: 'bmw', ssuv: 'bmw', offroad: 'corolla', mpv: 'sonata', ev: 'aion', evsuv: 'byd' }, own = (k, w) => { const n = 'car/' + (PACK[k] || '-') + '_' + w; return has('snd/' + n + '.mp3') ? n : null; };
const BAZ2 = /istanbul|sarajevo|kazan|moscow|almaty|berlin|paris|london/;
export class Sound {
  constructor(LS) {
    this.LS = LS; this.on = LS.get(KEY) !== '0'; this.B = new Map(); this.lp = new Map(); this.rpm = 850; this.g = 0; this.wake = () => { if (this.on && this.live) this.start(); }; for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, this.wake, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.c?.suspend(); else if (this.on && this.live) this.c?.resume(); });
  }
  // switched on by hand: then it is heard even when the phone is on silent
  set(v) { this.on = v; this.LS.set(KEY, v ? '1' : '0'); this.loud = v; if (v) { this.session(); this.start(); } else this.c?.suspend(); }
  session() { try { if (navigator.audioSession) navigator.audioSession.type = this.loud || this.LS.get(KEY) === '1' ? 'playback' : 'ambient'; } catch (e) {} }
  start() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; let c; this.session(); try { c = this.c = new X({ sampleRate: 32000 }); } catch (e) { try { c = this.c = new X(); } catch (x) { return; } }
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 5; lim.connect(c.destination); this.out = lim; this.m = G(0, lim); this.m.gain.setTargetAtTime(.9, c.currentTime, 1); this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 16000; this.f.connect(this.m); this.world = G(1, this.f); this.car = G(1, this.m); this.voice = G(1, this.m);
    // Only rolling noise and the motor pass through the cabin. Keep alerts clear.
    this.motor = c.createBiquadFilter();
    this.motor.type = 'lowpass';
    this.motor.Q.value = -4;
    this.motor.frequency.value = 6000;
    this.motor.connect(this.car);
    // the whine of an electric motor: two pure tones, very soft
    const o = c.createOscillator(), p = c.createOscillator(), g = this.wh = G(0, this.motor); o.type = 'sine'; p.type = 'triangle'; o.connect(g); p.connect(g); o.start(); p.start(); this.w1 = o.frequency; this.w2 = p.frequency; for (const n of ['n_city', 's_stone', 'horn1']) this.get(n);
  }
  get ok() { return this.c?.state === 'running'; }
  get(n) { let b = this.B.get(n); if (b !== undefined) return b; const u = 'snd/' + n + '.mp3'; if (!has(u)) { this.B.set(n, null); return null; } this.B.set(n, null); fetch(A(u)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => { const p = this.c.decodeAudioData(a, ok, no); p?.then?.(ok, no); })).then(q => this.B.set(n, q)).catch(() => { setTimeout(() => this.B.delete(n), 9000); }); return null; }
  // a sound without an end: started when it is needed, taken away when it has been silent for a while
  loop(n, bus, v, rate = 1, pan = 0, k = .15) {
    const id = n, c = this.c; let l = this.lp.get(id); if (!l) { if (v < .002) return; const file = n.split('#')[0], b = this.get(file); if (!b) return; const s = c.createBufferSource(), g = c.createGain(), q = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.loop = true; const L = LEN[file] || b.duration - .5; s.loopStart = .12; s.loopEnd = .12 + L; g.gain.value = 0; s.connect(g); if (q) { g.connect(q); q.connect(bus); } else g.connect(bus); s.start(0, .12 + random() * L * .98); l = { s, g: g.gain, r: s.playbackRate, p: q?.pan, t: 0, q: 0 }; this.lp.set(id, l); }
    const t = c.currentTime; l.g.setTargetAtTime(v, t, k); l.r.setTargetAtTime(cl(rate, .25, 3.6), t, min(k, .08)); if (l.p) l.p.setTargetAtTime(cl(pan, -1, 1), t, .08); l.t = v < .002 ? l.t + 1 : 0; l.seen = 1; if (l.t > 60) { try { l.s.stop(); } catch (e) {} this.lp.delete(id); }
  }
  // one single sound; d: metres away
  play(n, v = 1, o = {}) { if (!this.ok) return null; const b = this.get(n); if (!b) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(), q = o.pan && c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = v; s.connect(g); if (q) { q.pan.value = cl(o.pan, -1, 1); g.connect(q); q.connect(o.bus || this.world); } else g.connect(o.bus || this.world); if (o.len) s.start(c.currentTime + (o.at || 0), o.from || 0, o.len); else s.start(c.currentTime + (o.at || 0), o.from || 0); return s; }
  far(d, r = 9) { return 1 / (1 + (d / r) ** 1.7); }
  side(x, z) { const S = this.S; if (!S) return 0; const P = S.p, a = atan2(x - P.x, z - P.z) - (S.c.a + PI); return -sin(a) * .85; }
  // the own horn
  // the own horn sounds at once and as long as the button is held: the steady middle of the recording goes round
  ready(k) { const n = own(k, 'horn') || 'horn1'; if (this.ok) this.get(n); return n; }
  toot(k, on = 1) { if (!on) { const h = this.hn; this.hn = null; if (h) { const c = this.c, t = max(c.currentTime, h.t + .16); h.g.gain.setTargetAtTime(0, t, .025); h.s.stop(t + .2); } return; } if (!this.ok || this.hn) return; const b = this.get(this.ready(k)) || this.get('horn1'); if (!b) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), D = b.getChannelData(0), R = b.sampleRate; b.on ??= (() => { let p = 0; for (let i = 0; i < D.length; i += 7) p = max(p, abs(D[i])); let a = 0; while (a < D.length && abs(D[a]) < p * .25) a++; let z = D.length - 1; while (z > a && abs(D[z]) < p * .3) z--; return [max(0, a / R - .004), z / R]; })(); const [a, z] = b.on, L = z - a; s.buffer = b; s.loop = true; s.loopStart = a + L * .3; s.loopEnd = a + L * .72; g.gain.value = .6; s.connect(g); g.connect(this.car); s.start(0, a); this.hn = { s, g, t: c.currentTime }; }
  // a kerb under the wheel, a wheel that falls into the channel
  bump(v, deep) { this.play(deep ? 'crash3' : 'hbrake', deep ? .5 + v * .3 : .25 + v * .4, { bus: this.car, rate: deep ? .7 : .55 }); }
  horn(d = 0, x, z, k = 'horn1') { this.play(k, .5 * this.far(d, 14), { pan: x === undefined ? 0 : this.side(x, z), rate: .96 + random() * .08 }); }
  bell() { if (!this.ok) return; const c = this.c; for (const [f, at] of [[2100, 0], [2640, .05], [2100, .28], [2640, .33]]) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .4); o.connect(g); g.connect(this.world); o.start(t); o.stop(t + .45); } }
  // a blow: a scratch, a dent, a crash with glass
  thud(v) { const k = cl((v - 1) / 11, 0, 1); this.play(v < 4 ? 'crash3' : v < 9 ? 'crash2' : 'crash4', .35 + k * .65, { bus: this.car, rate: 1.05 - k * .1 }); if (v > 7) this.play('glass', .25 + k * .5, { bus: this.car, at: .06 }); if (v > 11) this.play('crash1', .6, { bus: this.car, at: .02 }); }
  // getting in or out: the door opens and falls shut, inside the belt clicks
  doors(k) { for (const n of ['door_o', 'door_c', 'belt']) this.get(n); setTimeout(() => { this.play('door_o', .8, { bus: this.car }); this.play('door_c', .75, { bus: this.car, at: k > 1 ? .55 : .8 }); if (k > 1) this.play('belt', .6, { bus: this.car, at: 1.5 }); }, 60); }
  splash() { this.play('splash', .5); }
  // ——— work of the hands: a page that turns, a spade in the earth, earth that falls, a palm that presses it, water from a can (deeds.js, plant.js)
  paper(v = 1) { if (!this.ok || !this.on) return; const c = this.c, n = floor(c.sampleRate * .42), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let g = 0; for (let i = 0; i < n; i++) { const u = i / n; if (i % 90 === 0) g = .35 + random() * .65; d[i] = (random() * 2 - 1) * g * Math.sin(PI * u) ** 1.6 * (.45 + .55 * Math.sin(u * 5.2) ** 2); } const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createBiquadFilter(), q = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 3100 + random() * 900; f.Q.value = .7; f.frequency.linearRampToValueAtTime(5200, c.currentTime + .4); h.type = 'highpass'; h.frequency.value = 900; q.gain.value = .11 * v; s.connect(f); f.connect(h); h.connect(q); q.connect(this.m); s.start(); }
  spade(v = 1) { const o = floor(random() * 6) * .5; this.play('s_stone', .5 * v, { rate: .62 + random() * .08, from: o, len: .34 }); this.play('s_snow', .55 * v, { rate: .7 + random() * .1, from: o, len: .4, at: .03 }); }
  earth(v = 1) { const o = floor(random() * 5) * .5; this.play('s_grass', .7 * v, { rate: .72 + random() * .12, from: o, len: .5 }); this.play('s_snow', .22 * v, { rate: 1.2 + random() * .2, from: o, len: .3, at: .05 }); }
  pat(v = 1) { const o = floor(random() * 6) * .5; this.play('s_snow', .38 * v, { rate: .52 + random() * .08, from: o, len: .26 }); this.play('s_grass', .3 * v, { rate: .6, from: o, len: .2 }); }
  pour(v) { if (this.ok) this.loop('n_rain#can', this.world, v, 1.7, 0, .12); }
  // somebody speaks: the voice of the language, from where the person stands. k: which phrase, f: a woman, r: a little higher or deeper
  say(lang, k, o = {}) { if (!this.ok || !this.on) return false; const n = 'v/' + lang + '/' + (o.f ? 'f_' : 'm_') + k, u = 'snd/' + n + '.mp3'; if (!has(u)) return false; const go = () => { const b = this.B.get(n); if (!b) return false; const S = this.S, d = o.x === undefined || !S ? 0 : hypot(o.x - S.p.x, o.z - S.p.z); let at = 0; if (this.vEnd && this.vEnd > this.c.currentTime && o.next) at = this.vEnd - this.c.currentTime + .08; else if (this.vs) try { this.vs.stop(); } catch (e) {} this.vs = this.play(n, (o.v || 1) * this.far(d, 7), { bus: this.voice, rate: o.r || 1, pan: o.x === undefined ? 0 : this.side(o.x, o.z) * .7, at }); this.vEnd = this.c.currentTime + at + b.duration / (o.r || 1); return true; }; if (this.B.get(n)) return go(); this.get(n); let i = 0; const w = () => { if (this.B.get(n)) go(); else if (++i < 25) setTimeout(w, 60); }; w(); return true; }
  // the engine under the bonnet: revolutions from the speed and the gear, four recordings that melt into each other
  engine(k, v, gas, dt, bus, vol, id, pan = 0, real = null) {
    const ev = EV.test(k), hy = HY.test(k), kmh = v * 3.6;
    if (ev || hy && kmh < 46 && gas < .75) { this.fade(['e_idle', 'e_low', 'e_mid', 'e_high'], id, bus); this.loop('ev_run' + id, bus, vol * min(.75, v * .045), .62 + v * .022, pan); return; }
    if (hy) this.loop('ev_run' + id, bus, vol * min(.3, v * .02), .62 + v * .022, pan);
    if (real?.rpm) {
      // drive.js owns the transmission, including the .28/.20 s torque cuts.
      this.rpm = real.rpm;
      this.g = max(0, (real.gear || 1) - 1);
      this.cut = real.sh > 0 ? real.sh : 0;
    } else {
      // Passenger vehicles without drivetrain telemetry.
      const di = DI.test(k), top = di ? 2300 : gas > .6 ? 3900 : 2650, low = di ? 1050 : 1350; let g = this.g; if (kmh * GEAR[g] * (di ? .8 : 1) > top && g < 5) g++; else if (g > 0 && kmh * GEAR[g] * (di ? .8 : 1) < low) g--; if (g !== this.g) { this.g = g; this.cut = .16; } this.cut = max(0, (this.cut || 0) - dt); const want = max(di ? 640 : 820, kmh * GEAR[this.g] * (di ? .8 : 1) + (kmh < 14 ? gas * 1500 * (1 - kmh / 14) : 0)); this.rpm += (want - this.rpm) * min(1, dt * (want > this.rpm ? 7 : 5));
    }
    const n = this.rpm, idle = own(k, 'idle'), load = this.cut ? .18 : .34 + .66 * max(0, gas), w = (a, b, c, d) => n < a || n > d ? 0 : n < b ? sin((n - a) / (b - a) * PI / 2) : n > c ? cos((n - c) / (d - c) * PI / 2) : 1;
    if (idle) this.loop(idle + id, bus, vol * .95 * w(0, 1, 950, 1700), n / 745, pan, .08); else this.loop('e_idle' + id, bus, vol * .9 * w(0, 1, 950, 1700), n / 860, pan, .08); this.loop('e_low' + id, bus, vol * .75 * load * w(850, 1500, 1800, 2500), n / 1440, pan, .08); this.loop('e_mid' + id, bus, vol * .75 * load * w(1700, 2500, 3300, 4300), n / 3000, pan, .08); this.loop('e_high' + id, bus, vol * .8 * load * w(3200, 4100, 9e3, 1e4), n / 3700, pan, .08);
  }
  // what the hands do in the car: door, belt, starter
  car1(e, k) { const b = this.car, P = (n, v, o) => this.play(n, v, { bus: b, ...o }), op = own(k, 'open'), sh = own(k, 'shut'), st = own(k, 'start'); for (const n of ['door_o', 'door_c', 'belt', op, sh, st, own(k, 'idle')]) if (n) this.get(n); if (e === 'open') P(op || 'door_o', .8); if (e === 'shut') P(sh || 'door_c', .85); if (e === 'belt') P('belt', .6); if (e === 'unbelt') P('belt', .5, { rate: .86 }); if (e === 'start') { this.lit = 0; if (st) { P(st, .9); this.lit = this.c ? this.c.currentTime + max(.5, (this.B.get(st)?.duration || 1.4) - .45) : 0; } } }
  fade(L, id, bus) { for (const n of L) if (this.lp.has(n + id)) this.loop(n + id, bus, 0); }
  pauseCar(paused) {
    if (!this.car || paused === this.pausedCar) return;
    this.pausedCar = paused;
    this.car.gain.setTargetAtTime(paused ? 0 : 1, this.c.currentTime, .045);
  }
  rolling(v, seat, code, snow) {
    // Match drive.js surface codes. On loose ground soften the top end
    // and slow the same road recordings rather than adding sharp impacts.
    const soft = code === 4 || code === 0 || snow > .5;
    const mix = cl((v - 13) / 9, 0, 1);
    const level = min(.72, v * v * .0021 + v * .012) * (seat ? .5 : .78);
    const rate = soft ? .72 : 1;
    const hz = (seat ? 1800 : 6500) * (soft ? .65 : 1);
    this.motor.frequency.setTargetAtTime(hz, this.c.currentTime, .12);
    this.loop('c_r50#me', this.motor, level * cos(mix * PI / 2), rate * (.55 + v * .032));
    this.loop('c_r90#me', this.motor, level * sin(mix * PI / 2), rate * (.62 + v * .0155));
  }
  frame(dt, S, night) {
    const c = this.c; this.S = S; if (!this.ok || !S?.p) return; const P = S.p, live = !S.rig || S.rig.o !== S.own || S.rig.on, w = S.wheels || (S.en && S.rig?.on ? S.own : null), inCar = S.ride > 1 && (S.ride !== 2 || live) || !!(S.en && S.rig?.on), seat = inCar && S.view === 2, v = abs(inCar ? w?.v || 0 : P.v || 0), t = c.currentTime, sn = S.season || {}, gas = S.ride === 2 ? cl(S.path ? (w?.a || 0) * .45 + .15 : S.pedal ? S.pedal.gas : -(S.stick?.[1] || 0), -1, 1) : cl((w?.a || 0) * .45 + .15, -1, 1);
    this.f.frequency.setTargetAtTime(seat ? 1500 : inCar ? 6500 : 16000, t, .25); this.world.gain.setTargetAtTime(seat ? .5 : 1, t, .25);
    // the own car or the taxi
    const vehicle = inCar && w ? w : null;
    if (this.vehicle !== vehicle) {
      this.vehicle = vehicle;
      this.g = this.cut = 0;
      this.rpm = 850;
      for (const [n, l] of this.lp) if (n.endsWith('#me')) {
        l.g.setTargetAtTime(0, t, .025);
        l.s.stop(t + .15);
        this.lp.delete(n);
      }
    }
    if (vehicle) {
      const k = w.k || 'sedan', out = seat ? .55 : .8;
      if (!this.lit || t > this.lit) this.engine(k, v, w.thr ?? gas, dt, this.motor, out, '#me', 0, S.ride === 2 ? w : null);
      this.rolling(v, seat, S.s?.get?.(w.x, w.z), sn.snow);
      const ev = EV.test(k) || HY.test(k) && v < 12; this.wh.gain.setTargetAtTime(ev ? min(.02, v * .0016) * (.4 + abs(gas)) : 0, t, .15); this.w1.setTargetAtTime(140 + v * 46, t, .06); this.w2.setTargetAtTime(280 + v * 92, t, .06); if ((w.slip || 0) > 2.4 && v > 4) { if (!this.sk || t > this.sk) { this.sk = t + 1.5; this.play('sq' + (1 + floor(random() * 3)), min(.6, w.slip * .1), { bus: this.car }); } } if (w.ind && w.ind !== 0 && seat) { this.tk1 = (this.tk1 || 0) - dt; if (this.tk1 <= 0) { this.tk1 = .8; this.play('ind', .4, { bus: this.car }); } } }
    else { for (const n of this.lp.keys()) if (/_idle#me$/.test(n)) this.loop(n, this.car, 0); for (const n of ['e_idle', 'e_low', 'e_mid', 'e_high', 'ev_run', 'c_r50', 'c_r90']) if (this.lp.has(n + '#me')) this.loop(n + '#me', this.car, 0); this.wh.gain.setTargetAtTime(0, t, .2); if (S.own && !S.ride) this.g = 0; }
    this.tk = (this.tk || 0) - dt; if (this.tk <= 0) { this.tk = .1; this.around(S, P, t, night, sn, inCar, seat, v); } this.feet(dt, S, P, v, sn); this.now(dt, S, P, night, sn, inCar);
  }
  // everything that is there all the time
  around(S, P, t, night, sn, inCar, seat, v) {
    const hour = (S.day || 0) * 24, cold = sn.snow || 0, bare = 1 - max(cold, sn.bare || 0) * .8, D = S.id || '', main = S.net?.street(P.x, P.z, 3); this.loop('n_city', this.world, .34 * (1 - night * .55) * (main && main.d < 60 ? 1 : .6)); if (!this.tt || t > this.tt) { this.tt = t + 3; this.wood = min(1, this.trees(S, P).length / 14); } const wood = this.wood || 0, gust = .5 + .5 * sin(t * .21) * sin(t * .13 + 1); this.loop('n_leaves', this.world, (.05 + .3 * wood * gust) * bare + (S.gloom || 0) * .15);
    const dawn = exp(-(((hour - 7) / 2.6) ** 2)) + .5 * exp(-(((hour - 18) / 2) ** 2)) + .22; this.loop('n_birds', this.world, (1 - night) * (1 - cold) * min(1, .25 + wood) * .5 * dawn * (1 - (sn.wet || 0) * .6)); this.loop('n_sparrow', this.world, (1 - night) * wood * .22 * (1 - cold * .7), 1, .35); this.loop('n_night', this.world, night * bare * (.08 + .3 * wood) * (hour > 19 || hour < 5 ? 1 : 0));
    let j = 99, jx = 0, jz = 0; for (const w of S.s?.jets || []) { const d = hypot(w[0] - P.x, w[1] - P.z); if (d < j) { j = d; [jx, jz] = w; } } this.loop('n_fountain', this.world, .8 * this.far(j, 7) * (cold > .5 ? 0 : 1), 1, j < 90 ? this.side(jx, jz) * .6 : 0); if (!this.rt || t > this.rt) { this.rt = t + 2; this.rv = this.river(S, P); } this.loop('n_river', this.world, .55 * this.far(this.rv, 16));
    let m = 999, mx = 0, mz = 0; for (const b of S.bazaars || []) { const d = max(0, hypot(b[0] - P.x, b[1] - P.z) - (b[2] || 14)); if (d < m) { m = d; [mx, mz] = b; } } this.loop(BAZ2.test(D) ? 'n_bazaar2' : 'n_bazaar1', this.world, .75 * this.far(m, 22) * (hour > 6.5 && hour < 20 ? 1 : .08), 1, m < 200 ? this.side(mx, mz) * .5 : 0);
    const rain = (sn.wet || 0) > .3 && (S.fu?.r.value || 0) > .05 ? 1 : 0; this.loop('n_rain', this.car, inCar ? rain * .8 : 0, 1, 0, .8); this.loop('n_rain2', this.world, inCar ? 0 : rain * .9, 1, 0, .8); if (rain) { this.th = (this.th ?? 20) - .1; if (this.th <= 0) { this.th = 25 + random() * 60; this.play('thunder', .25 + random() * .3, { rate: .85 + random() * .25 }); } }
    // cars that pass: tyres and engine, louder near by, higher while they come
    const L = (S.cars || []).filter(c => !c.dead && c.x !== undefined).map(c => [hypot(c.x - P.x, c.z - P.z), c]).filter(a => a[0] < 85).sort((a, b) => a[0] - b[0]).slice(0, 4), own = S.wheels; if (S.own && S.own !== own && abs(S.own.v || 0) > .5) L.push([hypot(S.own.x - P.x, S.own.z - P.z), S.own]); for (let i = 0; i < 4; i++) { const a = L[i], id = '#' + i; if (!a) { for (const n of ['c_r50', 'e_low', 'e_mid', 'e_high', 'ev_run', 'b_in', 'e_idle']) if (this.lp.has(n + id)) this.loop(n + id, this.world, 0); continue; } const [d, c] = a, u = c.v || 0, vr = ((P.x - c.x) * sin(c.h) + (P.z - c.z) * cos(c.h)) / (d || 1) * u, dop = 1 / (1 - cl(vr / 343, -.2, .2)), sport = /^(gt|super|ssuv)$/.test(c.k || ''), g = this.far(d, sport ? 22 : c.big ? 15 : 11) * (inCar ? .75 : 1), pan = this.side(c.x, c.z), ev = EV.test(c.k || ''), pull = max(0, c.a || 0); this.loop('c_r50' + id, this.world, g * min(.9, u * .075), (.55 + u * .032) * dop, pan); this.loop('ev_run' + id, this.world, ev ? g * min(.5, u * .05) : 0, (.6 + u * .022) * dop, pan); /* gears: the engine climbs and falls back */ const gs = [0, 5, 9.5, 15, 23, 40], gi = gs.findIndex((q, j) => u < gs[j + 1]), rv = gi < 0 ? 1 : (u - gs[gi]) / (gs[gi + 1] - gs[gi]); this.loop('e_idle' + id, this.world, ev ? 0 : g * max(0, .5 - u * .12) * (c.big ? 1.3 : sport ? 1.2 : .8), (c.big ? .62 : sport ? .92 : 1) * dop, pan); this.loop('e_low' + id, this.world, ev ? 0 : g * min(1, u * .3) * ((c.big ? .5 : .2) + min(.4, pull * .25)), (c.big ? .52 + rv * .22 : .72 + rv * .4) * dop, pan); this.loop('e_mid' + id, this.world, sport ? g * min(1, u * .2) * (.5 + min(.5, pull * .3)) : 0, (.7 + rv * .5) * dop, pan); this.loop('e_high' + id, this.world, sport ? g * max(0, rv - .45) * (.5 + min(.5, pull * .4)) : 0, (.72 + rv * .4) * dop, pan); this.loop('b_in' + id, this.world, c.big ? g * .6 : 0, .7 + u * .02, pan); }
  }
  trees(S, P) { const O = []; for (const t of S.s?.trees || []) if (abs(t[0] - P.x) < 24 && abs(t[1] - P.z) < 24) { O.push(t); if (O.length > 16) break; } return O; }
  river(S, P) { let b = 99; for (const rs of S.s?.water || []) for (const p of rs[0]) { const d = hypot(p[0] - P.x, p[1] - P.z); if (d < b) b = d; } return b; }
  feet(dt, S, P, v, sn) {
    if (!S.ride && !P.in && !P.air && !P.sat && v > .4) { this.st = (this.st || 0) + v * dt; if (this.st > (v > 3 ? 1.15 : .72)) { this.st = 0; const g = S.s?.get(P.x, P.z) === 4, k = (sn.snow || 0) > .5 ? 's_snow' : g ? 's_grass' : 's_stone', i = floor(random() * 6); this.play(k, (v > 3 ? .5 : .3) * (g ? .8 : 1) * (.85 + random() * .3), { from: i * .5, len: .36, rate: .94 + random() * .12 }); } } if (P.in && !this.wasIn) this.splash(); this.wasIn = P.in;
  }
  // now and then something single
  now(dt, S, P, night, sn, inCar) { this.bd = (this.bd ?? 9) - dt; if (this.bd > 0) return; this.bd = 14 + random() * 26; if (inCar || (sn.snow || 0) > .5) return; const h = (S.day || 0) * 24, k = random(); if (h > 4.5 && h < 8 && k < .35) this.play('rooster', .12, { pan: random() * 1.6 - .8 }); else if (night < .4 && k < .7) this.play('pigeon', .16, { pan: random() * 1.6 - .8 }); else if (night < .4) this.play('wings', .25, { pan: random() * 1.6 - .8 }); }
  stop() { this.live = false; if (this.c) { this.m.gain.setTargetAtTime(0, this.c.currentTime, .15); setTimeout(() => { if (!this.live) this.c?.suspend(); }, 600); } }
  begin() { this.live = true; if (this.c) { this.m.gain.setTargetAtTime(.9, this.c.currentTime, .5); if (this.on) this.c.resume(); } }
}
// seconds of the loops as they were made (S/snd/make.py)
const LEN = { 'car/astra_idle': 7.95, 'car/camry_idle': 2.9, 'car/rx_idle': 7.95, 'car/c_idle': 7.95, 'car/avante_idle': 7.95, 'car/e_idle': 3.1, 'car/vectra_idle': 3, 'car/bmw_idle': 7.95, 'car/corolla_idle': 7.95, 'car/sonata_idle': 5.2, 'car/santafe_idle': 7.95, 'car/byd_idle': 7.95, e_idle: 8, e_low: 2.6, e_mid: 7, e_high: 1.5, c_r50: 12, c_r90: 12, ev_run: 10, n_birds: 24, n_sparrow: 18, n_night: 20, n_leaves: 20, n_fountain: 14, n_river: 14, n_city: 22, n_bazaar1: 26, n_bazaar2: 26, n_rain: 16, n_rain2: 16, b_in: 20 };
