// The opening of a city: the whole of it from the sky, names over the roofs, then down along the street to the back of the hero.
// While the three-dimensional city is being built, its real houses and streets light up on the screen, seen from the same point.
import * as THREE from 'three';
import { undm } from './osm.js';
import { A, has } from './asset.js';
const { min, max, sin, cos, PI, hypot, atan2, exp, abs, log, floor } = Math, D2 = PI / 180, ease = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * t; }, st01 = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// where the camera stands at first: direction in degrees (0 = south of the city, looking north), height and distance in metres
const FROM = { dushanbe: [8, 1750, 4300], istanbul: [205, 1400, 3300], dubai: [140, 1500, 3400], doha: [225, 1400, 3200], almaty: [4, 1700, 4300], newyork: [28, 1600, 3700], sarajevo: [270, 1300, 3000], kualalumpur: [215, 1500, 3300], marrakesh: [8, 1400, 3600] };
export const start = id => FROM[id] || [15, 1550, 3600];
const FOV = 46, pose = (id, t = 0) => { const [az, h, d] = start(id), a = az * D2 + t * .012, f = d * .16; return { p: [sin(a) * d, h - t * 14, cos(a) * d], l: [-sin(a) * f, 0, -cos(a) * f], a }; };
export class Intro {
  constructor(S, o) {
    this.S = S; this.o = o; this.t = 0; this.id = o.id; const [az, h, d] = start(o.id); this.hold = o.quick ? .7 : 2.4; this.T = o.quick ? 5.2 : 10.4; this.az = az * D2; this.h = h; this.d = d;
    // the place where the ordinary camera will stand
    S.c.x = S.c.z = undefined; S.camera(1); const C = S.cam, p = S.p; this.E = C.position.clone(); this.Q = C.quaternion.clone(); this.fov = C.fov; this.end = { a: atan2(this.E.x - p.x, this.E.z - p.z), r: max(1.5, hypot(this.E.x - p.x, this.E.z - p.z)), y: max(1.4, this.E.y) };
    // the way down stays above the roofs
    const N = this.N = 80, need = Array.from({ length: N + 1 }, (_, i) => { if (i > N - 4) return 0; const q = this.at(i / N, false); return max(0, this.roof(q.x, q.z) + 12 - q.y); }); let L = need.slice(); for (let k = 0; k < 50; k++) L = L.map((v, i) => i > N - 4 ? 0 : max(need[i], (L[max(0, i - 1)] + 2 * v + L[i + 1]) / 4)); this.lift = L;
    S.sky3 = [0, 0, 2700]; S.aloft = true; this.cam0 = S.camera; S.camera = () => this.camera(); const el = this.el = document.createElement('div'); el.id = 'tour'; el.innerHTML = '<div class="tr-n"></div><button type="button" class="b tr-go">' + o.skip + '</button>'; document.body.append(el); el.onclick = () => this.skip(); this.names();
  }
  skip() { if (this.t < this.T - 1.5) this.jump = 1; }
  roof(x, z) { let h = 0; for (const [dx, dz] of [[0, 0], [13, 0], [-13, 0], [0, 13], [0, -13]]) { const j = this.S.city.hit(x + dx, z + dz); if (j >= 0 && this.S.d.b[j][2] <= 250) h = max(h, this.S.d.b[j][1] / 10); } return h; }
  async names() { const f = 'data/wide/n_' + this.id + '.json'; if (!has(f)) return; try { const L = await (await fetch(A(f))).json(), box = this.el.querySelector('.tr-n'); this.L = L.map(([x, z, k, n]) => { const e = document.createElement('span'); e.className = 'tr-' + k; e.textContent = n[this.o.lang] || n.en; box.append(e); return { e, x, z, y: (this.S.wd ? this.S.wd.y(x, z) : 0) + (k === 'w' ? 10 : 70), w: 0 }; }); } catch (e) { this.L = null; } }
  // u: 0 high above, 1 behind the hero; the way shrinks evenly, like a zoom
  at(u, lift = true) { const e = this.end, r = exp(mix(log(this.d), log(e.r), u)), y = exp(mix(log(this.h), log(e.y), u)), a = turn(this.az, e.a, st01(.1, .8, u)), c = min(1, u * 1.3) ** .55, px = this.S.p.x * c, pz = this.S.p.z * c, i = min(this.N - .001, u * this.N), f = floor(i), l = lift ? mix(this.lift[f], this.lift[f + 1], i - f) : 0; return { x: px + sin(a) * r, z: pz + cos(a) * r, y: y + l, a, px, pz, r }; }
  camera() {
    const S = this.S, C = S.cam, u = this.u, q = this.at(u), w = (1 - u) ** 3, a = q.a + this.t * .012 * w, x = q.px + sin(a) * q.r, z = q.pz + cos(a) * q.r, f = q.r * .16 * (1 - u); C.position.set(x, q.y - this.t * 14 * w, z); C.up.set(0, 1, 0); C.lookAt(q.px - sin(a) * f, mix(0, S.p.y + 1.35, u ** 3), q.pz - cos(a) * f); const k = st01(.86, 1, u); if (k > 0) { C.position.lerp(this.E, k); C.quaternion.slerp(this.Q, k); } C.near = max(.35, min(30, q.y * .02)); C.fov = mix(this.fov0(), this.fov, st01(.3, 1, u)); C.updateProjectionMatrix(); if (u > .6 && S.sky3) S.sky3 = null;
  }
  fov0() { return innerWidth < innerHeight ? 58 : FOV; }
  frame(dt) {
    this.t += min(dt, .05) * (this.jump ? 3.4 : 1); const S = this.S, t = this.t, u = this.u = ease(max(0, min(1, (t - this.hold) / (this.T - this.hold)))); S.blurK = u > .02 && u < .985 ? .85 : 0; S.keep = u > .8 ? this.end.r + 1 : .5; this.el.classList.toggle('low', u > .42);
    if (this.L) { const C = S.cam, v = this.v ||= new THREE.Vector3(), W = innerWidth, H = innerHeight, used = []; C.updateMatrixWorld(); for (const q of this.L) { v.set(q.x, q.y, q.z); const d = C.position.distanceTo(v); v.project(C); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, w = (q.e.offsetWidth || 90) / 2 + 7; let on = v.z < 1 && x > w && x < W - w && y > 70 && y < H - 96 && t > .4 && d < 9500 && u < .56; if (on && used.some(p => abs(p[0] - x) < p[2] + w && abs(p[1] - y) < 31)) on = false; if (on) used.push([x, y, w]); q.w += ((on ? 1 : 0) - q.w) * min(1, dt * 6); q.e.style.opacity = q.w.toFixed(2); if (q.w > .01) q.e.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; } }
    if (t >= this.T) this.stop();
  }
  stop() { if (this.dead) return; this.dead = 1; const S = this.S; S.camera = this.cam0; S.sky3 = null; S.aloft = false; S.blurK = 0; S.keep = undefined; S.cam.near = .35; S.cam.fov = this.fov; S.cam.updateProjectionMatrix(); S.c.x = S.c.z = undefined; this.el.classList.add('off'); setTimeout(() => this.el.remove(), 500); this.o.done(); }
}
// the city by night from the sky: every light is a real house of the map, every line a real street
export class Plan {
  constructor(cv, id) { this.c = cv; this.id = id; this.p = 0; this.q = 0; this.i = 0; this.fit(); this.on = true; const f = t => { if (!this.on) return; this.draw(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  fit() { const k = min(2, devicePixelRatio || 1); this.W = this.c.width = innerWidth * k; this.H = this.c.height = innerHeight * k; this.k = k; const g = this.g = this.c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, this.H); s.addColorStop(0, '#060d12'); s.addColorStop(.42, '#0a1712'); s.addColorStop(1, '#050c08'); g.fillStyle = s; g.fillRect(0, 0, this.W, this.H); const C = this.cam = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 58 : FOV, this.W / this.H, 1, 60000), o = pose(this.id); C.position.set(...o.p); C.lookAt(...o.l); C.updateMatrixWorld(); this.M = new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse).elements; }
  // screen point of a place on the ground
  to(x, z, y = 0) { const m = this.M, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 30) return null; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * this.W, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * this.H, w]; }
  async set(d) {
    const L = []; for (const w of d.w || []) { if (w[0] > 5) continue; const P = undm(w[4]); for (let i = 1; i < P.length; i++) L.push([hypot(P[i][0], P[i][1]), 0, P[i - 1], P[i], w[0]]); } for (const b of d.b || []) { const p = undm(b[7])[0]; if (p) L.push([hypot(p[0], p[1]), 1, p, min(1, b[1] / 400)]); }
    this.L = L.sort((a, b) => a[0] - b[0]); const f = 'data/wide/c_' + this.id + '.json'; if (!has(f)) return; try { const w = await (await fetch(A(f))).json(), M = []; for (const q of w.rd) { let x = 0, z = 0, a = null; for (let i = 2; i < q.length; i += 2) { x += q[i]; z += q[i + 1]; const n = [x, z]; if (a) M.push([hypot(x, z), 0, a, n, q[0]]); a = n; } } const r = atob(w.b), B = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) B[i] = r.charCodeAt(i); const D = new DataView(B.buffer); for (let i = 0; i < w.n; i++) { const x = D.getInt16(i * 8, true) / 4, z = D.getInt16(i * 8 + 2, true) / 4; if (max(abs(x), abs(z)) > d.r) M.push([hypot(x, z), 1, [x, z], min(1, (B[i * 8 + 7] / 14) ** 2 / 40)]); } const cut = this.L[this.i]?.[0] ?? 1e9; this.L = [...this.L.slice(0, this.i), ...[...this.L.slice(this.i), ...M.map(q => q[0] < cut ? [cut, ...q.slice(1)] : q)].sort((a, b) => a[0] - b[0])]; } catch (e) {}
  }
  draw() {
    this.q += (this.p - this.q) * .06; if (!this.L) return; const g = this.g, k = this.k, R = 150 + (this.q ** 1.5) * 6200, end = performance.now() + 9; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; while (this.i < this.L.length && this.L[this.i][0] < R) { const q = this.L[this.i++]; if (q[1] === 0) { const a = this.to(...q[2]), b = this.to(...q[3]); if (!a || !b || a[1] > this.H * 1.3 && b[1] > this.H * 1.3) continue; const c = q[4], w = (c < 2 ? 15 : c < 4 ? 9 : 6) * this.H / a[2]; g.strokeStyle = c < 2 ? 'rgba(255,196,104,.5)' : c < 4 ? 'rgba(240,178,96,.3)' : 'rgba(205,170,120,.16)'; g.lineWidth = max(.7 * k, w); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } else { const a = this.to(q[2][0], q[2][1], 6); if (!a) continue; const s = max(1.1 * k, 11 * this.H / a[2] * (.7 + q[3])), h = (q[2][0] * 7.3 + q[2][1] * 3.1) % 1; g.fillStyle = abs(h) < .3 ? 'rgba(255,226,170,.8)' : abs(h) < .7 ? 'rgba(255,190,110,.6)' : 'rgba(190,215,240,.4)'; g.fillRect(a[0], a[1] - s, s, s); } if (performance.now() > end) break; } g.globalCompositeOperation = 'source-over';
  }
  stop() { this.on = false; }
}
