// Brings a body into a posture of the prayer (postures.js): the arms and legs find their places by themselves, whatever body it is. One body of every kind is counted, the others of the row copy it, so that full rows stay light for a phone.
import * as THREE from 'three';
const { sin, cos, max, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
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
export * from './postures.js';
