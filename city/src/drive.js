// The hero moves: on foot (walk, run, jump, stairs, swimming) and by car (engine, brakes, grip of the tyres, bumps, a body that leans and dips).
// Nobody can be run over: the car brakes by itself before people, and people step aside.
import { hubTravel, releaseContact } from './vehicle-contact.js';
import { outOfCar, carsApart, G } from './phys.js';
const { sin, cos, min, max, abs, hypot, sqrt, sign, exp, tan, PI, ceil } = Math, wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
export const car0 = o => { for (const k of ['vx', 'vz', 'w', 'ro', 'pi', 'dr', 'dp', 'hy', 'vy', 'sp', 'st', 'br', 'hit']) o[k] ||= 0; return o; };
// how much room there is in front before the next person
function people(S, o, L, W, dir) { const fx = sin(o.h), fz = cos(o.h); let g = 1e9; for (const q of S.ppl) { if (q.dead || q.x === null) continue; const dx = q.x - o.x, dz = q.z - o.z, f = dir * (dx * fx + dz * fz), s = abs(dx * fz - dz * fx); if (f > 0 && f < 260 && s < W / 2 + .75) g = min(g, f - L / 2); } return g; }
// ——— the kinds of cars. m: kilograms, T: torque (Nm), P: power (W), red: most revolutions, G: gears, fd: final drive, r: wheel, d: driven
// axle, mu: grip of the tyres, cg: height of the centre of mass, a: share of the wheelbase in front of it, L: wheelbase, lock: steering wheel to one side
const CAR = {
  lux: { m: 1735, T: 370, P: 155e3, red: 6100, G: [4.38, 2.86, 1.92, 1.37, 1, .82, .73], fd: 2.87, r: .329, d: 'r', mu: 1, cg: .54, L: 2.865 },
  sedan: { m: 1420, T: 200, P: 104e3, red: 6400, G: [3.55, 2.02, 1.35, 1, .77, .64], fd: 3.9, r: .315, d: 'f', mu: .95, cg: .54 }, hatch: { m: 1180, T: 150, P: 82e3, red: 6400, G: [3.72, 2.05, 1.32, .97, .76], fd: 3.94, r: .3, d: 'f', mu: .93, cg: .53 },
  suv: { m: 1750, T: 260, P: 128e3, red: 6200, G: [4.2, 2.6, 1.8, 1.38, 1, .77], fd: 3.6, r: .355, d: 'a', mu: .92, cg: .67 }, off: { m: 2250, T: 380, P: 145e3, red: 5200, G: [3.52, 2.04, 1.4, 1, .72, .59], fd: 4.1, r: .39, d: 'a', mu: .86, cg: .76 },
  van: { m: 2100, T: 330, P: 100e3, red: 4400, G: [5, 2.6, 1.52, 1, .79, .68], fd: 3.7, r: .35, d: 'r', mu: .85, cg: .78 }, gt: { m: 1540, T: 480, P: 290e3, red: 7200, G: [3.4, 2.2, 1.6, 1.24, 1, .8], fd: 3.3, r: .345, d: 'r', mu: 1.12, cg: .46 },
  ev: { m: 1760, T: 310, P: 150e3, e: 1, G: [9.3], r: .33, d: 'f', mu: .97, cg: .47 },
};
const OF = { lux: 'lux', grand: 'lux', camry1: 'sedan', camry2: 'sedan', camry3: 'sedan', camry4: 'sedan', monj: 'suv', bmw5: 'sedan', rx: 'suv', astra: 'hatch', cclass: 'sedan', byd: 'ev', aion: 'ev', noor: 'lux', mini: 'ev', duster: 'suv', saab: 'sedan', sedan80: 'hatch', gt: 'gt', super: 'gt', ssuv: 'suv', lsuv: 'suv', evsuv: 'ev', ev: 'ev', offroad: 'off', van: 'van', mpv: 'van', suv: 'suv', hatch: 'hatch', hatch90: 'hatch', tuktuk: 'hatch' }, LOCK = 400 * PI / 180, ST = .6;
export const spec = k => CAR[OF[k] || 'sedan'];
// what the engine gives at n revolutions
const pull = (c, n) => { if (c.e) return min(c.T, c.P / max(1, n * PI / 30)); const x = n < 1300 ? .55 + .45 * max(0, n - 500) / 800 : 1; return min(c.T * x, c.P / max(1, n * PI / 30)) * (n > c.red ? max(0, 1 - (n - c.red) / 350) : 1); };
// two bodies meet in one point: the impulse follows their masses and how far from the middle they are hit; a hard blow springs back less, the metal takes it.
// A: the car (vx, vz, w), B: the other one or null for a wall; x, z: the point from the middle of A; mu: rubbing along each other. Returns the change of speed of A
export function blow(A, B, m, I, x, z, nx, nz, e, mu) {
  const vx = A.vx + A.w * z - (B ? B.vx + B.w * B.z : 0), vz = A.vz - A.w * x - (B ? B.vz - B.w * B.x : 0), vn = vx * nx + vz * nz; if (vn >= 0) return 0; const arm = (X, Z, a, b) => Z * a - X * b, k = (a, b) => 1 / m + arm(x, z, a, b) ** 2 / I + (B ? 1 / B.m + arm(B.x, B.z, a, b) ** 2 / B.I : 0), j = -vn * (1 + e / (1 + abs(vn) * .22)) / k(nx, nz), tx = -nz, tz = nx, vt = vx * tx + vz * tz, f = max(-mu * j, min(mu * j, -vt / k(tx, tz))), X = nx * j + tx * f, Z = nz * j + tz * f;
  A.vx += X / m; A.vz += Z / m; A.w = max(-3.4, min(3.4, A.w + arm(x, z, X, Z) / I)); if (B) { B.vx -= X / B.m; B.vz -= Z / B.m; B.w -= arm(B.x, B.z, X, Z) / B.I; } return hypot(X, Z) / m;
}
// In: gas -1…1 (below zero the brake), turn -1 right … 1 left or sw: the steering wheel itself in radians, hand 0…1
// One physics step spans at most ~25 cm at top speed. Reject newly
// submerged contacts only, so old saves straddling a bank can back out.
function entersWater(S,o,x,z,fx,fz,length,width) {
  const s=sin(o.h), c=cos(o.h);
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
    if (!i && !j) continue;
    const a=i*length, b=j*width;
    if (S.wet(o.x+s*a+c*b,o.z+c*a-s*b) && !S.wet(x+fx*a+fz*b,z+fz*a-fx*b)) return true;
  }
  return false;
}
export function drive(S, o, In, dt) {
  // Only the contact patch follows the mesh dimensions. Keep the vehicle
  // dynamics, collision envelope and pedestrian stopping distances intact.
  const rig = S.rig?.o === o ? S.rig.S : null;
  car0(o); const c = spec(o.k), z0 = S.fl[o.k]?.v.size || [1.9, 1.5, 4.6], L = z0[2], W = z0[0], B = c.L || L * .6, a = B * (c.d === 'f' ? .43 : c.d === 'r' ? .49 : .46), b = B - a, Iz = c.m * B * B * .27, wet = S.season.wet, snow = S.season.snow, n = max(1, ceil(dt / .006)), h = dt / n; let shock = 0; o.br = 0; o.bump = 0; o.gear ||= 1; o.rpm ||= 750; o.sw ??= (o.st || 0) / ST * LOCK; const u0 = o.vx * sin(o.h) + o.vz * cos(o.h); let slipT = 0, axA = o.loadAx || 0;
  const front = rig ? rig.zf : a, rear = rig ? rig.zr : -b;
  for (let i = 0; i < n; i++) {
    let fx = sin(o.h), fz = cos(o.h), u = o.vx * fx + o.vz * fz, v = o.vx * fz - o.vz * fx; const au = abs(u), code = S.s.get(o.x, o.z), soft = code === 4 || code === 0, mu = c.mu * (soft ? .56 - wet * .18 : 1 - wet * .26) * (1 - snow * .55);
    // the foot: people in front and the last metre before standing still
    let gas = In.gas; if (o.daze > 0) { o.daze -= h; gas = u > .3 ? -.75 : 0; } const dir = au > .1 ? sign(u) : sign(In.gas);
    const room = dir ? people(S, o, L, W, dir) : 1e9, stop = room < u * u / (13 * mu) + 1.5; if (stop) { gas = o.gear < 0 ? 1 : -1; o.safe = .6; } o.safe = max(0, (o.safe || 0) - h);
    // forwards, backwards: the brake pedal held a little longer while the car stands puts it into reverse
    if (In.gas > -.05) o.again = au < .5 ? 1 : 0; if (o.gear > 0 && gas < -.05 && au < .35 && !stop && o.again !== 0) { o.rt = (o.rt || 0) + h; if (o.rt > .32) { o.gear = -1; o.rt = 0; } } else if (!stop && o.gear < 0 && gas > .05 && u > -.4) o.gear = 1; else if (gas > -.05) o.rt = 0; const back = o.gear < 0, thr = back ? max(0, -gas) : max(0, gas), brk = back ? max(0, gas) : max(0, -gas);
    // stopped with the brake the car stays where it is until one gives gas; without that it would creep away like every automatic
    if (thr) o.held = 0; else if (brk && au < .2) o.held = 1;
    // the hands on the wheel: they turn fast at walking pace and calmly at speed; let go, the wheel comes back by itself while the car rolls
    const lim = min(LOCK, ((B * 9.2 * mu / max(1, u * u)) * 1.35 + .05) / ST * LOCK); if (In.sw !== undefined && In.sw !== null) { const t = max(-LOCK, min(LOCK, In.sw)); o.sw += max(-15 * h, min(15 * h, t - o.sw)); } else if (In.turn) { const t = In.turn * lim, r = (9.5 - min(4.5, au * .16)) * h; o.sw += max(-r, min(r, t - o.sw)); } else { const r = 11 * min(1, au / 5) * h; o.sw += max(-r, min(r, -o.sw * min(1, h * 9 + .02))); } o.st = o.sw / LOCK * ST;
    // engine and gearbox
    const G = back ? (c.e ? c.G[0] : 3.4) : c.G[o.gear - 1], R = G * (c.fd || 1), wn = au / c.r * 30 / PI * R; let F = 0; if (c.e) { o.rpm = wn; F = pull(c, max(1, wn)) * thr * R / c.r * .94; if (au > 145 / 3.6) F *= max(0, 1 - (au - 40.3) / 3); if (!thr && au > 1.5) F -= min(1, au / 8) * c.m * .9; } else { const idle = 740, conv = max(wn, idle + thr * 1150 * max(0, 1 - au / 7)); o.rpm += (conv - o.rpm) * min(1, h * (o.sh > 0 ? 9 : 16)); o.sh = max(0, (o.sh || 0) - h); const t = pull(c, o.rpm) * thr * (o.sh > 0 ? .25 : 1) * (o.weak || 1); F = t * R / c.r * .86; if (!thr && au > 2) F -= (18 + .011 * o.rpm) * R / c.r * .6; else if (!thr && !brk && !o.held && au < 1.6) F += c.m * .55 * (1 - au / 1.6); if (!back && !(o.sh > 0)) { const up = 1750 + 4100 * thr ** 1.6, dn = 1120 + 1500 * thr; if (wn > min(c.red - 150, up) && o.gear < c.G.length) { o.gear++; o.sh = .28; } else if (o.gear > 1 && wn * c.G[o.gear - 2] / c.G[o.gear - 1] < min(c.red - 700, up * .82) && wn < dn) { o.gear--; o.sh = .2; } } }
    if (u > 41) F *= max(0, 1 - (u - 41) / 3); if (back) { F = -abs(F) * (au > 7 ? max(0, 1 - (au - 7) / 2) : 1); if (!thr) F = -sign(u) * c.m * .5; } if (back && !thr && !brk && !o.held && au < 1.6) F = -c.m * .4 * (1 - au / 1.6);
    // weight moves forwards when braking, backwards when the car pulls away
    const g = 9.81, sh = c.m * axA * c.cg / B, Zf = max(200, c.m * g * b / B - sh), Zr = max(200, c.m * g * a / B + sh); let Ff = c.d === 'f' ? F : c.d === 'a' ? F * .45 : 0, Fr = c.d === 'r' ? F : c.d === 'a' ? F * .55 : 0; const bk = brk * 10.4 * c.m, lf = mu * Zf * .95, lr = mu * Zr * .92, su = sign(u); if (brk) { o.br = 1; if (au > .05) { Ff -= su * min(lf, bk * .66); Fr -= su * min(lr, bk * .34); } } if (In.hand) { o.br = 1; if (au > .05) Fr = -su * mu * Zr * .8; } Ff = max(-lf, min(lf, Ff)); Fr = max(-lr, min(lr, Fr));
    // the tyres: side force grows with the slip angle and then gives way; what pulls or brakes is missing at the side
    const w = o.w, d = o.st, vf = v + a * w, vr = v - b * w, af = Math.atan2(vf, max(.8, au)) - d * su, ar = Math.atan2(vr, max(.8, au)), py = (x, Z, l) => -Z * mu * sin(1.42 * Math.atan(9.6 * x)) * sqrt(max(.06, 1 - (l / (mu * Z)) ** 2)); let Yf = py(af, Zf, Ff), Yr = py(ar, Zr, Fr) * (In.hand && au > 3 ? .42 : 1); slipT = max(slipT, abs(sin(ar)) * au * (abs(ar) > .09 ? 1 : .3));
    const roll = c.m * g * (soft ? .055 : .012), drag = .42 * u * au, k = max(0, min(1, (au - 1) / 2.6)), X = Ff * cos(d) + Fr, res = (abs(Yf * sin(d)) * k + abs(drag) + (au > .15 ? roll : roll * .3)) / c.m, Y = Yf * cos(d) + Ff * sin(d) + Yr; axA += (X / c.m - su * res - axA) * min(1, h * 14);
    // very slow the car simply follows its wheels
    const wk = u * tan(d) / B; let ax = X / c.m, ay = Y / c.m; let nw = o.w + (a * Yf * cos(d) - b * Yr) / Iz * h; const ref = max(-mu * g / max(2, au), min(mu * g / max(2, au), wk)); if (!In.hand) nw += (ref - nw) * min(1, h * (1.5 + au * .1)); o.w = wk + (nw - wk) * k;
    let nu = u + ax * h, nv = v + ay * h; if ((brk || In.hand) && u * nu < 0) nu = 0; nu = abs(nu) > res * h ? nu - sign(nu) * res * h : 0; const vk = wk * b; nv = vk + (nv - vk) * k; if (au < .06 && !thr && nu * nu < .01) { nu = 0; nv = 0; o.w = 0; } { const q = o.h + o.w * h * (1 - k), sx = sin(q), sz = cos(q); o.vx = sx * nu + sz * nv; o.vz = sz * nu - sx * nv; } const oldX=o.x, oldZ=o.z, oldH=o.h, oldFx=fx, oldFz=fz; o.h = wrap(o.h + o.w * h); fx = sin(o.h); fz = cos(o.h); const f = nu; o.x += o.vx * h; o.z += o.vz * h;
    if (entersWater(S,o,oldX,oldZ,oldFx,oldFz,L/2,W/2)) {
      o.x=oldX; o.z=oldZ; o.h=oldH; o.vx=o.vz=o.w=0; o.br=1; break;
    }
    o.sp += f * h;
    // walls, trunks and lamps, water
    const r = W / 2 + .04, q0 = L / 2 - r, hitAt = (X, Z, rx, rz, e) => { const d = hypot(X, Z); if (d < 1e-5) return; const nx = X / d, nz = Z / d; o.x += X; o.z += Z; const vn = o.vx * nx + o.vz * nz; if (vn < -1.8) S.crash?.(o, o.x + rx - nx * r, o.z + rz - nz * r, nx, nz, -vn); if (vn < 0) { blow(o, null, c.m, Iz, rx - nx * r, rz - nz * r, nx, nz, e, .32); shock = max(shock, -vn); } };
    if (i % 2 === 0 || n < 2) { for (const m of [q0, 0, -q0]) { const rx = sin(o.h) * m, rz = cos(o.h) * m; let p = S.push(o.x + rx, o.z + rz, r); if (p[2]) hitAt(p[0] - o.x - rx, p[1] - o.z - rz, rx, rz, .22); p = S.so.out(o.x + rx, o.z + rz, r); if (p[2]) hitAt(p[0] - o.x - rx, p[1] - o.z - rz, rx, rz, .18); }
      for (const q of S.near8(o.x, o.z)) { if (q.r === o) continue; const p = carsApart(o, L, W, q, q.L, q.W); if (!p) continue; const d = hypot(p[0], p[1]) || 1, nx = p[0] / d, nz = p[1] / d, cv = q.r.v || 0, still = Array.isArray(q.r), part = .55, qb = q.r.kick || (q.r.kick = { x: 0, z: 0, w: 0 }); const qx = sin(q.h) * cv + qb.x, qz = cos(q.h) * cv + qb.z, vx = o.vx - qx, vz = o.vz - qz, vn = vx * nx + vz * nz; o.x += p[0] * part; o.z += p[1] * part; if (still) { q.r[0] -= p[0] * .45; q.r[1] -= p[1] * .45; } else if (q.r.dx !== undefined) { q.r.dx -= p[0] * .45; q.r.dz -= p[1] * .45; q.r.x -= p[0] * .45; q.r.z -= p[1] * .45; } else { q.r.x -= p[0] * .45; q.r.z -= p[1] * .45; } if (vn < -1.8) { const mx = (o.x + q.x) / 2 + nx * .1, mz = (o.z + q.z) / 2 + nz * .1; S.crash?.(o, mx, mz, nx, nz, -vn); S.crash?.(q.r, mx, mz, -nx, -nz, -vn * .9, q); } if (vn < 0) { const cm = spec(still ? q.r[3] : q.r.k).m, B1 = { vx: qx, vz: qz, w: qb.w, m: cm, I: cm * q.L * q.L * .1, x: o.x + (q.x - o.x) / 2 - q.x, z: o.z + (q.z - o.z) / 2 - q.z }; const mx = (o.x + q.x) / 2, mz = (o.z + q.z) / 2, dv = blow(o, B1, c.m, Iz, mx - o.x, mz - o.z, nx, nz, .1, .3); qb.x = B1.vx; qb.z = B1.vz; qb.w = max(-2.6, min(2.6, B1.w)); if (!still) q.r.v = 0; if (-vn > shock) { shock = -vn; o.bump = dv; } } } }
    // kerbs and grass come through the springs; the body dips, lifts its nose and leans
    { const X = rig ? rig.x : W * .42, wy = o.wy || (o.wy = [0, 0, 0, 0]); let ditch = 0; for (let q = 0; q < 4; q++) { const lx = q % 2 ? -X : X, lz = q < 2 ? front : rear, H = S.lift ? S.lift(o.x + lx * fz + lz * fx, o.z - lx * fx + lz * fz) : 0, e = H - wy[q], r = (e > 0 ? max(.5, abs(f) * .45) : 2.6) * h; if (H < -.2) ditch++; if (e < -.2 && abs(e) > .2 && !o.fell) { o.fell = 1; o.thump = max(o.thump || 0, .5 + min(1, abs(f) * .08)); } else if (e > .05 && abs(f) > 1.5 && !(o.kt > 0)) { o.kt = .16; o.thump = max(o.thump || 0, min(1, .15 + abs(f) * .045)); } wy[q] += max(-r, min(r, e)); } if (!ditch) o.fell = 0; o.kt = max(0, (o.kt || 0) - h); o.ditch = ditch;
      const g1 = (wy[0] + wy[1] + wy[2] + wy[3]) / 4, p1 = (wy[0] + wy[1] - wy[2] - wy[3]) / 2 / (front - rear), r1 = (wy[0] + wy[2] - wy[1] - wy[3]) / 4 / X; if (o.gy !== undefined) { o.hy -= (g1 - o.gy) * .7; o.pi -= (p1 - o.gp) * .55; o.ro -= (r1 - o.gr) * .55; } o.gy = g1; o.gp = p1; o.gr = r1;
      // a wheel in the channel holds the car: it creeps out only with the foot on the gas
      if (ditch && abs(f) > .05) { const lim = min(abs(f), h * (1.1 * ditch + max(0, abs(f) - 2.2) * 2.6)); const k1 = 1 - lim / abs(f); o.vx *= k1; o.vz *= k1; } }
    const g0 = 0; if (soft && abs(f) > 2) { o.dr += (Math.random() - .5) * min(9, abs(f)) * .02; o.dp += (Math.random() - .5) * min(9, abs(f)) * .014; } else if (abs(f) > 4) { o.dp += (Math.random() - .5) * min(30, abs(f)) * .0011; o.dr += (Math.random() - .5) * min(30, abs(f)) * .0009; }
    const soften = c.cg / .54; o.dr += ((f * o.w * .0092 * soften - o.ro) * 82 - o.dr * 10.5) * h; o.ro += o.dr * h; o.dp += ((axA * .0072 * soften - o.pi) * 82 - o.dp * 9.5) * h; o.pi += o.dp * h; o.vy += ((g0 - o.hy) * 150 - o.vy * 13) * h; o.hy += o.vy * h; if (o.hy > .1) { o.hy = .1; o.vy = min(0, o.vy); } else if (o.hy < -.07) { o.hy = -.07; o.vy = max(0, o.vy); } o.ro = max(-.12, min(.12, o.ro)); o.pi = max(-.1, min(.1, o.pi));
  }
  // Preserve the axle load filter across frames at both 30 and 60 Hz.
  o.loadAx = axA;
  hubTravel(o, rig);
  if (shock > 6) o.daze = max(o.daze || 0, min(1.6, shock * .13)); if (shock > .8) { o.dp -= min(1.6, shock * .16); o.hit = max(o.hit, min(1, shock / 9)); } o.hit *= exp(-dt * 4); o.v = o.vx * sin(o.h) + o.vz * cos(o.h); o.a = dt > 0 ? (o.v - u0) / dt : 0; o.slip = slipT; o.shock = shock; o.thr = o.gear < 0 ? max(0, -In.gas) : max(0, In.gas); return o;
}
// a car led along a route or by the traffic only needs the lean of its body
export function lean(o, dt, a, w) { car0(o); releaseContact(o, dt); const h = min(dt, .033); o.dr += ((o.v * w * .0105 - o.ro) * 95 - o.dr * 11) * h; o.ro += o.dr * h; o.dp += ((a * .0085 - o.pi) * 95 - o.dp * 10) * h; o.pi += o.dp * h; o.hy *= exp(-dt * 8); o.vx = sin(o.h) * o.v; o.vz = cos(o.h) * o.v; }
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
