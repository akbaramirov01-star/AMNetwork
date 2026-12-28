// Two maps meet in Dushanbe: streets of OpenStreetMap, houses of Overture. Where they disagree a corner of a house stands on the roadway.
// Such corners are cut back to the pavement; a small shed right on the middle of a street is left out. Run after cut-town and home-widths.
// node tools/clear-streets.mjs dushanbe [write]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const id = process.argv[2], write = process.argv[3] === 'write', D = new URL('../data/', import.meta.url), { hypot, abs, round, floor, min, max } = Math;
const un = r => { const p = []; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; p.push([x / 10, z / 10]); } return p; }, area = o => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const pack = (o, ox, oz) => { const r = []; let a = 0, b = 0; for (const [x, z] of o) { const X = round((x - ox) * 10), Z = round((z - oz) * 10); r.push(X - a, Z - b); a = X; b = Z; } return r; };
const ins = (o, x, z) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [d, e] = o[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const T = readdirSync(new URL('t/' + id + '/', D)).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).map(f => { const [i, j] = f.slice(0, -5).split('_').map(Number); return { f: 't/' + id + '/' + f, ox: i * 500, oz: j * 500 }; }); T.push({ f: id + '.json', ox: 0, oz: 0, home: 1 }); for (const t of T) t.d = JSON.parse(readFileSync(new URL(t.f, D)));
const run = (tiles, name) => {
  const S = new Map(), put = (x, z, s) => { const k = floor(x / 24) + '_' + floor(z / 24); (S.get(k) || S.set(k, new Set()).get(k)).add(s); }; for (const t of tiles) for (const w of t.d.w) { const p = un(w[4]).map(q => [q[0] + t.ox, q[1] + t.oz]); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const s = { a, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, h: w[1] / 20 }; for (let k = 0; k <= l; k += 12) for (const e of [-14, 0, 14]) put(a[0] + s.ux * k - s.uz * e, a[1] + s.uz * k + s.ux * e, s); put(b[0], b[1], s); } }
  let cut = 0, gone = 0, left = 0;
  for (const t of tiles) { const out = []; for (const b of t.d.b) { if (b[0] === 10 || b[2] > 25) { out.push(b); continue; } let o = un(b[7]).map(p => [p[0] + t.ox, p[1] + t.oz]); const A = abs(area(o)), near = new Set(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); } for (let i = floor(x0 / 24); i <= floor(x1 / 24); i++) for (let j = floor(z0 / 24); j <= floor(z1 / 24); j++) S.get(i + '_' + j)?.forEach(s => near.add(s));
      let mid = 0, ch = 0; for (const s of near) for (let k = min(1, s.l / 2); k < s.l; k += 2) if (ins(o, s.a[0] + s.ux * k, s.a[1] + s.uz * k)) mid++;
      if (mid) { if (A < 170 && b[1] < 90) { gone++; continue; } left++; out.push(b); continue; }
      const cx = o.reduce((q, p) => q + p[0], 0) / o.length, cz = o.reduce((q, p) => q + p[1], 0) / o.length, was = o;
      for (const s of near) { const f = p => (p[0] - s.a[0]) * -s.uz + (p[1] - s.a[1]) * s.ux, g = p => (p[0] - s.a[0]) * s.ux + (p[1] - s.a[1]) * s.uz, sd = f([cx, cz]) > 0 ? 1 : -1, m = s.h + .45; let hit = false; for (let i = 0; i < o.length && !hit; i++) { const a = o[i], c = o[(i + 1) % o.length], n = max(1, floor(hypot(c[0] - a[0], c[1] - a[1]) / 1.5)); for (let k = 0; k < n; k++) { const p = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n], e = g(p); if (e > 0 && e < s.l && f(p) * sd < s.h - .05 && f(p) * sd > -s.h) { hit = true; break; } } } if (!hit) continue;
        const r = []; for (let i = 0; i < o.length; i++) { const a = o[i], c = o[(i + 1) % o.length], u = f(a) * sd - m, v = f(c) * sd - m; if (u >= 0) r.push(a); if (u >= 0 !== v >= 0) { const q = u / (u - v); r.push([a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q]); } } if (r.length > 2 && abs(area(r)) > A * .5) { o = r; ch = 1; } }
      if (ch) { o = o.filter((p, i) => { const q = o[(i + 1) % o.length]; return hypot(p[0] - q[0], p[1] - q[1]) > .15; }); if (o.length > 2) { cut++; b[7] = pack(o, t.ox, t.oz); } else o = was; } out.push(b); }
    t.d.b = out; }
  console.log(name, 'cut back', cut, 'left out', gone, 'street goes through', left);
};
run(T.filter(t => !t.home), 'town'); run(T.filter(t => t.home), 'home'); if (write) for (const t of T) writeFileSync(new URL(t.f, D), JSON.stringify(t.d));
