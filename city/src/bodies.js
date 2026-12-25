// People inside rooms: they sit down on a cushion or a chair bone by bone, turn the head to whoever comes in, wave and drink tea.
import * as THREE from 'three';
import { Figure } from './actors.js';
import { turn } from './plan.js';
const { sin, cos, PI, min, max, abs, atan2, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ease = u => u * u * (3 - 2 * u), part = (u, a, b) => ease(max(0, min(1, (u - a) / (b - a))));
export class Body {
  constructor(src, k = 1) {
    const f = this.f = new Figure(src, k); this.g = f.g; f.step(.01, 0); f.g.updateMatrixWorld(true); const w = n => f.b[n].getWorldPosition(V()); this.hip = w('Hips').y; this.q = this.hip / .93; this.leg = [w('LeftUpLeg').distanceTo(w('LeftLeg')), w('LeftLeg').distanceTo(w('LeftFoot'))]; this.back = w('neck').y - this.hip; this.top = w('Head').y; this.ank = w('LeftFoot').y; this.wide = abs(w('LeftUpLeg').x - w('RightUpLeg').x) / 2 || .1; this.arm = w('LeftArm').distanceTo(w('LeftForeArm')) + w('LeftForeArm').distanceTo(w('LeftHand'));
    Object.assign(this, { x: 0, y: 0, z: 0, a: 0, v: 0, u: 0, kind: '', h: 0, gy: 0, gp: 0, look: null, wv: 0, wa: 0, sip: -1, on: 1, r: k < .7 ? .2 : .25, t: Math.random() * 9 });
  }
  // the seat: kind 'cross' or 'seat', h its height; now: already sitting when the room opens
  place(x, z, a, y = 0) { Object.assign(this, { x, z, a, y }); return this; }
  sitOn(s, now) { this.kind = s.k; this.h = s.k === 'cross' ? 0 : s.y; this.keep = null; if (now) { this.place(s.x, s.z, s.a, s.k === 'cross' ? s.y : 0); this.u = 1; } return this; }
  head() { return this.f.b.Head.getWorldPosition(V()); }
  step(dt, v = 0) {
    const f = this.f, g = this.g; this.t += dt; this.v = v; g.position.set(this.x, this.y, this.z); g.rotation.y = this.a; g.visible = !!this.on; if (!this.on) return; f.step(dt, v); if (this.u > 0) this.bend(this.u); else this.keep = null; this.gaze(dt); if (this.wa > 0 || this.wv > .01) this.wave(dt); if (this.sip >= 0 && this.u >= 1) this.drink(dt);
  }
  // (the lowest bone of the back is Spine02, the one under the neck is Spine)
  // u: 0 standing, 1 sitting. The feet stay on the floor while the body goes down, the hands go to the knees
  bend(u) {
    const f = this.f, g = this.g, B = f.b, q = this.q, H = B.Hips; if (!H) return; const at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, g.rotation.y).add(g.position), dir = (x, y, z) => V(x, y, z).applyAxisAngle(UP, g.rotation.y), w = n => B[n].getWorldPosition(V()), low = this.kind === 'cross', e = ease(u), arc = sin(PI * min(1, u)), br = sin(this.t * 1.35) * .004; g.updateMatrixWorld(true);
    const n0 = w('neck'), hl = w('LeftHand'), hr = w('RightHand'), h0 = w('Hips'); this.keep ||= { l: w('LeftFoot'), r: w('RightFoot') }; const [th, sh] = this.leg, hy = low ? .165 * q : this.h - g.position.y + .085 * q, H1 = h0.clone().lerp(at(0, hy, 0), e).add(dir(0, 0, -.1 * q * arc)); const s = H1.clone(); H.parent.worldToLocal(s); H.position.copy(s); g.updateMatrixWorld(true);
    f.aim('Spine02', 'neck', n0.clone().lerp(low ? at(0, hy + this.back + br, .035 * q) : at(0, hy + this.back + br, -.05 * q), e).add(dir(0, -.05 * q * arc, .24 * q * arc)));
    let L, R, bl, br2; if (low) { const c = part(u, .5, 1), p = part(u, .5, 1); L = this.keep.l.clone().lerp(at(-.13 * q, .085 * q, .26 * q), c).add(V(0, sin(PI * c) * .07 * q, 0)); R = this.keep.r.clone().lerp(at(.15 * q, .1 * q, .33 * q), p).add(V(0, sin(PI * p) * .05 * q, 0)); bl = dir(c, .3, 1 - c * .45); br2 = dir(-c, .3, 1 - c * .45); }
    else { const drop = max(this.ank * .9, hy - .015 - sh * .97), fz = th * .97 + min(.07, sh * .16); L = this.keep.l.clone().lerp(at(this.wide * 1.05, drop, fz), e); R = this.keep.r.clone().lerp(at(-this.wide * 1.05, drop, fz + .02 * q), e); bl = dir(.06, .5, 1); br2 = dir(-.06, .5, 1); }
    f.reach('LeftUpLeg', 'LeftLeg', 'LeftFoot', L, bl); f.reach('RightUpLeg', 'RightLeg', 'RightFoot', R, br2); if (!low || u > .7) for (const [n, t, s] of [['LeftFoot', 'LeftToeBase', 1], ['RightFoot', 'RightToeBase', -1]]) if (B[t]) { const p = w(n), d = low ? dir(-s * .5, -.35, .2) : dir(s * .12, -.28, 1); if (!low || u > .92) f.aim(n, t, p.add(d)); }
    const k = part(u, .15, .9), a = low ? [.25, hy + .1 * q, .27] : [.125, hy + .1 * q, th / q * .72]; f.reach('LeftArm', 'LeftForeArm', 'LeftHand', hl.lerp(at(a[0] * q, a[1] + br, a[2] * q), k), dir(1, -.45, -.65)); f.reach('RightArm', 'RightForeArm', 'RightHand', hr.lerp(at(-a[0] * q, a[1] + br, a[2] * q), k), dir(-1, -.45, -.65));
  }
  spin(n, axis, ang) { const b = this.f.b[n]; if (!b || abs(ang) < 1e-4) return; b.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(axis, ang); qc.copy(qa).invert().multiply(qb).multiply(qa); b.quaternion.premultiply(qc).normalize(); b.updateWorldMatrix(false, true); }
  // the head follows a point; the shoulders help a little
  gaze(dt) { let y = 0, p = 0; if (this.look) { const h = this.head(), d = turn(atan2(this.look.x - h.x, this.look.z - h.z) - this.a); if (abs(d) < 2.35) { y = max(-1.15, min(1.15, d)); p = max(-.2, min(.32, atan2(this.look.y - h.y, hypot(this.look.x - h.x, this.look.z - h.z)))); } } const e = 1 - Math.exp(-dt * 5); this.gy += (y - this.gy) * e; this.gp += (p - this.gp) * e; if (abs(this.gy) + abs(this.gp) < .004) return; this.g.updateMatrixWorld(true); const side = V(cos(this.a + this.gy), 0, -sin(this.a + this.gy)); this.spin('Spine02', UP, this.gy * .22); this.spin('neck', UP, this.gy * .33); this.spin('Head', UP, this.gy * .45); this.spin('Head', side, -this.gp * .8); }
  // a hand raised to greet: for a few seconds
  hello(sec = 2.2, wait = 0) { this.wa = sec; this.wd = wait; }
  wave(dt) { if (this.wd > 0) { this.wd -= dt; return; } this.wa -= dt; const e = 1 - Math.exp(-dt * 7); this.wv += ((this.wa > 0 ? 1 : 0) - this.wv) * e; const g = this.g, q = this.q, at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, this.a).add(g.position), h = this.f.b.neck.getWorldPosition(V()), y = h.y - g.position.y, hr = this.f.b.RightHand.getWorldPosition(V()), to = at(-.36 * q + sin(this.t * 8.5) * .075 * q, y + .16 * q, .2 * q); this.f.reach('RightArm', 'RightForeArm', 'RightHand', hr.lerp(to, ease(this.wv)), V(-1, -.7, -.35).applyAxisAngle(UP, this.a)); }
  // a bowl of tea in the right hand: it rests over the knee and goes up to the mouth now and then
  drink(dt) { this.sip += dt; const T = 11, s = this.sip % T, k = part(s, T - 4.2, T - 3) * (1 - part(s, T - 1.3, T - .2)), g = this.g, q = this.q, at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, this.a).add(g.position), hd = this.head(), rest = at(-.13 * q, (this.kind === 'cross' ? .36 : this.h - g.position.y + .3) * (this.kind === 'cross' ? q : 1), .33 * q), up = hd.clone().add(V(-.045 * q, -.03 * q, .17 * q).applyAxisAngle(UP, this.a + this.gy * .6)), to = rest.lerp(up, k); this.f.reach('RightArm', 'RightForeArm', 'RightHand', to, V(-1, -.75, -.25).applyAxisAngle(UP, this.a)); if (this.cup) { const h = this.f.b.RightHand.getWorldPosition(V()), d = V(.025 * q, .02, .075 * q).applyAxisAngle(UP, this.a); this.cup.visible = true; this.cup.position.copy(h).add(d); this.cup.rotation.set(-k * .55, 0, 0); this.cup.rotation.y = this.a; } }
}
