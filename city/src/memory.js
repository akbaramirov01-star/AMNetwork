// The world remembers: trees grow, people of the quarter grow older, moments go into the album, and the next generation takes over what is left.
// Pure rules without pictures (tests/city-memory.test.cjs). Time that outlives a person is counted in months of the family: now(s) = s.w0 + s.m.
import { create, age, kidAge, DREAMS, BIZ } from './life.js';
const { round, floor, min, max } = Math, cl = (v, a, b) => max(a, min(b, isFinite(v) ? v : a));
export const TREES = 60, SHOTS = 60, FACTS = 80, PART = 6000, KINDS = ['chinar', 'spruce', 'linden', 'apple', 'mulberry'];
export const MOMENTS = ['born', 'school', 'snow', 'bike', 'goal', 'tree', 'book', 'wage', 'grad', 'wed', 'child', 'home', 'zakat', 'waqf', 'trip', 'dream', 'own'];
export const now = s => (s.w0 || 0) + s.m;
export const fresh = s => { s.w0 ??= 0; s.gen ??= 0; s.shot ??= 0; s.keep ??= 0; s.shop ??= null; s.line ??= []; return s.mem ||= { t: [], f: [], a: [], p: {} }; };
// ——— trees: a thin rod at first, a young tree after three years, fully grown after about twenty-five
export function plant(s, k, x, z) { const M = fresh(s); if (!KINDS.includes(k) || !isFinite(x) || !isFinite(z)) return 'bad'; if (M.t.length >= TREES) return 'full'; if (M.t.some(t => Math.hypot(t[1] - x, t[2] - z) < 2.5)) return 'close'; M.t.push([k, round(x * 10) / 10, round(z * 10) / 10, now(s), s.gen || 0]); moment(s, 'tree'); return ''; }
export function size(s, t) { const y = max(0, now(s) - t[3]) / 12; return round((.14 + .86 * (1 - Math.exp(-((y / 11) ** 1.35)))) * 1000) / 1000; }
// ——— facts: what others know about the hero. who: a person of the quarter or '', k: what happened
export function note(s, k, who = '') { const M = fresh(s); if (!/^[a-z_0-9]{1,16}$/.test(k) || !/^[a-z_0-9]{0,16}$/.test(who)) return; const o = M.f.find(f => f[1] === k && f[2] === who); if (o) { o[0] = now(s); o[3] = min(999, o[3] + 1); } else M.f.push([now(s), k, who, 1]); if (M.f.length > FACTS) { M.f.sort((a, b) => b[0] - a[0]); M.f.length = FACTS; } if (who) { const p = M.p[who] ||= [0, now(s)]; p[0] = min(100, p[0] + 2); p[1] = now(s); } }
// what a person can say about the past, the freshest first; [months ago, what, how often]
export const recall = (s, who) => fresh(s).f.filter(f => f[2] === who || !f[2]).map(f => [now(s) - f[0], f[1], f[3]]).sort((a, b) => a[0] - b[0]);
export const known = (s, who) => fresh(s).p[who]?.[0] || 0;
// people of the quarter: born in the month b of the family; they work until 63 and leave the street at 85
export const years = (s, b) => floor((now(s) - b) / 12), here = (s, b) => { const y = years(s, b); return y >= 3 && y < 85; };
// ——— the album: every moment once in a life; the picture itself lies in the memory of the device under its number
export function moment(s, k) { const M = fresh(s); if (!MOMENTS.includes(k) || M.a.some(a => a[1] === k && a[2] === (s.gen || 0))) return 0; const id = (s.shot = (s.shot || 0) + 1); M.a.push([now(s), k, s.gen || 0, id, age(s)]); if (M.a.length > SHOTS) M.a.shift(); return id; }
// ——— the next generation. i: which child; a grown child has a child of its own, so that every life may start with a childhood
export function heirs(s) { return s.kids.map((b, i) => { const y = kidAge(s, b); return { i, y, own: y < 27, start: y < 27 ? max(7, y) : cl(y - 27, 7, 12) }; }); }
// Who inherits what is a matter of the rules of inheritance, not of a game: here the family has settled it and the hero gets one part, with a limit
export function part(s) { const debt = (s.qard?.left || 0) + s.inst.reduce((a, x) => a + x.left, 0) + (s.zak || 0), all = max(0, s.money + s.bank + s.share - debt); return round(min(PART, all / (max(1, s.kids.length) + 1)) / 10) * 10; }
export function next(s, i = 0, sex, seed = (s.seed * 7 + 11 + i * 101) % 1e9) {
  const h = heirs(s)[i], n = create({ sex: sex === 'f' || sex === 'm' ? sex : seed % 2 ? 'm' : 'f', at: h ? h.start : 7, city: s.city, dream: DREAMS[seed % DREAMS.length], seed }), M = fresh(s);
  n.gen = (s.gen || 0) + 1; n.w0 = now(s) - n.m; n.shot = s.shot || 0; n.line = [...(s.line || []), [s.sex, now(s) - s.m, now(s), s.job || s.dip[0] || '', floor(s.deeds), s.jar ? 1 : 0]].slice(-8);
  n.mem = { t: M.t.map(t => [...t]), f: M.f.filter(f => /^(tree|help|waqf|well|teach|zakat)/.test(f[1])).map(f => [...f]).slice(0, 30), a: M.a.map(a => [...a]), p: {}, ...(M.r0 === undefined ? {} : { r0: M.r0 }) };
  // people who knew the parent greet the child a little warmer
  for (const k in M.p) if (M.p[k][0] >= 10) n.mem.p[k] = [min(20, floor(M.p[k][0] / 4)), M.p[k][1]];
  if (!h) return n; n.keep = part(s); if (age(n) >= 18) { n.money += n.keep; n.keep = 0; } n.home = max(n.home, s.home >= 2 && s.kids.length === 1 ? 2 : n.home); n.trust = cl(n.trust + (s.trust - 50) * .15, 5, 70);
  if (s.biz && BIZ[s.biz.k]) n.shop = { k: s.biz.k, cap: round(min(s.biz.cap, BIZ[s.biz.k] * 3) / (max(1, s.kids.length))) }; return n;
}
// at eighteen the part kept by the family and the business are handed over
export function grown(s) { if (age(s) < 18) return []; const N = []; if (s.keep > 0) { s.money += s.keep; N.push(['keep', s.keep]); s.keep = 0; } if (s.shop && !s.biz) { s.biz = { k: s.shop.k, cap: s.shop.cap, lvl: 1, last: 0 }; N.push(['shop', s.shop.k]); s.shop = null; } return N; }
// a save is foreign data: only known names and numbers in their limits come through
export function load(a, s) {
  const n = (v, lo, hi) => cl(+v, lo, hi), arr = (x, m) => (Array.isArray(x) ? x : []).slice(0, m).filter(Array.isArray), T = 12000, M = a?.mem || {}, w = v => typeof v === 'string' && /^[a-z_0-9]{0,16}$/.test(v) ? v : ''; s.w0 = n(a?.w0 || 0, 0, T); s.gen = floor(n(a?.gen || 0, 0, 20)); s.shot = floor(n(a?.shot || 0, 0, 1e5)); s.keep = n(a?.keep || 0, 0, PART); s.shop = a?.shop && BIZ[a.shop.k] ? { k: a.shop.k, cap: n(a.shop.cap, 0, BIZ[a.shop.k] * 3) } : null;
  s.line = arr(a?.line, 8).map(l => [l[0] === 'f' ? 'f' : 'm', n(l[1], 0, T), n(l[2], 0, T), w(l[3]), n(l[4], 0, 1e5), l[5] ? 1 : 0]); const P = {}; if (M.p && typeof M.p === 'object') for (const k of Object.keys(M.p).slice(0, 60)) if (w(k) && Array.isArray(M.p[k])) P[k] = [n(M.p[k][0], 0, 100), n(M.p[k][1], 0, T)];
  s.mem = { t: arr(M.t, TREES).filter(t => KINDS.includes(t[0])).map(t => [t[0], n(t[1], -3e4, 3e4), n(t[2], -3e4, 3e4), n(t[3], 0, T), floor(n(t[4], 0, 20))]), f: arr(M.f, FACTS).filter(f => w(f[1])).map(f => [n(f[0], 0, T), w(f[1]), w(f[2]), floor(n(f[3], 1, 999))]), a: arr(M.a, SHOTS).filter(x => MOMENTS.includes(x[1])).map(x => [n(x[0], 0, T), x[1], floor(n(x[2], 0, 20)), floor(n(x[3], 0, 1e5)), floor(n(x[4], 0, 90))]), p: P }; if (isFinite(+M.r0) && M.r0 !== null && M.r0 !== undefined) s.mem.r0 = n(M.r0, 0, T); return s;
}
