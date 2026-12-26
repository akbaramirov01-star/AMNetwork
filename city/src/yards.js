// The quarters of private houses (mahalla): along their streets stand walls of clay and brick with gates, behind them lie the yards.
// The walls are made from the map itself: where a low house stands behind the pavement and nothing else is in the way. They become
// thin houses of the kind 10 in the list of the window, so that walkers, cars and the map know them like any other wall.
import { undm, SIDE } from './osm.js';
const { min, max, abs, round, floor, ceil, hypot, atan2 } = Math, OUT = [0, 0, 1.2, 1.2, .35, .9], h01 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export class Raster {
  constructor(r) { this.r = r; this.n = ceil(r * 2) + 1; this.a = new Uint8Array(this.n * this.n); }
  get(x, z) { const i = floor(x + this.r), j = floor(z + this.r); return i < 0 || j < 0 || i >= this.n || j >= this.n ? 9 : this.a[j * this.n + i]; }
  // a filled outline, row by row
  fill(o, v) { let z0 = 1e9, z1 = -1e9; for (const p of o) { z0 = min(z0, p[1]); z1 = max(z1, p[1]); } const r = this.r, n = this.n; for (let j = max(0, floor(z0 + r)); j <= min(n - 1, floor(z1 + r)); j++) { const z = j + .5 - r, X = []; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; if (p[1] > z !== q[1] > z) X.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = max(0, round(X[k] + r)); i < min(n, round(X[k + 1] + r)); i++) this.a[j * n + i] = v; } }
  line(p, q, w, v) { const l = hypot(q[0] - p[0], q[1] - p[1]); if (l < .01) return; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, e = min(w, 1.2), a = [p[0] - ux * e, p[1] - uz * e], b = [q[0] + ux * e, q[1] + uz * e]; this.fill([[a[0] - uz * w, a[1] + ux * w], [b[0] - uz * w, b[1] + ux * w], [b[0] + uz * w, b[1] - ux * w], [a[0] + uz * w, a[1] - ux * w]], v); }
}
// d: the data of the window, ways: its streets with points in metres; c: the middle of the window in the town (walls stay the same in every window)
export function yards(d, ways, c = [0, 0]) {
  const H = new Raster(d.r), R = new Raster(d.r), low = b => b[0] === 0 || b[0] === 1 && b[1] < 95; let n = 0; for (const b of d.b) { if (b[0] === 9 || b[2] > 25) continue; const v = low(b) ? 1 : 2; if (v === 1) n++; H.fill(undm(b[7]), v); } if (n < 25) return [];
  for (const a of d.a) if (a[0] !== 5) R.fill(undm(a[1]), 3); for (const w of ways) { const k = w.c <= 4 ? w.w / 2 + (SIDE[w.c] || 0) + OUT[w.c] - .3 : w.c === 5 ? w.w / 2 + .55 : w.w / 2 + .3; for (let i = 1; i < w.p.length; i++) R.line(w.p[i - 1], w.p[i], k, 1); }
  const O = [], behind = (x, z, nx, nz) => { for (const s of [2, 3.5, 5, 7, 9, 12, 15, 18]) { const v = H.get(x + nx * s, z + nz * s); if (v) return v === 1; if (R.get(x + nx * s, z + nz * s) && s > 2) return false; } return false; };
  // one wall from a to b (metres), the street lies on the side of the normal -n; gate: 0 or the place of its middle along the wall
  const wall = (a, b, nx, nz, style, gate, look) => { const l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.2) return; const t = .24, ring = [a, b, [b[0] + nx * t, b[1] + nz * t], [a[0] + nx * t, a[1] + nz * t]], ar = ring.reduce((s, p, i) => { const q = ring[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), o = ar < 0 ? [ring[1], ring[0], ring[3], ring[2]] : ring; let X = 0, Z = 0; const r = []; for (const p of o) { const x = round(p[0] * 10), z = round(p[1] * 10); r.push(x - X, z - Z); X = x; Z = z; } O.push([10, 20 + round(h01(round(a[0] * 7 + c[0] * 7) * 31 + round(a[1] * 7 + c[1] * 7)) * 5), 0, style, gate ? round((ar < 0 ? l - gate : gate) * 10) : 0, look, -1, r]); };
  for (const w of ways) {
    if (w.c < 2 || w.c > 5 || w.p.length < 2) continue; const off = w.c === 5 ? w.w / 2 + OUT[5] : w.w / 2 + (SIDE[w.c] || 0) + OUT[w.c];
    for (const s of [1, -1]) for (let i = 1; i < w.p.length; i++) {
      const p = w.p[i - 1], q = w.p[i], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 4) continue; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = -uz * s, nz = ux * s, at = k => [p[0] + ux * k + nx * off, p[1] + uz * k + nz * off], N = floor(l), ok = new Uint8Array(N + 1);
      for (let k = 0; k <= N; k++) { const [x, z] = at(k); if (abs(x) > d.r - 1 || abs(z) > d.r - 1) continue; ok[k] = H.get(x, z) || H.get(x + nx, z + nz) ? 2 : R.get(x, z) || R.get(x + nx * .8, z + nz * .8) ? 0 : behind(x, z, nx, nz) ? 1 : 3; }
      // open yards between two houses are closed too, when they are not wider than 14 m
      for (let k = 0; k <= N; k++) if (ok[k] === 3) { let e = k; while (e <= N && ok[e] === 3) e++; const good = v => v === 1 || v === 2, a = !k || good(ok[k - 1]), b = e > N || good(ok[e]); if (e - k <= 14 && a && b && (k || e <= N) || e - k <= 9 && (k && a || e <= N && b)) ok.fill(1, k, e); k = e; }
      for (let k = 0; k <= N; k++) { if (ok[k] !== 1) continue; let e = k; while (e < N && ok[e + 1] === 1) e++; let a = k, b = e; if (k && ok[k - 1] === 2) a = k - 1; if (e < N && ok[e + 1] === 2) b = e + 1; if (e === N) b = l; k = e; if (b - a < 2) continue;
        // a yard is about 12 to 22 m wide: every one has its own wall and its own gate
        const g = at(a), id = round((g[0] + c[0]) * 3) * 7919 + round((g[1] + c[1]) * 3) * 104729 + s, m = max(1, round((b - a) / (13 + h01(id) * 8))), len = (b - a) / m; for (let j = 0; j < m; j++) { const r1 = h01(id + j * 977), r2 = h01(id + j * 613 + 5), y0 = a + len * j, y1 = y0 + len, A = at(y0), B = at(y1); wall(A, B, nx, nz, r1 < .56 ? 0 : 1, len > 5.4 ? len * (.32 + r2 * .36) : 0, floor(r2 * 97) % 7 < 2 ? 0 : floor(r2 * 97) % 7 < 4 ? 1 : floor(r2 * 97) % 7 < 6 ? 2 : 3);
          // the wall between two neighbours goes back until it meets a house
          if ((j || a > 1) && w.c !== 5) { let t = 0; while (t < 16 && !H.get(A[0] + nx * (t + 1), A[1] + nz * (t + 1)) && !R.get(A[0] + nx * (t + 1), A[1] + nz * (t + 1))) t++; if (t > 3) wall([A[0] + nx * .2, A[1] + nz * .2], [A[0] + nx * t, A[1] + nz * t], ux, uz, r1 < .5 ? 0 : 1, 0, 0); } }
      }
    }
  }
  return O;
}
