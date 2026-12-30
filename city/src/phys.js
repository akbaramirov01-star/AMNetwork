// Bodies of the street: walls, trees, lamps, cars and people are solid. Everything happens on the ground plan; a jump lifts the hero over low things.
const { min, max, abs, hypot, floor, sin, cos, sqrt, PI } = Math;
// round things that stand still: [x, z, radius, height], found quickly by squares of 10 m
export class Solids {
  constructor() { this.m = new Map(); }
  add(x, z, r, h = 9) { const k = floor(x / 10) + '_' + floor(z / 10); (this.m.get(k) || this.m.set(k, []).get(k)).push([x, z, r, h]); }
  near(x, z, f) { const a = floor(x / 10), b = floor(z / 10); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const g = this.m.get((a + i) + '_' + (b + j)); if (g) for (const s of g) f(s); } }
  // moves a circle out of everything it touches; y: how high its feet are
  out(x, z, r, y = 0) { let hit = 0; this.near(x, z, s => { if (y > s[3]) return; const dx = x - s[0], dz = z - s[1], d = hypot(dx, dz), m = r + s[2]; if (d < m) { const k = d > 1e-3 ? (m - d) / d : 0; x += dx * k; z += dz * k; hit = s; } }); return [x, z, hit]; }
}
// a car is a box: how far is a point inside it, and where is the shortest way out
export function outOfCar(x, z, r, c, L, W) { const s = sin(c.h), k = cos(c.h), dx = x - c.x, dz = z - c.z, f = dx * s + dz * k, q = dx * k - dz * s, a = L / 2 + r, b = W / 2 + r; if (abs(f) >= a || abs(q) >= b) return null; const ef = a - abs(f), eq = b - abs(q); let F = f, Q = q; if (ef < eq) F = f < 0 ? -a : a; else Q = q < 0 ? -b : b; return [c.x + F * s + Q * k, c.z + F * k - Q * s]; }
// two cars as rows of circles: the push that parts them, or null
export function carsApart(a, La, Wa, b, Lb, Wb) { if (hypot(a.x - b.x, a.z - b.z) > (La + Lb) / 2 + .3) return null; const ra = Wa / 2 + .08, rb = Wb / 2 + .08; let best = null, bd = 0; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const fa = (La / 2 - ra) * i, fb = (Lb / 2 - rb) * j, dx = a.x + sin(a.h) * fa - b.x - sin(b.h) * fb, dz = a.z + cos(a.h) * fa - b.z - cos(b.h) * fb, d = hypot(dx, dz), e = ra + rb - d; if (e > bd) { bd = e; best = [dx / (d || 1) * e, dz / (d || 1) * e]; } } return best; }
// will two drivers meet in the next seconds? returns the time or 9
export function meet(a, b, gap = 2.7) { const vx = sin(a.h) * max(a.v, 1.5) - sin(b.h) * b.v, vz = cos(a.h) * max(a.v, 1.5) - cos(b.h) * b.v, dx = a.x - b.x, dz = a.z - b.z, v2 = vx * vx + vz * vz; if (v2 < .2) return 9; const t = -(dx * vx + dz * vz) / v2; if (t < 0 || t > 2.8) return 9; return hypot(dx + vx * t, dz + vz * t) < gap ? t : 9; }
// people keep apart: everybody steps half of the way, always a little to the right
export function apart(P, r = .7) { for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; let dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz); const m = r * ((a.r || 1) + (b.r || 1)) / 2; if (d >= m) continue; if (d < 1e-3) { dx = 1; dz = 0; d = 1e-3; } const k = (m - d) / d, wa = b.fix ? 1 : a.fix ? 0 : .5, sx = -dz / d * .18, sz = dx / d * .18; a.x += (dx + sx) * k * wa; a.z += (dz + sz) * k * wa; b.x -= (dx + sx) * k * (1 - wa); b.z -= (dz + sz) * k * (1 - wa); a.bump = b.bump = 1; } }
export const G = 12.5;

// Use the same segment index as the pedestrian graph, including adjoining
// lanes at a junction. The coarse map cell alone can cover a whole kerb.
export function roadsideSigns(S, candidates) {
  return candidates.filter(([x,z]) =>
    !S.indoors?.(x,z) && !S.wet(x,z) && !S.s.over(x,z,[],.12)
  ).slice(0,260);
}
