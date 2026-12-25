// The hero moves: on foot (walk, run, jump, stairs, swimming) and by car (engine, brakes, grip of the tyres, bumps, a body that leans and dips).
// Nobody can be run over: the car brakes by itself before people, and people step aside.
import { outOfCar, carsApart, G } from './phys.js';
const { sin, cos, min, max, abs, hypot, sqrt, sign, exp, tan, PI, ceil } = Math, wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
export const car0 = o => { for (const k of ['vx', 'vz', 'w', 'ro', 'pi', 'dr', 'dp', 'hy', 'vy', 'sp', 'st', 'br', 'hit']) o[k] ||= 0; return o; };
// how much room there is in front before the next person
function people(S, o, L, W) { const fx = sin(o.h), fz = cos(o.h); let g = 99; for (const q of S.ppl) { if (q.dead || q.x === null) continue; const dx = q.x - o.x, dz = q.z - o.z, f = dx * fx + dz * fz, s = abs(dx * fz - dz * fx); if (f > 0 && f < 40 && s < W / 2 + .75) g = min(g, f - L / 2); } return g; }
// In: gas -1…1, turn -1 right … 1 left, hand 0…1
export function drive(S, o, In, dt) {
  car0(o); const z0 = S.fl[o.k]?.v.size || [1.9, 1.5, 4.6], L = z0[2], W = z0[0], base = L * .6, wet = S.season.wet, grip = (1 - wet * .28) * (1 - S.season.snow * .45), n = max(1, ceil(dt / .017)), h = dt / n; let shock = 0; o.br = 0; o.bump = 0;
  for (let i = 0; i < n; i++) {
    const c = S.s.get(o.x, o.z), soft = c === 4 || c === 0; let fx = sin(o.h), fz = cos(o.h), f = o.vx * fx + o.vz * fz; const f0 = f; let gas = In.gas, a = 0; const room = f > .3 ? people(S, o, L, W) : 99, stop = room < f * f / (15 * grip) + 1.5; if (stop) { gas = -1; o.safe = .6; } o.safe = max(0, (o.safe || 0) - h);
    if (gas > 0 && f > -.4) a = gas * 5.8 * (1 - (f / (soft ? 13 : 31)) ** 2) * (soft ? .7 : 1) * (.55 + grip * .45); else if (gas < 0 && f > .5 || gas > 0) { a = -sign(f) * abs(gas) * 9.4 * grip; o.br = 1; if (abs(a * h) > abs(f)) a = -f / h; } else if (gas < 0) a = stop ? -f / h : gas * 3.4 * (1 - (f / 6.5) ** 2); else { a = -f * .2 - sign(f) * min(abs(f) / h, .5); }
    if (In.hand) { a -= sign(f) * min(abs(f) / h, 6 * grip); o.br = 1; } if (soft) a -= f * .22; f += a * h;
    const lim = .62 / (1 + f * f * .0042), st = In.turn * lim; o.st += max(-3.4 * h, min(3.4 * h, st - o.st)); let w = f * tan(o.st) / base; const mw = 9 * grip * (In.hand ? 1.7 : 1) / max(2.2, abs(f)); w = max(-mw, min(mw, w)); o.w += (w - o.w) * min(1, h * (In.hand ? 3.2 : 10)); o.h = wrap(o.h + o.w * h);
    // the speed keeps its direction for a moment: that is the slide in a fast bend
    const s = -o.vx * fz + o.vz * fx; o.vx = fx * f - fz * s; o.vz = fz * f + fx * s; fx = sin(o.h); fz = cos(o.h); f = o.vx * fx + o.vz * fz; let q = -o.vx * fz + o.vz * fx; q *= exp(-h * (In.hand ? 1.5 : 7.5) * grip); o.vx = fx * f - fz * q; o.vz = fz * f + fx * q; o.x += o.vx * h; o.z += o.vz * h; o.sp += f * h; o.slip = abs(q);
    // walls, trunks and lamps, water
    const r = W / 2 + .04, k = L / 2 - r, hitAt = (X, Z, rx, rz, e) => { const d = hypot(X, Z); if (d < 1e-5) return; const nx = X / d, nz = Z / d; o.x += X; o.z += Z; const vn = o.vx * nx + o.vz * nz; if (vn < 0) { const j = -vn * (1 + e); o.vx += nx * j; o.vz += nz * j; const tx = -nz, tz = nx, vt = o.vx * tx + o.vz * tz; o.vx -= tx * vt * .1; o.vz -= tz * vt * .1; o.w = max(-2.4, min(2.4, o.w + (rz * nx - rx * nz) * j * .16)); shock = max(shock, -vn); } };
    for (const m of [k, 0, -k]) { const rx = sin(o.h) * m, rz = cos(o.h) * m; let p = S.push(o.x + rx, o.z + rz, r); if (p[2]) hitAt(p[0] - o.x - rx, p[1] - o.z - rz, rx, rz, .22); p = S.so.out(o.x + rx, o.z + rz, r); if (p[2]) hitAt(p[0] - o.x - rx, p[1] - o.z - rz, rx, rz, .18); if (m && S.wet(o.x + rx * 1.25, o.z + rz * 1.25)) { hitAt(-rx / k * .12, -rz / k * .12, rx, rz, .1); } }
    for (const c of S.near8(o.x, o.z)) { if (c.r === o) continue; const p = carsApart(o, L, W, c, c.L, c.W); if (!p) continue; const d = hypot(p[0], p[1]) || 1, nx = p[0] / d, nz = p[1] / d, cv = c.r.v || 0, still = Array.isArray(c.r), part = still ? .8 : .55; const vx = o.vx - sin(c.h) * cv, vz = o.vz - cos(c.h) * cv, vn = vx * nx + vz * nz; o.x += p[0] * part; o.z += p[1] * part; if (still) { c.r[0] -= p[0] * .2; c.r[1] -= p[1] * .2; } else { c.r.x -= p[0] * .45; c.r.z -= p[1] * .45; } if (vn < 0) { const j = -vn * .75; o.vx += nx * j; o.vz += nz * j; o.w += (o.vx * nz - o.vz * nx) * .02; if (!still) { c.r.v = max(0, cv - abs(vn) * .5); } if (-vn > shock) { shock = -vn; o.bump = -vn; } } }
    const g0 = c === 2 ? 0 : .07, step = o.gc !== undefined && o.gc !== (c === 2 ? 1 : 0); o.gc = c === 2 ? 1 : 0; if (step) { o.vy += min(1.1, abs(f) * .09); o.dp += (c === 2 ? -1 : 1) * min(.55, abs(f) * .05); } if (soft && abs(f) > 2) { o.dr += (Math.random() - .5) * min(9, abs(f)) * .05; o.dp += (Math.random() - .5) * min(9, abs(f)) * .035; }
    const al = f * o.w, af = (f - f0) / h; o.dr += ((al * .0105 - o.ro) * 95 - o.dr * 11) * h; o.ro += o.dr * h; o.dp += ((af * .0085 - o.pi) * 95 - o.dp * 10) * h; o.pi += o.dp * h; o.vy += ((g0 - o.hy) * 160 - o.vy * 13) * h; o.hy += o.vy * h;
  }
  if (shock > .8) { o.dp -= min(1.6, shock * .16); o.hit = max(o.hit, min(1, shock / 9)); } o.hit *= exp(-dt * 4); o.v = o.vx * sin(o.h) + o.vz * cos(o.h); o.shock = shock; return o;
}
// a car led along a route or by the traffic only needs the lean of its body
export function lean(o, dt, a, w) { car0(o); const h = min(dt, .033); o.dr += ((o.v * w * .0105 - o.ro) * 95 - o.dr * 11) * h; o.ro += o.dr * h; o.dp += ((a * .0085 - o.pi) * 95 - o.dp * 10) * h; o.pi += o.dp * h; o.hy *= exp(-dt * 8); o.vx = sin(o.h) * o.v; o.vz = cos(o.h) * o.v; }
// ——— on foot. want: metres a second, h: direction
export function walk(S, want, h, dt) {
  const P = S.p, me = S.me, swim = P.in; P.vy ||= 0; P.v += (min(want, swim ? 1.7 : 9) - P.v) * min(1, dt * (P.air ? 1.6 : swim ? 3 : 8)); if (want) P.a += wrap(h - P.a) * min(1, dt * (P.air ? 3 : 10)); const x0 = P.x, z0 = P.z; let nx = P.x + sin(P.a) * P.v * dt, nz = P.z + cos(P.a) * P.v * dt; const R = S.kid ? .3 : .36;
  // a stair is climbed, a high step is a wall
  const f0 = S.floor(P.x, P.z), up = (x, z) => S.floor(x, z) - max(P.y, f0) > .36; if (up(nx, nz)) { if (!up(nx, P.z)) nz = P.z; else if (!up(P.x, nz)) nx = P.x; else { nx = P.x; nz = P.z; } }
  [nx, nz] = S.push(nx, nz, R + .05, P.y); const s = S.so.out(nx, nz, R - .04, P.y); nx = s[0]; nz = s[1]; if (P.y < 1.2) for (const c of S.near8(nx, nz)) { const o = outOfCar(nx, nz, R - .04, c, c.L, c.W); if (o) { nx = o[0]; nz = o[1]; } } if (s[2]) [nx, nz] = S.push(nx, nz, R, P.y); if (up(nx, nz)) { nx = x0; nz = z0; } P.x = nx; P.z = nz; const real = hypot(nx - x0, nz - z0) / max(dt, .001); if (want && real < P.v * .5) P.v += (real - P.v) * min(1, dt * 6);
  const fl = S.floor(P.x, P.z), wet = fl < .1 && S.wet(P.x + (P.in ? 0 : sin(P.a) * .3), P.z + (P.in ? 0 : cos(P.a) * .3)); if (P.air || P.y > fl + .4) { P.air = 1; P.vy -= G * dt; P.y += P.vy * dt; if (P.y <= fl && P.vy <= 0) { P.y = fl; P.vy = 0; P.air = 0; S.land?.(); } } else P.y += (fl - P.y) * min(1, dt * 14);
  if (wet && !P.air && !P.in) { P.in = 1; me?.act('swim'); } else if (P.in && !wet) { P.in = 0; me?.act(''); }
  if (P.jt !== undefined) { P.jt += dt; const T = .78; if (me?.do === 'jump') { me.ta = min(.96, P.jt / T) * (me.len('jump') || 1); if (!P.air && P.jt > .5) { me.act(''); P.jt = undefined; } } else P.jt = undefined; }
}
export function leap(S) { const P = S.p; if (P.air || P.in || S.ride || S.fly || P.busy) return false; if (S.me?.do) S.rise(); P.air = 1; P.vy = 4.35; P.jt = 0; S.me?.act('jump', 0, 1); return true; }
