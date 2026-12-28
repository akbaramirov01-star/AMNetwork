// walking along a path in equal steps
const { hypot } = Math;
export const along = (P, step, from, f) => { let d = from, L = 0; for (let i = 1; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l < 1e-6) continue; const ux = (P[i][0] - P[i - 1][0]) / l, uz = (P[i][1] - P[i - 1][1]) / l; while (d < L + l) { f(P[i - 1][0] + ux * (d - L), P[i - 1][1] + uz * (d - L), ux, uz, d); d += step; } L += l; } };
