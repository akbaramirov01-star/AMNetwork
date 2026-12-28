// The hero at work in the open air: the same body as in the rooms (bodies.js) with real hands, but it bends, kneels, lifts and turns. A stance is a few numbers in the measure
// of a grown person; the body goes softly from one to the next while the feet stay where they stand.
import * as THREE from 'three';
import { Body } from './bodies.js';
import { Hands, handSkin, about } from './hands.js';
import { person } from './actors.js';
const { sin, cos, PI, min, max } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), soft = u => { u = max(0, min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
// hip: where the hips are; lean: how far the back bends forward, side: to the left; turn: of the chest to the left; l, r: ankles [x, y, z, how the toes point down]; kl, kr: where the knees look
export const STAND = { hip: [0, .93, 0], lean: .03, side: 0, turn: 0, l: [.1, 0, .03, 0], r: [-.1, 0, -.03, 0], kl: [.12, .1, 1], kr: [-.12, .1, 1] };
const NUM = (a, b, u) => a + (b - a) * u, mix = (a, b, u) => { const o = {}; for (const k in STAND) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => NUM(v, b[k][i], u)) : NUM(a[k], b[k], u); return o; };
const V0 = V();
export class Puppet extends Body {
  // a new body of the hero for one work; the old one stays hidden meanwhile
  static async make(scene, name, k, high) {
    const [src, skin] = await Promise.all([person(name), handSkin()]), b = new Puppet(src, k); scene.add(b.g); let mesh; b.f.o.traverse(m => { if (m.isSkinnedMesh) mesh = m; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); const K = about(mesh), h = new Hands(skin, new THREE.MeshStandardMaterial({ color: K.skin.clone().multiplyScalar(1.12), vertexColors: true, roughness: .6, envMapIntensity: .55 }), K.cut.userData.cloth ? .82 : 1);
    h.mesh.castShadow = h.mesh.receiveShadow = true; scene.add(h.mesh); b.scene = scene; b.give(h, K, mesh, /woman|atlas|girl|[a-z]f$/.test(name)); b.s0 = b.s1 = b.now = STAND; b.su = 1; b.sT = 1; b.w = 0; b.gy0 = 0; return b;
  }
  // goes to another stance in sec seconds; arc: the hips dip or rise on the way
  to(s, sec = .8) { this.s0 = this.now; this.s1 = { ...STAND, ...s }; this.su = sec > 0 ? 0 : 1; this.sT = sec || 1; if (!sec) this.now = this.s1; return this; }
  at(x, y, z) { const q = this.q; return V(x * q, y * q, z * q).applyAxisAngle(UP, this.a).add(this.g.position); }
  dir(x, y, z) { return V(x, y, z).applyAxisAngle(UP, this.a); }
  // a point of the world in the space of the hero
  mine(p) { return p.clone().sub(this.g.position).applyAxisAngle(UP, -this.a).multiplyScalar(1 / this.q); }
  step(dt, v = 0) {
    const f = this.f, g = this.g, q = this.q; this.t += dt; if (this.su < 1) this.su = min(1, this.su + dt / this.sT); this.now = mix(this.s0, this.s1, soft(this.su)); this.w += ((v > .15 ? 0 : 1) - this.w) * (1 - Math.exp(-dt * 7)); g.position.set(this.x, this.y, this.z); g.rotation.y = this.a; f.step(dt, v); this.follow(dt); if (this.w > .01) this.stance(this.now, this.w); this.gaze(dt); this.show(1); this.palms(dt); void q;
  }
  // the back and the hips follow the hands when the arms alone are too short: the error of the reach is worked off softly
  follow(dt) { const E = this.arms?.err, P = this.pl ||= V(); if (!E || dt <= 0) return; const a = E[0].lengthSq() > E[1].lengthSq() ? E[0] : E[1], l = a.length(); if (l > .004) P.addScaledVector(a, min(1, dt * 9)); else P.multiplyScalar(Math.exp(-dt * .9)); const R = .36 * this.q, h = Math.hypot(P.x, P.z); if (h > R) { P.x *= R / h; P.z *= R / h; } P.y = max(-.34 * this.q, min(.04 * this.q, P.y)); (this.pls ||= V()).lerp(P, 1 - Math.exp(-dt * 12)); }
  stance(s, e) {
    const f = this.f, g = this.g, B = f.b, q = this.q, br = sin(this.t * 1.5) * .004, w = n => B[n].getWorldPosition(V()); g.updateMatrixWorld(true); const h0 = w('Hips'), n0 = w('neck'), l0 = w('LeftFoot'), r0 = w('RightFoot'), hl = w('LeftHand'), hr = w('RightHand'), back = this.back / q;
    const h = h0.lerp(this.at(s.hip[0], s.hip[1], s.hip[2]), e), pl = this.pls, p = pl ? h.addScaledVector(pl, .45 * e).clone() : h.clone(); B.Hips.parent.worldToLocal(p); B.Hips.position.copy(p); g.updateMatrixWorld(true); const c = cos(s.lean); f.aim('Spine02', 'neck', n0.lerp(this.at(s.hip[0] + sin(s.side) * back * c, s.hip[1] + c * cos(s.side) * back + br, s.hip[2] + sin(s.lean) * back).add(pl || V0), e)); if (s.turn) this.spin('Spine02', UP, s.turn * e * .62), this.spin('Spine', UP, s.turn * e * .38);
    const an = this.ank / q; for (const [n, a, k, o, sd] of [['Left', s.l, s.kl, l0, 1], ['Right', s.r, s.kr, r0, -1]]) { const to = o.lerp(this.at(a[0], a[1] + an, a[2]), e); f.reach(n + 'UpLeg', n + 'Leg', n + 'Foot', to, this.dir(...k)); if (B[n + 'ToeBase']) { const t = a[3], P = w(n + 'Foot'); f.aim(n + 'Foot', n + 'ToeBase', P.add(this.dir(sd * .12 * cos(t), -.42 - sin(t) * 1.6, max(.05, cos(t))))); } }
    // the arms hang down from the shoulders; the work of the hands (arms.js) comes after this
    this.g.updateMatrixWorld(true); for (const [n, sd] of [['Left', 1], ['Right', -1]]) { const S = w(n + 'Arm'), to = S.clone().addScaledVector(UP, -this.arm * .93).add(this.dir(sd * .05 * q, 0, .06 * q)); f.reach(n + 'Arm', n + 'ForeArm', n + 'Hand', (n === 'Left' ? hl : hr).lerp(to, e), this.dir(sd * .5, -.2, -.8)); }
  }
  drop() { this.scene.remove(this.g, this.hands.mesh); this.hands.mesh.material.dispose(); this.hands.mesh.skeleton.dispose?.(); this.f.o.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose?.(); }); }
}
export { V, UP, PI, soft };
