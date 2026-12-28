// How a person really walks: the foot that carries the body stands still on the ground, the stride grows with the speed, the pelvis goes over the
// standing leg and turns with it, the shoulders turn against it. The recorded movement gives the pose, this gives the contact with the ground.
import * as THREE from 'three';
import { Figure, paceOf } from './actors.js';
const { min, max, abs, exp, hypot, sin } = Math, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), p = V(), w = V(), a = V(), bend = V(), q1 = Q(), q2 = Q(), q3 = Q(), Xa = new THREE.Vector3(1, 0, 0), Ya = new THREE.Vector3(0, 1, 0), Za = new THREE.Vector3(0, 0, 1);
// how fast the feet of the recordings go backwards under the body, metres a second at their own speed
export const OWN = { walk: .62, run: 3.5 };
// the stride: how much longer than recorded; the rest of the speed comes from quicker steps
export const stride = (k, v) => k === 'walk' ? max(.95, min(1.62, .72 + v * .54)) : max(.8, min(1.3, .55 + v * .13));
export const rate = (k, v) => v / (OWN[k] * stride(k, v));
paceOf(rate);
// turn a bone about an axis of the whole figure
Figure.prototype.twist = function (n, ax, r) { const b = this.b[n]; if (!b || abs(r) < 1e-4) return; q1.identity(); for (let o = b.parent; o && o !== this.g; o = o.parent) q1.premultiply(o.quaternion); q2.setFromAxisAngle(ax, r); q3.copy(q1).invert().multiply(q2).multiply(q1); b.quaternion.premultiply(q3).normalize(); };
Figure.prototype.gait = function (dt, v) {
  const M = this.mix, k = M.run > M.walk ? 'run' : 'walk', on = min(1, (M.walk + M.run) * 1.05), H = this.b.Hips, G = this.gt ||= { L: { off: V() }, R: { off: V() }, lv: 0, sw: 0, low: 9 }; G.lv += (v - G.lv) * (1 - exp(-dt * 5)); if (this.do || !H || !this.b.LeftFoot || on < .25 || v < .12) { G.L.lock = G.R.lock = null; G.L.off.set(0, 0, 0); G.R.off.set(0, 0, 0); G.sw *= .9; G.was = 0; return; }
  const g = this.g, s = g.scale.x, S = 1 + (stride(k, v) - 1) * on, run = k === 'run' ? 1 : 0; g.updateMatrixWorld(true);
  // where the recorded feet are, seen from the figure
  const F = [['L', 'LeftFoot', 'LeftUpLeg', 'LeftLeg'], ['R', 'RightFoot', 'RightUpLeg', 'RightLeg']]; let lo = 9; for (const [e, f] of F) { const o = G[e]; o.p = g.worldToLocal(this.b[f].getWorldPosition(o.p || V())); lo = min(lo, o.p.y); } G.low = min(lo, G.low + dt * .05); const h = G.low;
  const side = (G.L.p.y - G.R.p.y); G.sw += (max(-1, min(1, side * 14)) - G.sw) * (1 - exp(-dt * 11)); const dz = max(-1, min(1, (G.L.p.z - G.R.p.z) / .55));
  // pelvis over the standing leg, dropping a little for a long step; the swinging side falls and goes forward, chest and shoulders against it
  p.set(-G.sw * (run ? .012 : .026) * on, run ? -.012 : -(.004 + max(0, S - .9) * .075 * dz * dz), 0); H.getWorldPosition(w); g.worldToLocal(w).add(p); g.localToWorld(w); H.parent.worldToLocal(w); H.position.copy(w);
  this.twist('Hips', Ya, -dz * (run ? .1 : .085) * on); this.twist('Hips', Za, G.sw * (run ? .03 : .045) * on); this.twist('Spine01', Ya, dz * (run ? .2 : .15) * on); this.twist('Spine01', Za, -G.sw * .04 * on); this.twist('neck', Ya, -dz * .06 * on);
  const lean = max(-.14, min(.16, (v - G.lv) * .09 + (run ? .06 : .018))); this.twist('Spine', Xa, lean * on); g.updateMatrixWorld(true);
  for (const [e, f, u, l] of F) {
    const o = G[e], b = this.b[f], up = o.p.y - h, back = o.p.z < (o.z0 ?? o.p.z) - 1e-5, st = up < (run ? .03 : .022) && back; o.z0 = o.p.z; const zz = o.p.z * S, zl = zz > .4 ? .4 + (zz - .4) * .3 : zz < -.42 && !run ? -.42 + (zz + .42) * .4 : zz; b.getWorldQuaternion(q1); const keep = o.q ||= Q(); keep.copy(q1);
    w.set(o.p.x * .82, o.p.y, run ? zz : zl); g.localToWorld(w); const y = this.ground ? this.ground(w.x, w.z) - g.position.y : 0; w.y += y;
    if (st) { if (!o.lock) o.lock = V().copy(w).add(o.off); a.copy(o.lock); a.y = w.y; const d = hypot(a.x - w.x, a.z - w.z); if (d > (run ? .34 : .26) * s) { a.lerp(w, 1 - (run ? .34 : .26) * s / d); o.lock.copy(a); } o.off.copy(a).sub(w); } else { o.lock = null; o.off.multiplyScalar(exp(-dt * 13)); a.copy(w).add(o.off); }
    if (on < .98) { b.getWorldPosition(p); a.lerp(p, 1 - on); } bend.set(0, .12, 1).applyQuaternion(g.quaternion); this.reach(u, l, f, a, bend);
    // the sole keeps the direction it had, whatever the leg does
    b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(keep)).normalize();
    // a step: heel on the ground
    if (st && !o.st) this.onStep?.(a.x, a.z, v, e); o.st = st;
  }
};
