// The movements of the prayer in the congregation, calm and exact: standing, bowing, prostration, sitting, the greeting to both sides.
// Every posture is a list of numbers, a movement is the way between two of them; arms and legs find their places by themselves, whatever
// body it is. One body of every kind is counted, the others of the row copy it, so that full rows stay light for a phone.
import * as THREE from 'three';
const { sin, cos, max, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ease = u => u * u * u * (u * (u * 6 - 15) + 10), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
// lengths in metres of a grown man, they grow and shrink with the legs of the body. y, z: hips over the floor and before the feet; tilt: the pelvis,
// back: the spine, neck: the head, turn: to the left or right; h: wrists to the side, up, forward; fold: hands laid on each other; flat: palms down;
// e: where the elbows point; kneel: the knees are on the floor and the shins lie behind them; toe: left foot laid down; open: knees apart
const S = { y: .95, z: 0, tilt: 0, back: .03, neck: .3, turn: 0, hx: .23, hy: .8, hz: .03, fold: 0, flat: 0, ex: .45, ey: -.3, ez: -1, fx: .1, kneel: 0, toe: 0, open: .1 };
export const POSE = {
  stand: { ...S, hx: .075, hy: 1.1, hz: .19, fold: 1, ex: 1, ey: -.6, ez: -.4 },
  rise: { ...S, neck: .16 },
  raise: { ...S, neck: .08, hx: .255, hy: 1.5, hz: .02, ex: .9, ey: -1, ez: -.1 },
  bow: { ...S, y: .935, z: -.11, tilt: 1.27, back: .28, neck: .22, hx: .135, hy: .545, hz: .035, ex: 1, ey: .1, ez: -.25 },
  down: { ...S, y: .5, z: .43, tilt: 1.86, back: .36, neck: .2, hx: .23, hy: .04, hz: .86, flat: 1, ex: 1, ey: .8, ez: -.5, kneel: 1, open: .22 },
  sit: { ...S, y: .235, z: .115, tilt: .03, back: .1, neck: .3, hx: .125, hy: .262, hz: .34, flat: .75, ex: .9, ey: -.2, ez: -.9, kneel: 1, toe: 1, open: .3 },
};
const KEYS = Object.keys(S); POSE.right = { ...POSE.sit, turn: -1.1, neck: .12 }; POSE.left = { ...POSE.sit, turn: 1.1, neck: .12 };
// a prayer as a list of [posture, seconds to come into it, seconds in it]
const START = [['raise', .9, .3], ['stand', .8, 3.4]], ONE = [['bow', 1.35, 2.2], ['rise', 1.15, .9], ['down', 1.75, 2.6]], TWO = [['sit', 1.15, 1.1], ['down', 1.05, 2.1]], END = [['sit', 1.15, 3], ['right', .75, .85], ['left', 1.05, .85], ['sit', .7, .8]];
export const PRAYER = { first: [...START, ...ONE], last: [['down', 0, 1.2], ...END], friday: [...START, ...ONE, ...TWO, ['stand', 1.9, 2.3], ['bow', 1.25, 1.7], ['rise', 1.05, .7], ['down', 1.6, 1.8], ['sit', 1.05, .8], ['down', .95, 1.5], ...END] };
export const length = L => L.reduce((s, p) => s + p[1] + p[2], 0);
// the numbers of the posture after t seconds; from: the posture before the first movement
export function posture(L, t, from = 'rise', out = {}) { let a = from; for (const [p, go, stay] of L) { if (t < go) return mix(POSE[a], POSE[p], ease(max(0, t) / go), out); if ((t -= go) < stay) return mix(POSE[p], POSE[p], 0, out); t -= stay; a = p; } return mix(POSE[a], POSE[a], 0, out); }
export const mix = (a, b, u, o = {}) => { for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * u; return o; };
// what is measured once on every body: thigh, shin, ankle, how far the joints of the legs hang under the pelvis, the feet on the floor
function sizes(b) { const f = b.f, B = f.b, w = k => B[k].getWorldPosition(V()); b.g.position.set(0, 0, 0); b.g.rotation.y = 0; f.step(0, 0); b.g.updateMatrixWorld(true); const h = w('Hips'), u = w('LeftUpLeg'), k = w('LeftLeg'), a = w('LeftFoot'), th = u.distanceTo(k), sh = k.distanceTo(a), hj = h.y - u.y, y1 = a.y + th + sh + hj, foot = n => { const d = w(n + 'ToeBase').sub(w(n + 'Foot')); return V(0, d.y, Math.hypot(d.x, d.z)).normalize(); }; return { th, sh, hj, ank: a.y, y1, q: y1 / .95, toe: foot('Left') }; }
// ——— brings a body into a posture
export function pose(b, d, dt = .05) {
  const f = b.f, B = f.b, g = b.g, H = B.Hips; if (!H) return; const M = b.sz ||= sizes(b), q = M.q, c = cos(b.a), n = sin(b.a), at = (x, y, z) => V((x * c + z * n) * q + b.x, y * q + b.y, (z * c - x * n) * q + b.z), dir = (x, y, z) => V(x * c + z * n, y, z * c - x * n), side = V(c, 0, -n), w = k => B[k].getWorldPosition(V()), fz = p => ((p.x - b.x) * n + (p.z - b.z) * c);
  g.position.set(b.x, b.y, b.z); g.rotation.y = b.a; g.visible = !!b.on; b.t += dt; f.step(dt, 0); g.updateMatrixWorld(true); const br = sin(b.t * 1.25) * .003, h = at(0, d.y - (1 - d.kneel) * .004, d.z); H.parent.worldToLocal(h); H.position.copy(h); g.updateMatrixWorld(true);
  b.spin('Hips', side, d.tilt); b.spin('Spine02', side, d.back * .36); b.spin('Spine01', side, d.back * .34); b.spin('Spine', side, d.back * .3 + br * 3); b.spin('neck', side, d.neck * .5); b.spin('Head', side, d.neck * .5); if (d.turn) { b.spin('neck', UP, d.turn * .4); b.spin('Head', UP, d.turn * .6); }
  for (const [k, s] of [['Left', 1], ['Right', -1]]) {
    // the leg: standing on the floor, or the knee on the floor and the shin behind it
    const F = k + 'Foot', T = k + 'ToeBase', e = d.kneel, u = w(k + 'UpLeg'), stand = at(s * d.fx, 0, 0).setY(b.y + M.ank); let to = stand; if (e > .001) { const yk = .062 * q, yu = u.y - b.y, zk = fz(u) + sqrt(max(.0004, M.th * M.th - (yu - yk) ** 2)), ya = (.1 - .035 * (s > 0 ? d.toe : 0)) * q, za = zk - sqrt(max(.0004, M.sh * M.sh - (yk - ya) ** 2)); to = stand.lerp(at(s * (d.fx - .015 * d.toe), ya / q, za / q), e); }
    f.reach(k + 'UpLeg', k + 'Leg', F, to, dir(s * d.open, .02 - e * .1, 1)); if (B[T]) { const l = e * (s > 0 ? d.toe : 0), r = e - l, t = M.toe, v = dir(s * .16, t.y, t.z).multiplyScalar(1 - e).add(dir(0, -1, .1).multiplyScalar(r)).add(dir(-.35, -.2, -1).multiplyScalar(l)); f.aim(F, T, w(F).add(v)); }
    f.reach(k + 'Arm', k + 'ForeArm', k + 'Hand', at(s * d.hx, d.hy + (d.fold * (s < 0 ? .012 : 0) + br) * (1 - e), d.hz + d.fold * (s < 0 ? .028 : 0)), dir(s * d.ex, d.ey, d.ez)); if (d.fold > .01) b.spin(k + 'Hand', UP, -s * .85 * d.fold);
    if (d.flat > .01) { const p = w(k + 'ForeArm'), o = w(k + 'Hand').sub(p).normalize(), v = dir(s * -.05, d.tilt > 1 ? -.02 : -.18, 1).normalize(); qa.setFromUnitVectors(o, v); qb.identity().slerp(qa, d.flat); const bn = B[k + 'Hand']; bn.parent.getWorldQuaternion(qc); bn.quaternion.premultiply(qc.clone().invert().multiply(qb).multiply(qc)).normalize(); bn.updateWorldMatrix(false, true); }
  }
}
// ——— a body that does what another one of the same kind does
const NAMES = new WeakMap(); export function follow(b, m) { let L = NAMES.get(b); if (!L) NAMES.set(b, L = Object.keys(b.f.b).filter(k => m.f.b[k]).map(k => [b.f.b[k], m.f.b[k]])); for (const [x, y] of L) x.quaternion.copy(y.quaternion); b.f.b.Hips.position.copy(m.f.b.Hips.position); const g = b.g; g.position.set(b.x, b.y, b.z); g.rotation.y = b.a; g.visible = !!b.on; }
export { ease };
