// The valley: pure maths, no graphics, shared by the picture (world.js) and the rules (sim.js).
export const N = 26, T = 16, HALF = N * T / 2, RIVER = 14;
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
export const step = (a, b, x) => sm(Math.min(1, Math.max(0, (x - a) / (b - a))));
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1; for (let k = 0; k < o; k++) { s += a * noise(x * f + k * 17.3, y * f - k * 9.1); a *= .5; f *= 2.03; } return s; }
const ridge = (x, y) => { let s = 0, a = .55, f = 1, w = 1; for (let k = 0; k < 6; k++) { let n = 1 - Math.abs(noise(x * f + k * 31.7, y * f + k * 11.9) * 2 - 1); n *= n * w; w = Math.min(1, Math.max(0, n * 1.8)); s += n * a; a *= .5; f *= 2.1; } return s; };
export const riverX = z => 58 + 44 * Math.sin(z * .0085 + .6) + 15 * Math.sin(z * .021);
export const riverD = (x, z) => { const s = (riverX(z + 2) - riverX(z - 2)) / 4; return Math.abs(x - riverX(z)) / Math.sqrt(1 + s * s); };
export function height(x, z) {
  const r = Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4), .25), d = riverD(x, z), far = step(238, 620, r), open = .12 + .88 * step(30, 420, d);
  let h = 0;
  if (far > 0) h += far * open * (fbm(x * .0052, z * .0052) * 66 - 14);
  const m = step(620, 1700, r); if (m > 0) h += m * open * ridge(x * .00125 + 3.1, z * .00125 + 7.7) * 900;
  h = Math.max(h, 0) + (r > 238 ? (fbm(x * .05, z * .05, 3) - .5) * 1.6 * far : 0);
  return h - 5.2 * (1 - step(RIVER - 5, RIVER + 6, d));
}
export const cx = i => (i + .5) * T - HALF;
export const inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
// a tile is water when the river (with its bank) touches its middle part
export function isWater(i, j) { const x = cx(i), z = cx(j); for (const [a, b] of [[0, 0], [5, 5], [-5, 5], [5, -5], [-5, -5]]) if (riverD(x + a, z + b) < RIVER + 5) return true; return false; }
