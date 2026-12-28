// Reading at home, from the bookcase to the last page: the right hand takes the chosen book off the shelf, the hero walks to the armchair, sits down, opens it with both
// hands and turns the first sheet; then the same book opens large on the screen (reader.js). Afterwards everything goes back the same way. Nothing is given here: the
// one who called (deeds.js) gives the knowledge at the very end, by the pages that were really read.
import * as THREE from 'three';
import { Book3 } from './book3d.js';
import { Arms } from './arms.js';
import { lookOf, soft } from './books.js';
import { nameOf } from './in_read.js';
const { sin, cos, PI, min, max, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Q = () => new THREE.Quaternion(), portrait = () => innerHeight > innerWidth;
// what is printed on the sides of the book: the title, the pages of the text, a small drawing at the end when a side is left
export const sides = (id, tx, name) => { const P = (tx?.p || []).map((q, i) => { const m = /^# (.+)\n?/.exec(q); return { head: name, h: m ? m[1] : '', t: m ? q.slice(m[0].length) : q, n: i + 1 }; }), S = [{ title: 1, head: name, id }, ...P]; return S; };
export class Reading {
  constructor(v, id) { const { room: R, b } = v, l = v.life.lang(), name = nameOf(id, R.lib.tx, (k, q) => v.t(k, q)); Object.assign(this, { v, R, b, id, name, slot: R.lib.at[id], S: sides(id, R.lib.tx?.[id], name) }); const B = this.B = new Book3(R, id, this.S, name, l, R.high); B.hk = b.hs; B.open = 0; this.m = B.m; this.arms = new Arms(b); this.f = this.shelf(); this.u = 1; this.arms.first = dt => this.step(dt); this.slot.g.visible = false; }
  // ——— where the book is: every place is a function { p: its fold, y: where its face looks, z: its head }
  shelf(out = 0) { const s = this.slot, w = this.B.w, o = V(0, 0, -1), x = o.clone().multiplyScalar(this.m), y = V(0, 1, 0).cross(x), F = this.side(); return () => { const p = s.p.clone().add(V(0, s.h / 2, 0)).addScaledVector(o, s.d / 2 + out).addScaledVector(y, -F); return { p, y, z: UP.clone().addScaledVector(o, out > .02 ? .16 : 0).normalize() }; }; }
  // the fold of the closed book is not in the middle of its thickness
  side() { const B = this.B, P0 = B.T - .0052, q = B.prog; return (P0 * q - P0 * (1 - q)) / 2; }
  // in the right hand of a hanging arm: the book swings with the step
  hang() { const h = this.B.inHand(-1, 2, HANG); return () => { const r = this.b.rest0(0), q = r.q.clone().multiply(h.q); return { p: h.p.clone().applyQuaternion(r.q).add(r.p), q }; }; }
  // before the chest of the hero: x to the left, y below the neck, z forward, tilt: how steep the page stands
  chest(x, y, z, look = 1) { return () => { const b = this.b, w = 1 / b.q - 1, p = b.chest(x, y - w * .1, z + w * .17) /* a book does not shrink with a child: it is held further from the body */, e = b.f.b.Head.getWorldPosition(V()).add(V(sin(b.a) * .07, .05, cos(b.a) * .07).multiplyScalar(b.q)), n = e.sub(p).normalize(), f = V(sin(b.a), 0, cos(b.a)); n.lerp(UP, 1 - look).normalize(); return { p, y: n, z: f.addScaledVector(n, -f.dot(n)).normalize() }; }; }
  // still upright with its back to the hero, the cover turned a little to his eyes
  glance() { const m = this.m; return () => { const b = this.b, p = b.chest(-.13, .14, .4), a = b.a + (m > 0 ? -.34 : .34), x = V(-sin(a), 0, -cos(a)).multiplyScalar(m), z = V(sin(b.a) * .22, 1, cos(b.a) * .22).normalize(), y = z.clone().cross(x); return { p, y, z }; }; }
  to(f, sec = .7, arc = 0) { const g = this.now || this.f(); this.g = this.u >= 1 ? this.f : () => g; this.f = f; this.u = sec ? 0 : 1; this.T = sec; this.arc = arc; }
  quat(o) { if (o.q) return o.q; const z = o.z.clone().normalize(), y = o.y.clone().addScaledVector(z, -o.y.dot(z)).normalize(), M = new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z); return Q().setFromRotationMatrix(M); }
  step(dt) {
    const b = this.b, G = this.B.g; if (this.u < 1) this.u = min(1, this.u + dt / this.T); if (this.nod) { const s = V(cos(b.a), 0, -sin(b.a)); this.nn = (this.nn || 0) + (this.nod - (this.nn || 0)) * (1 - Math.exp(-dt * 4)); b.spin('neck', s, this.nn * .42); b.spin('Head', s, this.nn * .58); } else this.nn = 0;
    const o = this.f(); let p = o.p, q = this.quat(o); if (this.u < 1) { const a = this.g(), e = soft(this.u); p = a.p.clone().lerp(p, e); p.y += this.arc * sin(PI * e); q = this.quat(a).clone().slerp(q, e); } G.position.copy(p); G.quaternion.copy(q); this.now = { p: p.clone(), q: q.clone() }; G.updateMatrixWorld(true); this.B.draw();
  }
  // ——— the hands on the book
  mine(h, o) { const B = this.B; return () => B.hold(h, h * this.m > 0 ? 1 : 0, o); }
  get turner() { return this.m > 0 ? 0 : 1; } // which arm turns the sheets: the right one, in Arabic books the left one
  async wait(s) { return this.v.wait(s); }
  put(k, sec) { if (this.v.ui.fast) sec = 0; return sec; }
  room(u) { const s = this.slot, L = this.R.lib.at; for (const k in L) { const n = L[k]; if (n === s || Math.abs(n.y - s.y) > .01) continue; const d = s.p.x - n.p.x; if (d > 0 && d < .14) { n.x0 ??= n.g.position.x; n.g.position.x = n.x0 - .011 * u; } } }
  near1(q) { const s = this.slot, up = portrait(), z = s.p.z - .076; return { p: [s.p.x + (up ? .6 : .66) - q * .015, s.p.y + .31, z - .56 - q * .01], a: [s.p.x + .04, s.p.y + .1, z - .1], v: up ? 52 : 44 }; }
  // off the shelf
  async take() {
    const { v, b, arms, B, slot: s } = this, up = portrait(), x = s.p.x, z = s.p.z - .152 / 2; v.shot(null); await v.walk({ x: x + .16, z: z - .52, a: 0 }); b.look = V(x, s.p.y + .12, s.p.z); v.shot(q => this.near1(q)); await this.wait(.5);
    arms.go(0, () => B.hold(-1, 2, HANG), .8, .03); await v.tween(.95, u => this.room(soft(u * 1.6 - .5))); this.to(this.shelf(.2), .62); await this.wait(.66); this.to(this.glance(), .75, .02); await this.wait(1.25);
  }
  // the way to the armchair with the book in the hanging hand, then down
  async sit() {
    const { v, b, arms, B, R } = this, P = R.plan, S = P.seats[P.read]; { const o = S.o0 ||= [S.x, S.z], go = max(0, .36 - b.leg[0]); S.x = o[0] + sin(S.a) * go; S.z = o[1] + cos(S.a) * go; } const up = portrait(), f = V(sin(S.a), 0, cos(S.a)), l = V(cos(S.a), 0, -sin(S.a)), at = (x, y, z) => [S.x + l.x * x + f.x * z, y, S.z + l.z * x + f.z * z]; this.at = at; this.to(this.hang(), .8); b.look = null; v.shot(q => ({ p: at(up ? .9 : 1.35, 1.42, (up ? 2.7 : 2.35) - q * .05), a: at(.1, .82, .1), v: up ? 44 : 42 })); const go = v.sit(P.read); await v.until(() => R.on && R.on.ph !== 'turn', 14); this.lap(.95); await go; void B; void arms;
  }
  lap(sec) { const { arms, B } = this, m = this.m; this.to(this.chest(m * .07, .33, .3, .9), sec, .03); this.nod = .52; arms.go(m > 0 ? 1 : 0, () => B.hold(m, 2, {}), sec); arms.go(m > 0 ? 0 : 1, () => B.hold(-m, 3, { at: -.06 }), sec); }
  // the cover swings open, both hands take their sides, the first sheet is turned
  async openUp() {
    const { v, arms, B, at } = this, up = portrait(), m = this.m, T = this.turner, O = 1 - T, h = -m; v.shot(q => ({ p: at((up ? .42 : .62) * m - q * .01, up ? 1.32 : 1.2, .98 - q * .02), a: at(.0, .8, .28), v: up ? 48 : 40 })); await this.wait(.45); arms.go(T, () => B.lead(h, 1, 1), .45); arms.go(O, () => B.hold(m, 2, { thumb: 0, deep: .055, low: .03 }), .4); await this.wait(.5); this.to(this.chest(0, /doc|coat/.test(v.life.body()) ? .27 : .33 /* over the hem of a long coat */, .33), 1.1); await v.tween(1.15, u => { B.open = soft(u); }); arms.go(O, this.mine(m), .45); arms.go(T, this.mine(h), .5); await this.wait(.35);
  }
  // one sheet: the hand takes its corner, leads it over and comes back
  async sheet(dir = 1, sec = .85) { const { v, arms, B } = this, T = dir > 0 ? this.turner : 1 - this.turner, h = T ? 1 : -1; if (dir > 0 ? B.k >= B.last : B.k < 0) return; B.lift(dir); arms.go(T, () => B.lead(h, dir) || this.mine(h)(), .34); await this.wait(.32); await v.tween(sec, u => { B.turn(u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2); }); B.land(); arms.go(T, this.mine(h), .42); }
  // the eyes of the reader: they come nearer until the book fills the picture
  // the eye gets used to the light on the paper: neither blinding white by the window nor grey in the evening
  adapt(on) { const R = this.R, q = R.R, U = R.U; if (!q) return; this.ex0 ??= q.exp || .8; let k = 1; if (on) { const l = this.B.six, sk = U.rmSky.value.g, v = .72 * (sk * l[8] + sk * U.rmTint.value.g * l[9] * 1.9 + U.rmLamp.value.g * l[10] + U.rmSunB.value.g * l[11]) * R.r.toneMappingExposure; k = max(.5, min(1.45, .74 / max(.05, v))); } const a = q.exp || .8, z = this.ex0 * k; this.v.tween(.9, u => { q.exp = a + (z - a) * soft(u); }).catch(() => {}); }
  eyes() { const { v, b, B } = this; let t = 0; this.blind(true); this.adapt(true); v.shot(q => { t = soft(q / 2.6); const up = portrait(), H = b.f.b.neck.getWorldPosition(V()), f = V(sin(b.a), 0, cos(b.a)), e = H.add(V(0, .17 * b.q, 0)).addScaledVector(f, .1 * b.q), c = B.g.position, n = B.way(0, 1, 0), g = c.clone().addScaledVector(n, .4), p = e.lerp(g, t * (up ? .55 : .8)); return { p: p.toArray(), a: c.clone().addScaledVector(B.way(0, 0, 1), -.012).toArray(), v: (up ? 52 : 47) - t * 5 }; }); }
  // only arms and legs are left while one looks with the eyes of the hero: a collar or a scarf would lie over the page
  blind(on) { const m = this.b.skin0, K = this.b.know; if (!m || !K) return; if (on && !K.blind) { const g = K.cut, B = m.skeleton.bones, on1 = B.map((q, i) => /Arm|Hand|Leg|Foot|Toe/.test(q.name) ? i : -1), A = g.attributes, I = g.index.array, L = [], w = i => { let s = 0; for (let k = 0; k < 4; k++) if (on1.includes(A.skinIndex.getComponent(i, k))) s += A.skinWeight.getComponent(i, k); return s < .55; }; for (let i = 0; i < I.length; i += 3) if (!w(I[i]) && !w(I[i + 1]) && !w(I[i + 2])) L.push(I[i], I[i + 1], I[i + 2]); const o = new THREE.BufferGeometry(); for (const k in A) o.setAttribute(k, A[k]); o.setIndex(L); o.userData.cut = 1; K.blind = o; } m.geometry = on ? K.blind : K.cut; }
  // the cover falls shut, the hero gets up and the book goes back into its gap
  async shut() { this.blind(false); this.adapt(false); const { v, arms, B, at } = this, up = portrait(), m = this.m, O = 1 - this.turner; v.shot(q => ({ p: at((up ? .42 : .62) * m, up ? 1.32 : 1.2, .98 + q * .02), a: at(0, .8, .28), v: up ? 48 : 40 })); await this.wait(.3); arms.go(O, () => B.lead(m, -1, 1), .4); await this.wait(.42); this.to(this.chest(m * .07, .33, .3, .9), .95); await v.tween(.95, u => { B.open = 1 - soft(u); }); arms.go(O, () => B.hold(m, 2, {}), .35); arms.go(this.turner, () => B.hold(-m, 3, { at: -.06 }), .35); await this.wait(.55); }
  async back() {
    const { v, b, arms, B, slot: s, at } = this, up = portrait(), x = s.p.x, z = s.p.z - .152 / 2; v.shot(q => ({ p: at(up ? .9 : 1.35, 1.42, (up ? 2.6 : 2.2) + q * .05), a: at(.1, .9, .2), v: up ? 44 : 42 })); this.nod = 0; const go = v.stand(); await this.wait(.35); arms.go(this.m > 0 ? 1 : 0, null, .6); arms.go(0, () => B.hold(-1, 2, HANG), .5); this.to(this.hang(), .7); if (this.m < 0) arms.go(1, null, .5); await go; await this.wait(.2); v.shot(null); await v.walk({ x: x + .16, z: z - .52, a: 0 }); b.look = V(x, s.p.y + .12, s.p.z); v.shot(q => this.near1(-q)); this.to(this.shelf(.2), .75, .05); await this.wait(.85); this.room(1); this.to(this.shelf(0), .6); await this.wait(.7); arms.go(0, null, .7, .02); await v.tween(.55, u => this.room(1 - soft(u))); b.look = null; this.drop();
  }
  drop() { if (this.gone) return; this.gone = 1; this.room(0); if (this.ex0 && this.R.R) this.R.R.exp = this.ex0; this.blind(false); this.arms.drop(); this.B.drop(); this.slot.g.visible = true; this.b.look = null; }
}
const HANG = { up: .12, at: .01 };
export { max, atan2, lookOf };
