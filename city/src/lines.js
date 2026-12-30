// walking along a path in equal steps
const { hypot } = Math;
export const along = (P, step, from, f) => { let d = from, L = 0; for (let i = 1; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l < 1e-6) continue; const ux = (P[i][0] - P[i - 1][0]) / l, uz = (P[i][1] - P[i - 1][1]) / l; while (d < L + l) { f(P[i - 1][0] + ux * (d - L), P[i - 1][1] + uz * (d - L), ux, uz, d); d += step; } L += l; } };

// Keep each dash inside the road piece already trimmed at junctions.
export function laneDashes(C, emit) {
  along(C, 7, 2, (x, z, ux, uz, d) => {
    const length = Math.min(2.6, C.len - d);
    if (length >= .5) emit(x, z, ux, uz, length);
  });
}
