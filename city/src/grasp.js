// Fingers that close round any thing until they touch it: a book, the handle of a spade, a trunk, a plate. A thing is a function that tells the distance
// from a point to its surface (less than nothing inside). Joint after joint bends until its bone lies on the thing; nothing goes into it.
// Pure numbers over hand.js, tested by tests/city-deeds.test.cjs.
import { FINGERS, finger } from './hand.js';
const { min, max, hypot, abs } = Math;
// ——— things. All sizes in metres
export const box = (x, y, z, r = 0) => p => { const a = abs(p[0]) - x + r, b = abs(p[1]) - y + r, c = abs(p[2]) - z + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(0, max(a, b, c)) - r; };
// a bar from a to b with the radius r (q at the other end)
export const bar = (a, b, r, q = r) => { const d = b.map((v, i) => v - a[i]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1; return p => { const t = max(0, min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)); return hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - r - (q - r) * t; }; };
export const ball = (c, r) => p => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
// one side of a plane: n points out of the thing
export const plane = (n, d) => p => p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - d;
export const join = (...F) => p => { let d = 1e9; for (const f of F) d = min(d, f(p)); return d; };
// ——— a hand in the space of a thing: p the wrist, x to the thumb (of a right hand), y out of the back, z to the fingertips, k its size; left: seen in a mirror
export const place = (h, left = false) => { const s = left ? -1 : 1, k = h.k || 1; return q => { const a = q[0] * k * s, b = q[1] * k, c = q[2] * k; return [h.p[0] + h.x[0] * a + h.y[0] * b + h.z[0] * c, h.p[1] + h.x[1] * a + h.y[1] * b + h.z[1] * c, h.p[2] + h.x[2] * a + h.y[2] * b + h.z[2] * c]; }; };
// the smallest distance between the skin of the bones b0 … 2 of a finger and the thing
export function gap(i, a, to, thing, k = 1, b0 = 0) { const F = FINGERS[i], { P } = finger(i, a); let d = 1e9; for (let b = b0; b < 3; b++) for (let j = b === b0 && b ? 1 : 0; j < 5; j++) { const t = j / 4, r = F.r[b] + (F.r[b + 1] - F.r[b]) * t; d = min(d, thing(to([P[b][0] + (P[b + 1][0] - P[b][0]) * t, P[b][1] + (P[b + 1][1] - P[b][1]) * t, P[b][2] + (P[b + 1][2] - P[b][2]) * t])) - r * k); } return d; }
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
// open and shut: the angles of the five fingers before and after a full movement; skip: fingers that keep their open posture; from: which bones of the thumb may touch
export function fit(h, thing, open, shut, o = {}) {
  const to = place(h, o.left), k = h.k || 1, soft = o.press ?? .0012; return open.map((a0, i) => {
    if (o.skip?.includes(i)) return a0.slice(); let a = a0.slice(); const low = i ? 0 : 1;
    // too near already: open the finger further until it is free
    for (let q = 1; q <= 12 && gap(i, a, to, thing, k, low) < -soft; q++) a = mix(a0, shut[i], -q * .06);
    for (let j = 0; j < 3; j++) { const b = shut[i].slice(); for (let q = 1; q <= j; q++) b[q] = a[q]; if (j) b[0] = a[0]; const s = a.slice(), hit = u => gap(i, mix(s, b, u), to, thing, k, max(low, j)) < -soft; let lo = 0, hi = 1, n = 0; for (; n < 24; n++) if (hit((n + 1) / 24)) break; if (n === 24) { a = b; continue; } lo = n / 24; hi = (n + 1) / 24; for (let q = 0; q < 9; q++) { const m = (lo + hi) / 2; hit(m) ? hi = m : lo = m; } a = mix(s, b, lo); }
    return a;
  });
}
// how the fingers stand at rest over a thing and when they are closed as far as they go: thumb, index, middle, ring, little
export const OPEN = [[-.25, -.18, .02, .02], [.1, .02, .06, .03], [.02, .02, .06, .03], [-.06, .03, .07, .04], [-.15, .05, .08, .05]];
export const FIST = [[.45, .75, .95, .8], [.06, 1.45, 1.6, 1.0], [.0, 1.5, 1.65, 1.0], [-.05, 1.5, 1.6, 1.0], [-.12, 1.5, 1.5, .95]];
// three axes from the direction of the back of the hand and of the fingers
export const axes = (y, z) => { const n = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }; z = n(z); const d = y[0] * z[0] + y[1] * z[1] + y[2] * z[2]; y = n(y.map((v, i) => v - z[i] * d)); return { x: [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], y, z }; };
