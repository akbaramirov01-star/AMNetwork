// The trees a hero can plant: what grows in which city, how high it is on the first day and how it grows with the months of a life. Pure rules, no pictures:
// the sapling itself is sapling.js, the work with the spade plant.js. Tested by tests/city-deeds.test.cjs.
const { min, max, hypot, abs, sin, cos, PI, round } = Math;
// full: metres of a grown one (the same as the trees of the street); years: until it is nearly grown; young: height on the day of planting; r: trunk of a grown one; gap: metres to the next tree
export const TREES = {
  chinar: { full: 15, years: 35, young: 1.55, r: .5, gap: 3.2 }, linden: { full: 11, years: 30, young: 1.5, r: .3, gap: 2.8 }, poplar: { full: 19, years: 18, young: 1.65, r: .34, gap: 2.4 }, spruce: { full: 12, years: 32, young: 1.05, r: .5, gap: 2.8 },
  pine: { full: 15, years: 34, young: 1.1, r: .3, gap: 2.8 }, thuja: { full: 8.5, years: 20, young: 1.1, r: .6, gap: 2 }, cypress: { full: 13, years: 25, young: 1.3, r: .5, gap: 2 }, maple: { full: 7.5, years: 22, young: 1.45, r: .2, gap: 2.6 },
  rose: { full: 1.25, years: 3, young: .55, r: .3, gap: 1.3 }, palm: { full: 13, years: 28, young: 1.15, r: .3, gap: 2.8 }, rain: { full: 14, years: 26, young: 1.5, r: .55, gap: 3.4 },
};
// ——— what grows where. hot: dry heat; wet: the tropics; cold: long frost; mild: everything between
const LAND = { hot: ['palm', 'cypress', 'rose'], sub: ['palm', 'cypress', 'chinar', 'thuja', 'rose'], wet: ['rain', 'palm', 'rose'], cold: ['linden', 'poplar', 'spruce', 'pine', 'thuja', 'maple', 'rose'], warm: ['chinar', 'linden', 'poplar', 'spruce', 'pine', 'thuja', 'cypress', 'maple', 'rose'], mild: ['chinar', 'linden', 'poplar', 'spruce', 'pine', 'thuja', 'maple', 'rose'] };
const WHERE = { dubai: 'hot', doha: 'hot', cairo: 'sub', marrakesh: 'sub', lahore: 'sub', jakarta: 'wet', kualalumpur: 'wet', kazan: 'cold', moscow: 'cold', almaty: 'cold', dushanbe: 'warm', khujand: 'warm', samarkand: 'warm', tashkent: 'warm', istanbul: 'warm', sarajevo: 'mild', london: 'mild', paris: 'mild', berlin: 'mild', newyork: 'mild', xian: 'warm', shanghai: 'warm', tokyo: 'warm' };
export const landOf = (city, lat) => WHERE[city] || (abs(lat) < 14 ? 'wet' : abs(lat) < 27 ? 'hot' : abs(lat) < 34 ? 'sub' : abs(lat) < 44 ? 'warm' : abs(lat) < 53 ? 'mild' : 'cold');
export const treesOf = (city, lat = 40) => LAND[landOf(city, lat)];
// ——— growth. m: months since the day of planting; quick at first, slower later, never higher than the full height
export function grown(k, m) { const T = TREES[k]; if (!T) return 0; const u = max(0, min(1, m / (T.years * 12))); return T.young + (T.full - T.young) * (1 - (1 - u) ** 1.55); }
// a young tree is a real shape with leaves; from this height on it is one of the trees of the street
export const YOUNG = 2.7;
export const trunk = (k, h) => { const T = TREES[k]; return max(.05, T.r * min(1, h / T.full)); };
// ——— things of the player in the city: [what, x, z, kind of tree, month of planting]; foreign data are cleaned
export function cleanStuff(L) { return (Array.isArray(L) ? L : []).filter(p => Array.isArray(p) && /^[tbfpl]$/.test(p[0]) && isFinite(p[1]) && isFinite(p[2])).slice(0, 160).map(p => { const q = [p[0], +p[1], +p[2]]; if (p[0] === 't' && Object.hasOwn(TREES, p[3])) q.push(p[3], isFinite(p[4]) ? max(0, min(1200, round(+p[4]))) : 0); return q; }); }
// the planted ones of a list with their height in month m
export const standing = (L, m) => L.filter(p => p[0] === 't' && TREES[p[3]]).map(p => [p[3], p[1], p[2], grown(p[3], m - p[4]), p[4]]);
// ——— where one may dig. g: the ground as functions: code(x, z) of the map, soft(x, z) earth and no paving, wall(x, z, r), thing(x, z, r), house(x, z), built(x, z), trees(): [x, z, gap]
export const DUG = .62;
export function spot(g, x, z, kind) {
  const T = TREES[kind]; if (!T) return 'kind'; const c = g.code(x, z); if (c === 3) return 'water'; for (let i = 0; i < 9; i++) { const a = i * PI / 4, r = i ? DUG : 0, X = x + sin(a) * r, Z = z + cos(a) * r, q = g.code(X, Z); if (q !== 0 && q !== 4 || !g.soft(X, Z) || g.built(X, Z)) return 'road'; }
  if (g.house(x, z) || g.wall(x, z, 1.25)) return 'wall'; for (const t of g.trees()) if (hypot(t[0] - x, t[1] - z) < max(1.15, (T.gap + (t[2] ?? T.gap)) / 2)) return 'tree'; if (g.thing(x, z, .75)) return 'thing'; return '';
}
// the nearest free place round a point, looked for in rings
export function nearest(g, x, z, kind, far = 180) { for (let r = 2; r < far; r += r < 24 ? 2 : 5) { const n = max(8, round(r * 1.6)); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + r, X = x + sin(a) * r, Z = z + cos(a) * r; if (!spot(g, X, Z, kind)) return [X, Z, r]; } } return null; }
