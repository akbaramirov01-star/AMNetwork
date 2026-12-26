// Where people walk. Pavements on both sides of every street, corners, foot paths, and crossings: the only places where a road
// may be crossed. Nobody ever walks along the carriageway. A walker waits at the kerb for the light or until the way is free.
import { shift, walkOn } from './pave.js';
import { phase } from './town.js';
import { uni } from './mats.js';
import { guides } from './pilot.js';
const { min, max, abs, hypot, floor, atan2, sin, cos, PI, random } = Math, wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const len = P => { let L = 0; for (let i = 1; i < P.length; i++) L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
const part = (P, a, b) => { const L = len(P); if (b - a < .6 || L < .6) return null; a = max(0, a); b = min(L, b); const p = walkOn(P, a), q = walkOn(P, b), O = [[p[0], p[1]]]; let s = 0; for (let i = 1; i < P.length - 1; i++) { s += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s > a + .2 && s < b - .2) O.push(P[i]); } O.push([q[0], q[1]]); return O; };
export class Walks {
  constructor(S) { this.S = S; }
  async plan(o, tk = () => null) {
    const S = this.S; this.N = S.net; this.L = []; this.at = new Map(); const { pieces, nodes } = o, PI0 = new Map(pieces.map((p, i) => [p, i])), arm = new Map(); for (const n of nodes) for (const a of n.arms) arm.set(PI0.get(a.p) + '_' + a.e, [n, a]);
    // pavements: one line on each side of a piece of street, only where there is room between the kerb and the houses
    const end = (i, e, g) => 's' + i + '_' + e + '_' + g; this.walkways = []; const side = (p, i) => { const w = p.w; if (w.c > 5 || p.I.length < 2) return; const L = len(p.P), a = p.ca || 0, b = L - (p.cb || 0); if (b - a < 1) return; const h = w.w / 2; for (const g of [1, -1]) { let best = null; for (const d of w.c === 5 ? [.7, -.5] : [1.45, 1, .65]) { const Q = part(shift(p.P, (h + d) * g), a, b); if (Q && this.free(Q, w.c === 5 ? null : [w])) { best = [Q, d]; break; } } if (best) this.add(best[0], 0, end(i, 0, g), end(i, 1, g), { w: best[1] > 1.2 ? .75 : .3, i, g }); } }; for (let i = 0; i < pieces.length; i++) { side(pieces[i], i); if (i % 6 === 0) await tk(); }
    // round every corner, and over the road only at a crossing
    for (const n of nodes) { await tk(); for (const q of n.arcs || []) { const A = PI0.get(q.a.p), B = PI0.get(q.b.p); if (A === undefined || B === undefined) continue; const Q = this.join(end(A, q.a.e, q.a.e ? -1 : 1), end(B, q.b.e, q.b.e ? 1 : -1), q.P, n); if (Q && this.free(Q, [q.a.p.w, q.b.p.w])) this.add(Q, 0, end(A, q.a.e, q.a.e ? -1 : 1), end(B, q.b.e, q.b.e ? 1 : -1), { w: .5 }); } if (n.arms.length < 3) continue; for (const a of n.arms) { const i = PI0.get(a.p); if (i === undefined || a.len < 9) continue; const k = end(i, a.e, a.e ? 1 : -1), l = end(i, a.e, a.e ? -1 : 1), p = this.at.get(k), q = this.at.get(l); if (!p?.length || !q?.length) continue; const z = walkOn(a.P, a.cut + (a.c > 0 && a.c < 4 ? 2.2 : 1.1)), o = a.h + .55, P = [this.pt(k), [z[0] + z[3] * o, z[1] - z[2] * o], [z[0] - z[3] * o, z[1] + z[2] * o], this.pt(l)]; if (!this.free(P, null)) continue; const e = this.edgeTo(a, n.n); this.add(P, 1, k, l, { w: .7, k0: len(P.slice(0, 2)), k1: len(P.slice(0, 3)), x: z[0], z: z[1], ux: z[2], uz: z[3], h: a.h, sg: e?.sg || null, c: a.c }); } }
    // foot paths of the map; where they meet a street they end on its pavement
    const J = new Map(); for (const [wi, w] of this.N.ways.entries()) if (w.c === 6 || w.c === 7) w.id.forEach(n => J.set(n, (J.get(n) || 0) + 1)); const street = n => this.N.to[n].some(e => e.w >= 0 && this.N.ways[e.w].c < 6); for (const w of this.N.ways) { if (w.c !== 6 && w.c !== 7) continue; await tk(); let a = 0; for (let i = 1; i < w.id.length; i++) { const n = w.id[i]; if (i < w.id.length - 1 && !(J.get(n) > 1) && !street(n)) continue; let P = w.p.slice(a, i + 1); const n0 = w.id[a], n1 = w.id[i]; a = i; if (P.length < 2) continue; const c0 = this.cut(n0), c1 = this.cut(n1), T = len(P); P = part(P, c0, T - c1); if (!P || !this.free(P, [])) continue; const l = this.add(P, 2, c0 ? null : 'n' + n0, c1 ? null : 'n' + n1, { w: min(1.1, w.w * .3) }); if (c0) (this.T ||= []).push([l, 0]); if (c1) (this.T ||= []).push([l, 1]); } }
    for (const [l, e] of this.T || []) { await tk(); const p = e ? l.P[l.P.length - 1] : l.P[0]; let b = null, bd = 7; for (const s of this.L) { if (s.t !== 0 || s.i === undefined) continue; if (abs(s.P[0][0] - p[0]) > s.len + 9 || abs(s.P[0][1] - p[1]) > s.len + 9) continue; for (let u = 0; u <= s.len; u += 1.2) { const q = walkOn(s.P, u), d = hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = [s, u]; } } } if (b) { (b[0].side ||= []).push([b[1], l, e]); l['j' + e] = b; } }
    // only what hangs together and leads somewhere
    this.good = this.L.filter(l => l.t !== 1 && l.len > 5 && (this.next(l, 1).length || this.next(l, -1).length)); this.o = [0, 0, 0, 0]; return this;
  }
  // the crossing rule of this arm: which light stops its cars
  edgeTo(a, n) { const I = a.e ? a.p.I : [...a.p.I].reverse(), k = I[I.length - 2]; return this.N.to[k]?.find(e => e.b === I[I.length - 1] && e.w === a.p.wi); }
  cut(n) { let h = 0; for (const e of this.N.to[n]) if (e.w >= 0 && this.N.ways[e.w].c < 6) h = max(h, this.N.ways[e.w].w / 2 + (this.N.ways[e.w].c === 5 ? .3 : 1.2)); return h; }
  // free of houses, water and of the asphalt of other streets
  free(P, A) { const S = this.S; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, floor(l / 2)); if (S.clear(a[0], a[1], b[0], b[1], true) < 1) return false; for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n; if (S.indoors(x, z) || S.s.get(x, z) === 3 || A && S.s.over(x, z, A)) return false; } } return true; }
  add(P, t, a, b, o) { const l = { P, t, a, b, len: len(P), ...o }; this.L.push(l); for (const [k, e] of [[a, 0], [b, 1]]) if (k) { this.at.has(k) ? this.at.get(k).push([l, e]) : this.at.set(k, [[l, e]]); } return l; }
  pt(k) { const [l, e] = this.at.get(k)[0]; return e ? l.P[l.P.length - 1] : l.P[0]; }
  join(k, l, P, n) { const p = this.at.get(k), q = this.at.get(l); if (!p?.length || !q?.length) return null; const a = this.pt(k), b = this.pt(l), m = P[P.length >> 1], ox = m[0] - n.x, oz = m[1] - n.z, d = hypot(ox, oz) || 1, M = [m[0] + ox / d * 1.2, m[1] + oz / d * 1.2]; return P.length > 2 ? [a, M, b] : hypot(a[0] - b[0], a[1] - b[1]) < .3 ? [a, [b[0] + .3, b[1]]] : [a, b]; }
  // what can be taken at the end of a line, walking in direction s
  next(l, s) { const e = s > 0 ? 1 : 0, k = s > 0 ? l.b : l.a, O = []; if (k) for (const [n, f] of this.at.get(k) || []) if (n !== l) O.push([n, f ? -1 : 1, f ? n.len : 0]); const j = l['j' + e]; if (j) { O.push([j[0], 1, j[1]], [j[0], -1, j[1]]); } return O; }
  spot(x, z, r0, r1) { for (let k = 0; k < 40; k++) { const l = this.good[floor(random() * this.good.length)]; if (!l) return null; const u = random() * l.len, p = walkOn(l.P, u), d = hypot(p[0] - x, p[1] - z); if (d >= r0 && d <= r1) return [l, u, p]; } return null; }
  // may one step on the road now?
  open(l, q) {
    const S = this.S, need = (l.h * 2 + 1) / max(.9, q.v), t = uni.uTime.value; if (l.sg) { const p = l.sg.p, now = phase(t, p), later = phase(t + need, p); return now === 0 && later === 0; }
    for (const c of [...S.cars, S.own, S.cab]) { if (!c || c.dead || !(c.v > .6)) continue; const dx = l.x - c.x, dz = l.z - c.z, f = dx * sin(c.h) + dz * cos(c.h), g = abs(dx * cos(c.h) - dz * sin(c.h)); if (f > -3 && f < c.v * (need + .6) + 4 && g < l.h + 3) return false; } return true;
  }
  put(q, l, u, s) { q.on = 0; q.l = l; q.u = u; q.s = s; q.o = 0; q.wait = 0; q.zb = null; }
  step(q, dt, slow) {
    const l = q.l, S = this.S; if (l.t === 0 && l.side && !q.turn) for (const [u, n, e] of l.side) if (abs(u - q.u) < q.v * dt * 1.2 + .05 && random() < .3) { this.put(q, n, e ? n.len : 0, e ? -1 : 1); q.turn = 2; return; } if (q.turn) q.turn = max(0, q.turn - dt);
    // at the kerb: look, wait, go; once on the road a walker does not stop
    if (l.t === 1 && !q.on) { const w = q.s > 0 ? l.k0 : l.k1; if ((w - q.u) * q.s > .12) { q.u += q.s * min(q.v * dt, abs(w - q.u)); return; } if (q.wait === 0) q.zb = l; q.wait += dt; if (q.wait > .8 && this.open(l, q)) { q.on = 1; q.zb = l; } else if (q.wait > 34) { this.put(q, q.l0 || l, q.u0 ?? 0, -(q.s0 ?? 1)); return; } else return; }
    q.u += q.s * q.v * dt * (l.t === 1 ? 1.15 : slow); if (l.t === 1 && (q.s > 0 ? q.u > l.k1 : q.u < l.k0)) q.zb = null; if (q.u >= 0 && q.u <= l.len) return; const O = this.next(l, q.s); if (l.t === 1) { q.on = 0; q.zb = null; } if (!O.length) { q.u = max(0, min(l.len, q.u)); q.s = -q.s; return; } const W = O.map(([n]) => n.t === 1 ? .55 : n === q.l0 ? .12 : n.t === 2 ? .9 : 1.4); let r = random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < O.length - 1 && (r -= W[i]) > 0) i++; const [n, s, u] = O[i]; q.l0 = l; q.u0 = max(0, min(l.len, q.u)); q.s0 = q.s; this.put(q, n, u, s);
  }
  // the ground was changed under a walker: his pavement in the new window
  adopt(q) { let b = null, bd = 3.2; const hx = sin(q.h || 0), hz = cos(q.h || 0); for (const l of this.L) { if (l.t === 1) continue; const p = l.P, m = l.len + 4; if (abs(p[0][0] - q.x) > m || abs(p[0][1] - q.z) > m) continue; let s = 0; for (let i = 1; i < p.length; i++) { const x = p[i - 1][0], z = p[i - 1][1], ux = p[i][0] - x, uz = p[i][1] - z, L = hypot(ux, uz) || 1e-6, t = max(0, min(1, ((q.x - x) * ux + (q.z - z) * uz) / (L * L))), d = hypot(q.x - x - ux * t, q.z - z - uz * t); if (d < bd) { bd = d; b = [l, s + t * L, ux * hx + uz * hz >= 0 ? 1 : -1]; } s += L; } } if (!b) { q.dead = 1; q.f.g.position.y = -50; return; } this.put(q, ...b); q.l0 = null; }
  // where the walker should be now: on his line, a little to the right, so that two can pass
  goal(q) { const l = q.l, p = walkOn(l.P, max(0, min(l.len - .01, q.u)), this.o), ux = p[2] * q.s, uz = p[3] * q.s, o = max(-l.w, min(l.w, (l.t === 1 ? .5 : .32) + q.o)); return [p[0] - uz * o, p[1] + ux * o, ux, uz]; }
}
Object.assign(Walks.prototype, guides);
