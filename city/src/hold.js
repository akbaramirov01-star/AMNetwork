// Things in the hands of people: somebody reaches for a thing, closes the fingers, carries it and puts it down (grips of hands.js),
// and a soft tube that hangs between two moving points.
import * as THREE from 'three';
import { gripOf, mixPose } from './hands.js';
import { POSES } from './hand.js';
import { lit } from './inside.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), soft = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, fn = p => typeof p === 'function' ? p : () => p;
// a place that belongs to the body b and moves with it: x to its left, y up, z forward, in metres of a grown person
export const before = (b, x = -.14, y = 1.02, z = .33) => () => V(x * b.q, y * b.q, z * b.q).applyAxisAngle(UP, b.a).add(V(b.x, b.y, b.z));
export class Hold {
  // grip: a name of grips.js, thing: stands at the zero point of its own space like a cup, at: where it is; o.turn(): how it is turned, o.elbow: where the elbow points
  constructor(b, grip, thing, at, o = {}) { Object.assign(this, { b, g: gripOf(grip), thing, o, u: 0, held: 0, k: 1 }); this.A = this.B = fn(at); b.job = () => this.step(); }
  to(p) { const q = this.point(); this.A = this.pin || (() => q); this.B = this.pin = fn(p); this.k = 0; }
  point() { const e = soft(this.k), p = this.A().clone().lerp(this.B(), e); p.y += (this.o.arc || 0) * Math.sin(Math.PI * e); return p; }
  turn() { return this.o.turn ? this.o.turn() : new THREE.Quaternion().setFromAxisAngle(UP, this.b.a); }
  step() {
    const b = this.b, s = b.hs, q = this.turn(), P = this.point(), off = this.g.p.clone().multiplyScalar(s).applyQuaternion(q), W = P.clone().add(off), u = this.u, R = b.rest0(0), c = Math.cos(b.a), n = Math.sin(b.a), dir = (x, y, z) => V(x * c + z * n, y, z * c - x * n), e = soft(u / .72), shut = soft((u - .66) / .34), open = mixPose(this.g.a, POSES.open, .55), p = R.p.clone().lerp(W, e); p.addScaledVector(off.clone().normalize(), .035 * s * Math.sin(Math.PI * Math.min(1, u / .9)));
    b.f.reach('RightArm', 'RightForeArm', 'RightHand', p, dir(...(this.o.elbow || [-.75, -.85, -.12]))); const real = b.f.b.RightHand.getWorldPosition(V()); if (this.held && this.thing) { this.thing.position.copy(P).add(real.clone().sub(p)); this.thing.quaternion.copy(q); } return { p: real, q: R.q.clone().slerp(q.multiply(this.g.q), e), a: mixPose(mixPose(R.a, open, soft(u / .6)), this.g.a, shut) };
  }
  drop() { if (this.b.job) this.b.job = null; }
}
// a soft tube: R the room, from A (it leaves along a) to B (it arrives along b)
export class Cord {
  constructor(R, c = 0x23292c, r = .0045, n = 20, m = 7) { const g = this.g = new THREE.BufferGeometry(), I = [], N = (n + 1) * m; Object.assign(this, { r, n, m, P: new Float32Array(N * 3), Q: new Float32Array(N * 3) }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } g.setIndex(I).setAttribute('position', new THREE.BufferAttribute(this.P, 3)).setAttribute('normal', new THREE.BufferAttribute(this.Q, 3)); const L = new Float32Array(N * 4), o = [0, 0, 0, 0]; for (let i = 0; i < N; i++) L.set([.12, .2, .2, .05], i * 4); this.L = L; g.setAttribute('aL', new THREE.BufferAttribute(L, 4)); this.room = R; this.o = o; const M = this.mesh = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ color: c, roughness: .45 }), R.U)); M.frustumCulled = false; M.castShadow = false; M.receiveShadow = true; R.meshes.push(M); R.scene.add(M); }
  set(A, a, B, b, sag = .1) { const { n, m, r, P, Q, room, o } = this, C1 = A.clone().add(a), C2 = B.clone().add(b), at = t => { const s = 1 - t, p = A.clone().multiplyScalar(s * s * s).addScaledVector(C1, 3 * s * s * t).addScaledVector(C2, 3 * s * t * t).addScaledVector(B, t * t * t); p.y -= sag * Math.sin(Math.PI * t); return p; }; let up = V(.3, 1, .2).normalize(); for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), d = at(Math.min(1, t + .02)).sub(at(Math.max(0, t - .02))).normalize(), x = up.clone().addScaledVector(d, -up.dot(d)).normalize(), y = d.clone().cross(x); up = x; for (let j = 0; j < m; j++) { const w = j / m * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), e = (i * m + j) * 3; for (let k = 0; k < 3; k++) { const v = x.getComponent(k) * c + y.getComponent(k) * s; Q[e + k] = v; P[e + k] = p.getComponent(k) + v * r; } } } const mid = at(.5); room.L.look(mid.x, mid.y, mid.z, 0, .7, .7, o); for (let i = 0; i < this.L.length; i++) this.L[i] = o[i & 3]; for (const k of ['position', 'normal', 'aL']) this.g.attributes[k].needsUpdate = true; }
  show(on) { this.mesh.visible = !!on; }
}
