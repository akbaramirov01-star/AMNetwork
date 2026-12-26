// The hand as numbers: joints, lengths, thickness (metres, a grown man), how a finger bends, which vessels there are and how each one is held.
// Right hand; x to the thumb, y out of its back, z to the fingertips; the left one is its mirror. Pure numbers: the mesh is made from
// them by tools/hands.mjs, the grips are found there too (the fingertips touch the vessel and go nowhere into it), tests/city-inside.test.cjs checks both.
const { sin, cos, hypot, max, min } = Math;
// p: the first joint, l: three bones, r: thickness at the joints and the tip, c: how the finger leans to the middle of the palm when it bends; the thumb has its own axes
export const FINGERS = [
  { n: 'thumb', p: [.0175, -.0055, .0185], l: [.0445, .0335, .0262], r: [.0148, .0122, .0106, .0084], z: [.6, -.3, .74], y: [.74, .58, -.32] },
  { n: 'index', p: [.0268, .0035, .0935], l: [.0445, .0262, .0192], r: [.0104, .0089, .0079, .0068], c: -.05 },
  { n: 'middle', p: [.0062, .0052, .0958], l: [.0482, .0298, .02], r: [.0107, .0091, .0081, .007], c: .02 },
  { n: 'ring', p: [-.0136, .0036, .09], l: [.0446, .028, .0197], r: [.0101, .0086, .0077, .0066], c: .1 },
  { n: 'little', p: [-.0312, -.0012, .0808], l: [.0352, .0205, .0178], r: [.0089, .0075, .0067, .0058], c: .2 },
];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// a turned frame is three axes [x, y, z]; turning about its own x, y or z
export const rx = ([x, y, z], a) => { const c = cos(a), s = sin(a); return [x, add(y.map(v => v * c), z, s), add(z.map(v => v * c), y, -s)]; }, ry = ([x, y, z], a) => { const c = cos(a), s = sin(a); return [add(x.map(v => v * c), z, -s), y, add(z.map(v => v * c), x, s)]; }, rz = ([x, y, z], a) => { const c = cos(a), s = sin(a); return [add(x.map(v => v * c), y, s), add(y.map(v => v * c), x, -s), z]; };
export const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const BASE = FINGERS.map(f => { if (!f.z) return rz(I3, f.c); const z = unit(f.z), y = unit(add(f.y, z, -dot(f.y, z))); return [cross(y, z), y, z]; });
// angles of a finger: [sideways, first joint, second, third]; positive bends to the palm. Gives four points and three frames
export function finger(i, a) { const F = FINGERS[i]; let R = rx(ry(BASE[i], a[0]), a[1]), p = F.p; const P = [p], Q = [R]; for (let k = 0; k < 3; k++) { p = add(p, R[2], F.l[k]); P.push(p); if (k < 2) Q.push(R = rx(R, a[k + 2])); } return { P, Q }; }
// the posture in which the skin was made
export const NEUTRAL = [[0, .02, .1, .1], [.13, .12, .16, .09], [.02, .12, .18, .1], [-.09, .12, .18, .1], [-.22, .12, .16, .09]];
// postures of the free hand: sideways, three bends; thumb, index, middle, ring, little
export const POSES = {
  flat: [[0, 0, .06, .06], [.09, .1, .14, .08], [.01, .1, .16, .09], [-.07, .1, .16, .09], [-.16, .1, .14, .08]],
  rest: [[.06, .12, .2, .16], [.05, .34, .36, .2], [.01, .4, .42, .24], [-.04, .44, .44, .26], [-.1, .46, .42, .24]],
  hang: [[.1, .2, .25, .2], [.04, .28, .42, .24], [.01, .34, .5, .28], [-.03, .4, .52, .3], [-.08, .44, .5, .28]],
  type: [[.1, .25, .2, .2], [.08, .55, .55, .3], [.02, .58, .58, .32], [-.05, .6, .58, .32], [-.13, .58, .52, .3]],
  open: [[-.2, -.12, .1, .1], [.1, .22, .34, .2], [.02, .24, .38, .22], [-.06, .28, .4, .24], [-.15, .32, .4, .24]],
};
// ——— vessels: the outer side from the foot to the rim [radius, height]; w: thickness of the wall, t: how high the drink stands,
// hold: the kind of holding (tools/hands.mjs), grab: how it is taken from the table when it is held differently in the air, ear: the handle (r its half width, s how much lower than wide)
const S = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const VESSELS = {
  piala: { prof: [[.0255, 0], [.0262, .006], [.0285, .009], ...S(6, u => [.0325 + .0265 * u ** .62, .014 + .05 * u])], w: .0022, t: .047, hold: 'bowl', grab: 'lift' },
  kese: { prof: [[.029, 0], [.03, .007], [.033, .01], ...S(6, u => [.037 + .0295 * u ** .6, .015 + .054 * u])], w: .0024, t: .052, hold: 'bowl', grab: 'lift' },
  cup: { prof: [[.0235, 0], [.0245, .004], [.03, .009], ...S(6, u => [.0335 + .0075 * u ** .5, .014 + .05 * u])], w: .0024, t: .05, hold: 'ear', ear: { y: .036, r: .0245, q: .0034, s: 1.25 } },
  mug: { prof: [[.036, 0], [.039, .004], [.04, .012], [.04, .05], [.0405, .092]], w: .0036, t: .074, hold: 'mug', ear: { y: .048, r: .0325, q: .0048, s: 1 } },
  tulip: { prof: [[.0215, 0], [.0235, .006], [.0262, .016], [.0268, .024], [.0238, .036], [.0208, .046], [.0202, .053], [.0222, .066], [.0262, .08], [.0275, .086]], w: .0016, t: .069, hold: 'rim', glass: 1 },
  glass: { prof: [[.026, 0], [.0275, .004], [.0285, .03], [.0305, .07], [.032, .094]], w: .002, t: .078, hold: 'side', glass: 1 },
  tea: { prof: [[.0205, 0], [.022, .004], [.0232, .02], [.0268, .05], [.029, .066]], w: .0018, t: .052, hold: 'rim', glass: 1 },
  finjan: { prof: [[.0165, 0], [.0175, .004], [.0205, .009], ...S(5, u => [.0235 + .01 * u ** .7, .014 + .036 * u])], w: .002, t: .034, hold: 'small' },
  fildzan: { prof: [[.0175, 0], [.0185, .005], [.0215, .009], ...S(5, u => [.0255 + .0075 * u ** .6, .014 + .038 * u])], w: .002, t: .041, hold: 'small' },
  yunomi: { prof: [[.027, 0], [.0285, .004], [.0315, .009], [.0335, .03], [.0345, .084]], w: .0036, t: .066, hold: 'side' },
  bei: { prof: [[.0155, 0], [.0165, .004], [.02, .008], ...S(5, u => [.0235 + .0095 * u ** .6, .013 + .031 * u])], w: .0018, t: .034, hold: 'small' },
  // a bar of a dumbbell or a tool, a pen or a piece of chalk
  bar: { prof: [[.0145, 0], [.0145, .13]], w: 0, t: 0, hold: 'fist' },
  pen: { prof: [[.0042, 0], [.0042, .14]], w: 0, t: 0, hold: 'pen' },
  bite: { prof: [[.004, 0], [.016, .002], [.019, .007], [.016, .012], [.004, .014]], w: 0, t: 0, hold: 'pinch' },
};
export const height = v => VESSELS[v].prof[VESSELS[v].prof.length - 1][1], rim = v => VESSELS[v].prof[VESSELS[v].prof.length - 1][0];
// distance to the outer side of a full vessel: less than nothing inside it
export function dist(prof, x, y, z) { const r = hypot(x, z), L = [[0, prof[0][1]], ...prof, [0, prof[prof.length - 1][1]]]; let d = 1e9, inn = false; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, e] = L[i + 1], X = c - a, Y = e - b, t = max(0, min(1, ((r - a) * X + (y - b) * Y) / (X * X + Y * Y || 1e-12))); d = min(d, hypot(r - a - X * t, y - b - Y * t)); if ((b > y) !== (e > y) && r < a + (y - b) / (e - b) * (c - a)) inn = !inn; } return inn ? -d : d; }
// the ear of a cup stands on the side a (radians, 0 is +x): distance to its ring
export const EAR = Math.PI * 1.12;
export function ear(v, x, y, z) { const V = VESSELS[v], E = V.ear; if (!E) return 1e9; const c = cos(EAR), s = sin(EAR), u = x * c + z * s, w = -x * s + z * c, R = radius(V.prof, E.y) - .002; return hypot(hypot(u - R, (y - E.y) * E.s) - E.r, w) - E.q; }
export const radius = (prof, y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [a, b] = prof[i - 1], [c, e] = prof[i]; return a + (c - a) * (y - b) / (e - b || 1); } return prof[prof.length - 1][0]; };
