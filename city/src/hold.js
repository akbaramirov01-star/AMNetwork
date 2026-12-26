// Things in the hands of people: somebody reaches for a thing, closes the fingers, carries it and puts it down (grips of hands.js),
// and a soft tube that hangs between two moving points.
import * as THREE from 'three';
import { gripOf, mixPose, quat } from './hands.js';
import { POSES } from './hand.js';
import { lit } from './inside.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), soft = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, fn = p => typeof p === 'function' ? p : () => p;
// a place that belongs to the body b and moves with it: x to its left, y up, z forward, in metres of a grown person
export const before = (b, x = -.14, y = 1.02, z = .33) => () => V(x * b.q, y * b.q, z * b.q).applyAxisAngle(UP, b.a).add(V(b.x, b.y, b.z));
// the same grip for the left hand: everything seen in a mirror
const left = g => g.left ||= (() => { const [X, Y, Z] = [V(1), V(0, 1), V(0, 0, 1)].map(v => v.applyQuaternion(g.q)); return { p: V(-g.p.x, g.p.y, g.p.z), q: quat([[X.x, -X.y, -X.z], [-Y.x, Y.y, Y.z], [-Z.x, Z.y, Z.z]]), a: g.a }; })();
const SIDE = ['Right', 'Left'], put = (b, side, f) => { if (side) b.jobL = f; else b.job = f; };
// a hand that is led: f(dt) gives { w: place of the wrist, y: where the back of the hand looks, z: where the fingers point, e: where the elbow goes }; o.thing hangs in the grip
export class Lead {
  constructor(b, side, f, o = {}) { const g = o.grip && gripOf(o.grip); Object.assign(this, { b, side, f, o, g: g && (side ? left(g) : g), u: o.u ?? 1 }); put(b, side, dt => this.step(dt)); }
  step(dt) {
    const { b, side, g } = this, s = b.hs, S = SIDE[side], o = this.f(dt), z = o.z.clone().normalize(), y = o.y.clone().addScaledVector(z, -o.y.dot(z)).normalize(), Q = quat([y.clone().cross(z), y, z].map(e => e.toArray())), R = b.rest0(side), e = soft(this.u), p = R.p.clone().lerp(o.w, e), c = Math.cos(b.a), n = Math.sin(b.a), E = o.e || V(side ? .7 : -.7, -.8, -.2); b.f.reach(S + 'Arm', S + 'ForeArm', S + 'Hand', p, V(E.x * c + E.z * n, E.y, E.z * c - E.x * n)); const real = b.f.b[S + 'Hand'].getWorldPosition(V()), q = R.q.clone().slerp(Q, e);
    if (this.o.thing && g) { const t = q.clone().multiply(g.q.clone().invert()); this.o.thing.quaternion.copy(t); this.o.thing.position.copy(real).sub(g.p.clone().multiplyScalar(s).applyQuaternion(t)); } return { p: real, q, a: mixPose(R.a, this.o.fingers ? this.o.fingers(dt) : g ? g.a : POSES[this.o.pose || 'flat'], e) };
  }
  drop() { put(this.b, this.side, null); }
}
export class Hold {
  // grip: a name of grips.js, thing: stands at the zero point of its own space like a cup, at: where it is; o.turn(): how it is turned, o.elbow: where the elbow points
  constructor(b, grip, thing, at, o = {}) { const g = gripOf(grip), side = o.side ? 1 : 0; Object.assign(this, { b, g: side ? left(g) : g, thing, o, side, u: 0, held: 0, k: 1 }); this.A = this.B = fn(at); put(b, side, () => this.step()); }
  to(p) { const q = this.point(); this.A = this.pin || (() => q); this.B = this.pin = fn(p); this.k = 0; }
  point() { const e = soft(this.k), p = this.A().clone().lerp(this.B(), e); p.y += (this.o.arc || 0) * Math.sin(Math.PI * e); return p; }
  // o.axis(): where the upper end of a long thing points
  turn() { if (this.o.axis) { const Y = this.o.axis().clone().normalize(), Z = V(Math.sin(this.b.a), 0, Math.cos(this.b.a)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); return quat([Y.clone().cross(Z), Y, Z].map(e => e.toArray())); } return this.o.turn ? this.o.turn() : new THREE.Quaternion().setFromAxisAngle(UP, this.b.a); }
  step() {
    const b = this.b, s = b.hs, q = this.turn(), P = this.point(), off = this.g.p.clone().multiplyScalar(s).applyQuaternion(q), W = P.clone().add(off), u = this.u, S = SIDE[this.side], R = b.rest0(this.side), c = Math.cos(b.a), n = Math.sin(b.a), dir = (x, y, z) => V(x * c + z * n, y, z * c - x * n), e = soft(u / .72), shut = soft((u - .66) / .34), open = mixPose(this.g.a, POSES.open, .55), p = R.p.clone().lerp(W, e); p.addScaledVector(off.clone().normalize(), .035 * s * Math.sin(Math.PI * Math.min(1, u / .9)));
    b.f.reach(S + 'Arm', S + 'ForeArm', S + 'Hand', p, dir(...(this.o.elbow || [this.side ? .75 : -.75, -.85, -.12]))); const real = b.f.b[S + 'Hand'].getWorldPosition(V()); if (this.held && this.thing) { this.thing.position.copy(P).add(real.clone().sub(p)); this.thing.quaternion.copy(q); } return { p: real, q: R.q.clone().slerp(q.multiply(this.g.q), e), a: mixPose(mixPose(R.a, open, soft(u / .6)), this.g.a, shut) };
  }
  drop() { put(this.b, this.side, null); }
}
// a soft tube: R the room, from A (it leaves along a) to B (it arrives along b)
export class Cord {
  constructor(R, c = 0x23292c, r = .0045, n = 20, m = 7) { const g = this.g = new THREE.BufferGeometry(), I = [], N = (n + 1) * m; Object.assign(this, { r, n, m, P: new Float32Array(N * 3), Q: new Float32Array(N * 3) }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } g.setIndex(I).setAttribute('position', new THREE.BufferAttribute(this.P, 3)).setAttribute('normal', new THREE.BufferAttribute(this.Q, 3)); const L = new Float32Array(N * 4), o = [0, 0, 0, 0]; for (let i = 0; i < N; i++) L.set([.12, .2, .2, .05], i * 4); this.L = L; g.setAttribute('aL', new THREE.BufferAttribute(L, 4)); this.room = R; this.o = o; const M = this.mesh = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ color: c, roughness: .45 }), R.U)); M.frustumCulled = false; M.castShadow = false; M.receiveShadow = true; R.meshes.push(M); R.scene.add(M); }
  set(A, a, B, b, sag = .1) { const { n, m, r, P, Q, room, o } = this, C1 = A.clone().add(a), C2 = B.clone().add(b), at = t => { const s = 1 - t, p = A.clone().multiplyScalar(s * s * s).addScaledVector(C1, 3 * s * s * t).addScaledVector(C2, 3 * s * t * t).addScaledVector(B, t * t * t); p.y -= sag * Math.sin(Math.PI * t); return p; }; let up = V(.3, 1, .2).normalize(); for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), d = at(Math.min(1, t + .02)).sub(at(Math.max(0, t - .02))).normalize(), x = up.clone().addScaledVector(d, -up.dot(d)).normalize(), y = d.clone().cross(x); up = x; for (let j = 0; j < m; j++) { const w = j / m * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), e = (i * m + j) * 3; for (let k = 0; k < 3; k++) { const v = x.getComponent(k) * c + y.getComponent(k) * s; Q[e + k] = v; P[e + k] = p.getComponent(k) + v * r; } } } const mid = at(.5); room.L.look(mid.x, mid.y, mid.z, 0, .7, .7, o); for (let i = 0; i < this.L.length; i++) this.L[i] = o[i & 3]; for (const k of ['position', 'normal', 'aL']) this.g.attributes[k].needsUpdate = true; }
  show(on) { this.mesh.visible = !!on; }
}
