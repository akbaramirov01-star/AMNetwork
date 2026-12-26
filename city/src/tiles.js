// A whole town in squares of 500 m (city/data/t, made by tools/cut-town.mjs). Nine of them round the hero make one window of the
// same shape as a ready city; streets that were cut at the edge of a square are sewn together again.
import { A, has } from './asset.js';
const { abs } = Math, S = 500;
export class Tiles {
  constructor(id) { this.id = id; this.m = new Map(); }
  static has(id) { return has('data/t/' + id + '/i.json'); }
  async load() { this.list = new Set(await (await fetch(A('data/t/' + this.id + '/i.json'))).json()); return this; }
  async one(i, j) { const k = i + '_' + j; if (!this.list.has(k)) return null; let p = this.m.get(k); if (!p) { p = fetch(A('data/t/' + this.id + '/' + k + '.json')).then(r => { if (!r.ok) throw new Error('square'); return r.json(); }); this.m.set(k, p); p.catch(() => this.m.delete(k)); if (this.m.size > 40) this.m.delete(this.m.keys().next().value); } return p; }
  // squares that will be needed soon
  ahead(i, j) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) this.one(i + a, j + b).catch(() => 0); }
  async window(ci, cj, lat, lon) {
    const Q = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) Q.push([i, j, this.one(ci + i, cj + j)]); const D = { v: 1, lat, lon, r: S * 1.5, b: [], w: [], a: [], t: [], p: [], n: [], id: this.id }, real = { s: [], c: [], b: [], p: [] }, nk = new Map(), T = [], W = [], sh = (r, x, z) => { const o = r.slice(); o[0] += x * 10; o[1] += z * 10; return o; }, name = o => { const k = JSON.stringify(o); if (!nk.has(k)) { nk.set(k, D.n.length); D.n.push(o); } return nk.get(k); };
    for (const [i, j, q] of Q) { const d = await q; if (!d) continue; const x = i * S, z = j * S, N = d.n.map(name); for (const b of d.b) D.b.push([...b.slice(0, 7), ...b.slice(7).map(r => sh(r, x, z))]); for (const a of d.a) D.a.push([a[0], ...a.slice(1).map(r => sh(r, x, z))]); if (d.t.length) T.push(sh(d.t, x, z)); for (const p of d.p) D.p.push([p[0], p[1] + x, p[2] + z, p[3] >= 0 ? N[p[3]] : -1, p[4]]); for (const w of d.w) { let a = x * 10, b = z * 10; const P = []; for (let k = 0; k < w[4].length; k += 2) { a += w[4][k]; b += w[4][k + 1]; P.push([a, b]); } W.push([w[0], w[1], w[2] >= 0 ? N[w[2]] : -1, w[3], P]); } if (d.q) for (const k of ['s', 'c', 'b', 'p']) for (const e of d.q[k]) real[k].push([e[0] + x, e[1] + z, ...e.slice(2)]); }
    { let X = 0, Z = 0; for (const t of T) { let a = 0, b = 0; for (let k = 0; k < t.length; k += 2) { a += t[k]; b += t[k + 1]; D.t.push(a - X, b - Z); X = a; Z = b; } } }
    for (const w of this.sew(W)) { let X = 0, Z = 0; D.w.push([w[0], w[1], w[2], w[3], w[4].flatMap(p => { const o = [p[0] - X, p[1] - Z]; X = p[0]; Z = p[1]; return o; })]); } return [D, real];
  }
  // a street that crosses the line between two squares was cut there: both halves end in the same point
  sew(W) {
    const on = v => abs(abs(v) - S * 5) < .6, end = p => on(p[0]) || on(p[1]), K = new Map(), key = p => p[0] + '_' + p[1]; W.forEach((w, i) => { const P = w[4]; for (const e of [0, 1]) { const p = P[e ? P.length - 1 : 0]; if (end(p)) { const k = key(p); K.has(k) ? K.get(k).push([i, e]) : K.set(k, [[i, e]]); } } }); const to = W.map((_, i) => i), find = i => { while (to[i] !== i) i = to[i]; return i; };
    for (const L of K.values()) { if (L.length !== 2) continue; const [a, b] = L.map(([i]) => find(i)); if (a === b) continue; const A = W[a], B = W[b]; if (A[0] !== B[0] || A[1] !== B[1] || A[2] !== B[2] || A[3] !== B[3]) continue; let p = A[4], q = B[4]; if (key(p[p.length - 1]) === key(q[0])) p = p.concat(q.slice(1)); else if (key(q[q.length - 1]) === key(p[0])) p = q.concat(p.slice(1)); else if (!A[3] && key(p[p.length - 1]) === key(q[q.length - 1])) p = p.concat(q.slice(0, -1).reverse()); else if (!A[3] && key(p[0]) === key(q[0])) p = [...p].reverse().concat(q.slice(1)); else continue; A[4] = p; to[b] = a; }
    return W.filter((_, i) => to[i] === i);
  }
}
// long ways through the whole town: a net of the main roads only (r.json), in metres of the town
const COST = [.8, .85, .92, 1.05, 1.25, 1.45];
export class Net0 {
  constructor(j) { this.x = []; this.z = []; this.to = []; this.n = j.n; const at = new Map(), node = (x, z) => { const k = x + '_' + z; let i = at.get(k); if (i === undefined) { i = this.x.length; at.set(k, i); this.x.push(x); this.z.push(z); this.to.push([]); } return i; }; for (const [c, o, n, ...q] of j.r) { let x = 0, z = 0, a = -1; for (let i = 0; i < q.length; i += 2) { x += q[i]; z += q[i + 1]; const b = node(x, z); if (a >= 0 && a !== b) { const l = Math.hypot(this.x[a] - x, this.z[a] - z); if (o !== 2) this.to[a].push([b, l, c, n]); if (o !== 1) this.to[b].push([a, l, c, n]); } a = b; } }
    // only what can be reached and left again: some streets are one-way
    const n = this.x.length, back = this.x.map(() => []); this.to.forEach((L, i) => L.forEach(e => back[e[0]].push(i))); const flood = (s, next) => { const m = new Uint8Array(n), Q = [s]; m[s] = 1; while (Q.length) for (const b of next(Q.pop())) if (!m[b]) { m[b] = 1; Q.push(b); } return m; }; let best = null, bn = 0; for (let k = 0; k < 9 && bn < n * .6; k++) { const s = Math.floor(n * (k * .618 % 1)), f = flood(s, i => this.to[i].map(e => e[0])), g = flood(s, i => back[i]); let c = 0; for (let i = 0; i < n; i++) if (f[i] && g[i]) c++; else f[i] = 0; if (c > bn) { bn = c; best = f; } } this.ok = i => best && best[i] === 1; }
  near(x, z) { let b = -1, bd = 1e12; for (let i = 0; i < this.x.length; i++) { if (!this.ok(i)) continue; const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
  way(x0, z0, x1, z1) {
    const a = this.near(x0, z0), b = this.near(x1, z1), n = this.x.length; if (a < 0 || b < 0) return null; const G = new Float64Array(n).fill(1e12), F = new Int32Array(n).fill(-1), H = [[0, a]], h = i => Math.hypot(this.x[i] - this.x[b], this.z[i] - this.z[b]) * .78; G[a] = 0; const pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[k][0] >= H[i][0]) break; [H[k], H[i]] = [H[i], H[k]]; i = k; } } return t; }, push = e => { H.push(e); let i = H.length - 1; while (i) { const k = (i - 1) >> 1; if (H[k][0] <= H[i][0]) break; [H[k], H[i]] = [H[i], H[k]]; i = k; } }, done = new Uint8Array(n);
    while (H.length) { const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === b) break; for (const [j, l, c] of this.to[i]) { const g = G[i] + l * COST[c]; if (g < G[j]) { G[j] = g; F[j] = i; push([g + h(j), j]); } } } if (F[b] < 0 && a !== b) return null; const P = []; for (let i = b; i >= 0; i = F[i]) P.push([this.x[i], this.z[i]]); P.reverse(); P.push([x1, z1]); return P;
  }
}
