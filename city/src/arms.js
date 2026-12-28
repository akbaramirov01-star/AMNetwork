// Both arms of somebody who works with his hands: every hand is led softly from one posture to the next. A posture is a function that tells at this moment
// { w: place of the wrist, y: where the back of the hand looks, z: where the fingers point, a: angles of the fingers, e: where the elbow goes }; null is the hand at rest.
// It works for a Body in a room and for the hero on the street (puppet.js): both have reach(), rest0() and a direction.
import * as THREE from 'three';
import { mixPose, quat } from './hands.js';
import { finger, FINGERS } from './hand.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIDE = ['Right', 'Left'], soft = u => { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
export const turned = (y, z) => { const Z = z.clone().normalize(), Y = y.clone().addScaledVector(Z, -y.dot(Z)).normalize(); return quat([Y.clone().cross(Z), Y, Z].map(e => e.toArray())); };
// the middle of the pad of finger i in the space of the hand (a right one)
export function pad(i, a) { const { P, Q } = finger(i, a), r = FINGERS[i].r[3], y = Q[2][1]; return P[3].map((v, k) => v - y[k] * r); }
export class Arms {
  constructor(b) { this.b = b; this.H = [0, 1].map(() => ({ f: null, g: null, u: 1, T: 1, arc: 0 })); this.busy = [0, 0]; this.first = null; b.job = dt => this.step(0, dt); b.jobL = dt => { this.first?.(dt); return this.step(1, dt); }; }
  // side 0 the right hand, 1 the left one; sec: how long the way takes, arc: how high it goes over it
  go(side, f, sec = .55, arc = 0) { const h = this.H[side]; h.g = h.u >= 1 ? h.f : this.still(side); h.g0 = h.u >= 1 ? 1 : 1; h.f = f; h.u = sec > 0 ? 0 : 1; h.T = sec || 1; h.arc = arc; h.e0 = h.e1; return this; }
  // where the hand is now, kept in the space of the body
  still(side) { const h = this.H[side], b = this.b; if (!h.p) return null; const i = new THREE.Quaternion().setFromAxisAngle(V(0, 1), -b.a), p = h.p.clone().sub(V(b.x, b.y, b.z)).applyQuaternion(i), q = i.clone().multiply(h.q), a = h.a; return () => { const r = new THREE.Quaternion().setFromAxisAngle(V(0, 1), b.a); return { w: p.clone().applyQuaternion(r).add(V(b.x, b.y, b.z)), q: r.multiply(q), a }; }; }
  get moving() { return this.H[0].u < 1 || this.H[1].u < 1; }
  now() { for (const h of this.H) h.u = 1; }
  pose(f, side, dt) { if (!f) { const R = this.b.rest0(side); return { w: R.p.clone(), q: R.q.clone(), a: R.a, rest: 1 }; } const o = f(dt); return { w: o.w, q: o.q || turned(o.y, o.z), a: o.a, e: o.e }; }
  step(side, dt) {
    const h = this.H[side], b = this.b, S = SIDE[side]; if (dt > 0) h.u = Math.min(1, h.u + dt / h.T); if (!h.f && h.u >= 1) { h.p = h.g = null; if (this.err) this.err[side].set(0, 0, 0); return side ? b.rest0(1) : null; } const B = this.pose(h.f, side, dt); let W = B.w, Q = B.q, A = B.a, E = B.e; if (h.u < 1) { const F = this.pose(h.g, side, dt), e = soft(h.u); W = F.w.clone().lerp(B.w, e); W.y += h.arc * Math.sin(Math.PI * e); Q = F.q.clone().slerp(B.q, e); A = mixPose(F.a, B.a, e); const a = F.e || b.elbow?.(side) || V(side ? .75 : -.75, -.85, -.12), c = B.e || b.elbow?.(side) || V(side ? .75 : -.75, -.85, -.12); E = a.clone().lerp(c, e); }
    E ||= b.elbow?.(side) || V(side ? .75 : -.75, -.85, -.12); const c = Math.cos(b.a), n = Math.sin(b.a), d = V(E.x * c + E.z * n, E.y, E.z * c - E.x * n); b.f.reach(S + 'Arm', S + 'ForeArm', S + 'Hand', W, d); const real = b.f.b[S + 'Hand'].getWorldPosition(V()); h.p = real.clone(); h.q = Q.clone(); h.a = A; (this.off ||= [0, 0])[side] = real.distanceTo(W); (this.err ||= [V(), V()])[side].subVectors(W, real); if (h.u < 1) this.err[side].multiplyScalar(h.f ? h.u : 0); this.miss = Math.max((this.miss || 0) * .9, real.distanceTo(W)); return { p: real, q: Q, a: A };
  }
  drop() { this.b.job = this.b.jobL = null; }
}
export { soft as smooth, V };
