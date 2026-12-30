// The person and the car: he takes the handle, opens the door, sits down, shuts the door, fastens the belt, starts the engine and holds
// the wheel with his fingers; his hands walk round the rim in a bend, his foot goes from the gas to the brake. And the same way out again.
// All places are metres in the car (auto.js): forward +z, left +x. The body is moved bone by bone (actors.js: aim, reach).
import * as THREE from 'three';
import { about, handSkin, Hands, quat, mixPose } from './hands.js';
import { shaded } from './sheen.js';
import { POSES } from './hand.js';
const { sin, cos, PI, min, max, abs, exp, sqrt } = Math, M4 = new THREE.Matrix4(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2 = PI / 180, Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), SX = V(1, 0, 0), qa = Q(), qb = Q(), qc = Q(), soft = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); }, part = (t, a, b) => soft((t - a) / (b - a));
// fingers round the rim, one finger that presses, a hand round a handle or the tongue of the belt
const RIM = [[.05, .3, .42, .34], [.04, .78, 1.12, .62], [0, .82, 1.16, .66], [-.04, .84, 1.14, .66], [-.1, .84, 1.06, .62]], PRESS = [[.1, .42, .5, .35], [0, .12, .1, .06], [0, 1.15, 1.35, .85], [0, 1.25, 1.35, .85], [0, 1.25, 1.25, .8]], HOLD = [[.05, .3, .4, .3], [.02, .62, .95, .5], [0, .66, 1, .55], [0, .68, 1, .55], [-.05, .68, .95, .5]];
// a value that changes at given times: [[second, value], …]; between them it moves softly
const track = (L, t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const a = L[i - 1], b = L[i], u = soft((t - a[0]) / (b[0] - a[0])); return Array.isArray(a[1]) ? a[1].map((v, k) => v + (b[1][k] - v) * u) : a[1] + (b[1] - a[1]) * u; } return L[L.length - 1][1]; };
// getting in, in seconds: where the body stands [x, z], how it is turned, how high the hips are, how far it bends forward and to the side, the feet, the door
const IN = {
  root: [[0, [1.52, -.5]], [.5, [1.52, -.5]], [1.1, [1.66, -.34]], [1.6, [1.26, .02]], [2, [1.04, .07]], [2.35, [.72, .06]], [2.7, [.39, .05]]],
  yaw: [[0, -1.35], [.55, -1.35], [1.1, -1.1], [1.65, -.7], [2.05, -.2], [2.6, 0]], hip: [[1.62, .93], [2, .86], [2.35, .68], [2.7, .55]], lean: [[1.5, .02], [2.05, .62], [2.4, .42], [2.95, -.36]], side: [[1.7, 0], [2.1, .16], [2.6, 0]],
  rf: [[1.62, 0], [1.82, [.98, .4, .3]], [2.05, [.72, .52, .42]], [2.4, [.3, .31, .74]], [2.7, [.255, .3, .8]]], lf: [[2.35, 0], [2.62, [1.08, .44, .42]], [2.85, [.84, .52, .52]], [3.15, [.53, .31, .76]]],
};
// After both feet clear the sill, take one short step back to close the door.
// Keep the shared seat and foot tracks, including the real door pivot.
const EXIT_ROOT = [[1.15, [1.52, -.21]], ...IN.root.slice(3)];
const END = 5.5, OPEN = 1.06;
// the same body without its head, for the eyes that look out of it: every triangle that hangs on the head is left out
function blind(g, mesh) { const id = mesh.skeleton.bones.findIndex(b => b.name === 'Head'), A = g.attributes, I = g.index.array, L = [], on = i => { let w = 0; for (let k = 0; k < 4; k++) if (A.skinIndex.getComponent(i, k) === id) w += A.skinWeight.getComponent(i, k); return w > .3; }; for (let i = 0; i < I.length; i += 3) if (!on(I[i]) && !on(I[i + 1]) && !on(I[i + 2])) L.push(I[i], I[i + 1], I[i + 2]); const o = new THREE.BufferGeometry(); for (const k in A) o.setAttribute(k, A[k]); o.setIndex(L); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; o.userData.cut = 1; return o; }
export class Rider {
  constructor(auto, fig, o = {}) {
    this.a = auto; this.f = fig; this.o = o; this.t = 0; this.mode = ''; const S = auto.S; this.wheelAt = V(S.seat[0], 0, 0); const p = auto.p.steer.position; this.C = V(p.x, p.y, p.z).addScaledVector(auto.axis, auto.rimAt); this.n = auto.axis.clone(); this.u = V(0, -this.n.z, this.n.y); this.r = V(-1, 0, 0); this.H = [{ psi: 8 * D2, m: 0 }, { psi: 172 * D2, m: 0 }]; this.ph = 0; this.gas = this.brk = 0; this.brt = Math.random() * 9;
    fig.g.updateMatrixWorld(true); const w = n => fig.b[n].getWorldPosition(V()), k = this.k = fig.g.scale.x; this.hipH = w('Hips').y - fig.g.position.y; this.q = this.hipH / .93; this.back = w('neck').distanceTo(w('Hips')); this.arm = w('LeftArm').distanceTo(w('LeftForeArm')) + w('LeftForeArm').distanceTo(w('LeftHand')); this.hs = max(.6, min(1.06, w('RightForeArm').distanceTo(w('RightHand')) / .25)) * (o.woman ? .93 : 1); void k;
  }
  // hands with fingers instead of the mittens of the model, in the colour of its skin
  async hands(scene, env) { let mesh; this.f.o.traverse(m => { if (m.isSkinnedMesh) mesh = m; }); if (!mesh) return; const K = this.K = about(mesh), skin = await handSkin(); if (this.gone) return; this.skin = mesh; { const hm = new THREE.MeshStandardMaterial({ color: K.skin.clone().multiplyScalar(1.12), vertexColors: true, roughness: .55, envMapIntensity: env || .6 }); hm.onBeforeCompile = s => { shaded(s, .0044); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse *= .4; reflectedLight.directSpecular *= .3; reflectedLight.indirectDiffuse *= .8;'); }; hm.customProgramCacheKey = () => 'hands1'; this.hm = new Hands(skin, hm, K.cut.userData.cloth ? .82 : 1); }; this.hm.mesh.receiveShadow = true; this.hm.mesh.castShadow = false; this.hm.mesh.visible = false; scene.add(this.hm.mesh); this.scene = scene; }
  // seen through the own eyes a long coat or a dress would lie over the pedals like a tent: what is below the lap is left out
  veil(on) { const m = this.skin?.material; if (!m || !!this.vl === !!on) return; this.vl = on; if (!m.userData.veil) { const u = m.userData.veil = { uV: { value: new THREE.Matrix4() }, uOn: { value: 0 } }, a = m.onBeforeCompile, b = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { a.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVe; uniform mat4 uV;').replace('#include <project_vertex>', '#include <project_vertex>\nvVe = (uV * modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVe; uniform float uOn;').replace('#include <map_fragment>', 'if (uOn > .5 && (vVe.y < .7 && vVe.z > .07 || distance(vVe, vec3(.37, 1.17, -.07)) < .34)) discard;\n#include <map_fragment>'); }; m.customProgramCacheKey = () => b.call(m) + 'veil'; m.needsUpdate = true; } m.userData.veil.uOn.value = on ? 1 : 0; }
  // instead a cloth lies over both legs: it is drawn anew from the knees and ankles in every picture
  lap(on) {
    if (!on) { if (this.lp) this.lp.visible = false; return; } const U = 17, W = 15; if (!this.lp) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(U * W * 3), 3)); for (let j = 0; j < W - 1; j++) for (let i = 0; i < U - 1; i++) { const a = j * U + i; I.push(a, a + U, a + 1, a + 1, a + U, a + U + 1); } g.setIndex(I); this.lp = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: this.K.lap || 0x8a8a86, roughness: .92, envMapIntensity: .5, side: THREE.DoubleSide })); this.lp.frustumCulled = false; this.lp.receiveShadow = true; this.a.b.add(this.lp); }
    this.lp.visible = true; const inv = M4.copy(this.a.b.matrixWorld).invert(), b = this.f.b, P = n => b[n].getWorldPosition(V()).applyMatrix4(inv), L = [['LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg', 'RightFoot']].map(q => q.map(P)), p = this.lp.geometry.attributes.position;
    for (const l of L) { l[0].y = max(l[0].y, .578); l[1].y = max(l[1].y, .535); } for (let j = 0; j < W; j++) { const v = j / (W - 1) * 1.98 - .3, at = l => { const k = v; return k < 1 ? l[0].clone().lerp(l[1], k) : l[1].clone().lerp(l[2], (k - 1) * 1.02); }, l = at(L[0]), r = at(L[1]), R = v < 1 ? .098 - max(0, v) * .028 : .07 - (v - 1) * .012, kn = max(0, 1 - abs(v - 1) * 3.2), up = v < .94 ? V(0, 1, 0) : V(0, .45, .9).normalize(); l.x += .012; r.x -= .012; for (let i = 0; i < U; i++) { const u = i / (U - 1) * 2 - 1, wx = (l.x - r.x) / 2 + R, x = (l.x + r.x) / 2 + u * wx, half = (l.x - r.x) / 2, d = abs(u * wx) - half, k = max(0, min(1, (u * wx + half) / (2 * half || 1))), c = r.clone().lerp(l, k), top = d > 0 ? R * sqrt(max(0, 1 - (d / R) ** 2)) - (d / R) ** 4 * .05 : R * (1 - .42 * (1 - (u * wx / half) ** 2) * (1 - kn * .35)), fold = sin(u * 9 + v * 5) * .004 + sin(u * 4 - v * 11) * .005; c.addScaledVector(up, top + fold + kn * .012); c.x = x; p.setXYZ(j * U + i, c.x, c.y, c.z); } }
    p.needsUpdate = true; this.lp.geometry.computeVertexNormals();
  }
  show(on) { if (!this.hm || this.shown === on) return; this.shown = on; this.f.b.Head?.scale.setScalar(1); this.skin.geometry = on ? this.K.cut : this.K.full; this.hm.mesh.visible = !!on; }
  // ——— the wheel: a point of the rim at the angle a (0: right of the driver, against the clock) and how a hand lies there
  rim(a, lift = 0) { const c = cos(a), s = sin(a), er = this.r.clone().multiplyScalar(c).addScaledVector(this.u, s), t = this.r.clone().multiplyScalar(-s).addScaledVector(this.u, c), y = er.clone().multiplyScalar(.72).addScaledVector(this.n, .69).normalize(), z = t.clone().cross(y).normalize(), q = quat([t, y, z].map(v => v.toArray())), P = this.C.clone().addScaledVector(er, this.a.S.rim).addScaledVector(this.n, lift); return { p: P.addScaledVector(y, .027 * this.hs).addScaledVector(z, -.074 * this.hs), q }; }
  // both hands follow the turning wheel; who comes to the end of his reach takes the rim anew
  grip(dt, sw) {
    const L = this.H, lim = [[-70, 112], [68, 250]], home = [8, 172], anew = [[78, -16], [196, 102]]; this.still = abs(sw - (this.sw0 ?? sw)) < .004 && abs(sw) < .12 ? (this.still || 0) + dt : 0; this.sw0 = sw; return L.map((h, i) => { let th = (h.psi + sw) / D2; const other = L[1 - i].m > 0; if (h.m <= 0) { const far = other ? 34 : 0; if (th < lim[i][0] - far || th > lim[i][1] + far) { h.from = th; h.to = th > lim[i][1] ? anew[i][1] : anew[i][0]; h.m = 1; } else if (this.still > .7 && !other && abs(th - home[i]) > 10) { h.from = th; h.to = home[i]; h.m = 1; } } if (h.m > 0) { h.m = max(0, h.m - dt / .24); const u = soft(1 - h.m); th = h.from + (h.to - h.from) * u; h.psi = th * D2 - sw; const g = this.rim(th * D2, sin(PI * u) * .055); return { ...g, a: mixPose(RIM, POSES.open, sin(PI * u)) }; } return { ...this.rim(th * D2), a: RIM }; });
  }
  // the way of a hand to a place with a gesture and back: {i, p, q, a}
  toward(from, to, u, lift = .05) { const e = soft(u), p = from.p.clone().lerp(to.p, e); p.y += sin(PI * e) * lift; return { p, q: from.q.clone().slerp(to.q, e), a: mixPose(from.a, to.a, e) }; }
  // ——— the body. K: hip, yaw, lean, side, feet and hands in the car; w: how much of it is taken (the rest is the walking body)
  solve(K, w = 1) {
    const f = this.f, B = f.b, A = this.a, g = f.g, M = v => A.at(v.x, v.y, v.z), car = A.b.getWorldQuaternion(Q()), dir = v => v.clone().applyQuaternion(car); A.b.updateWorldMatrix(true, false); const wp = n => B[n].getWorldPosition(V());
    g.quaternion.copy(car).multiply(qa.setFromAxisAngle(UP, K.yaw)); g.position.copy(M(V(K.hip.x, K.hip.y - this.hipH, K.hip.z))); g.updateMatrixWorld(true); const hw = M(K.hip); B.Hips.parent.worldToLocal(hw); B.Hips.position.lerp(hw, w); g.updateMatrixWorld(true);
    const fy = V(sin(K.yaw), 0, cos(K.yaw)), sd = V(cos(K.yaw), 0, -sin(K.yaw)), br = sin(this.brt * 1.35) * .004, nk = K.hip.clone().addScaledVector(UP, this.back * cos(K.lean) * cos(K.side || 0) + br).addScaledVector(fy, this.back * sin(K.lean)).addScaledVector(sd, this.back * sin(K.side || 0));
    // Correct the actual upper-spine rotation, not the nominal hip angle.
    // The short spine-to-neck lever amplifies lean differently per outfit.
    const forward = dir(fy), up = dir(UP);
    const pitch = () => {
      const v = wp('neck').sub(wp('Spine02'));
      return Math.atan2(v.dot(forward), v.dot(up));
    };
    const before = pitch();
    f.aim('Spine02', 'neck', wp('neck').lerp(M(nk), w));
    // the head stays upright while the back leans
    const right = dir(sd);
    const correction = max(-.65, min(.85, before - pitch()));
    const level = K.level ?? 1;
    const counter = (1-level)*(-.41*K.lean) + level*(correction + .055);
    this.spin('neck', right, counter * .45 * w);
    this.spin('Head', right, (counter * .55 + (K.nod || 0)) * w); if (K.look) { this.spin('neck', dir(UP), K.look * .4 * w); this.spin('Head', dir(UP), K.look * .6 * w); }
    for (const [n, p, k] of [['Left', K.lf, K.kl], ['Right', K.rf, K.kr]]) if (p) { f.reach(n + 'UpLeg', n + 'Leg', n + 'Foot', wp(n + 'Foot').lerp(M(p), w), dir(k || V(n === 'Left' ? .1 : -.1, 1, .5))); if (B[n + 'ToeBase']) { const a = wp(n + 'Foot'); f.aim(n + 'Foot', n + 'ToeBase', a.addScaledVector(dir(K.toe || V(0, .3, 1)), .15)); } }
    [K.rh, K.lh].forEach((h, i) => { const n = i ? 'Left' : 'Right'; if (h) f.reach(n + 'Arm', n + 'ForeArm', n + 'Hand', M(h.p), dir(h.e || V(i ? .55 : -.55, -1, -.25))); if (!this.hm || !this.shown) return; const p = wp(n + 'Hand'), e = wp(n + 'ForeArm'), q = h ? car.clone().multiply(h.q) : this.rest(p, e, i); this.hm.set(i, p, q, h ? h.a : POSES.rest, this.hs, e); });
  }
  // a hanging hand continues the forearm
  rest(p, e, i) { const z = p.clone().sub(e).normalize(), y0 = V(i ? 1 : -1, .1, 0).applyQuaternion(this.f.g.quaternion), y = y0.addScaledVector(z, -y0.dot(z)).normalize(), x = y.clone().cross(z); return quat([x, y, z].map(v => v.toArray())); }
  spin(n, axis, ang) { const b = this.f.b[n]; if (!b || abs(ang) < 1e-4) return; b.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(axis, ang); qc.copy(qa).invert().multiply(qb).multiply(qa); b.quaternion.premultiply(qc).normalize(); b.updateWorldMatrix(false, true); }
  // a hand at a handle or a button: where, which way the fingers point, which way the back of the hand looks
  at(p, z, y, a) { const u = z.clone().normalize(), v = y.clone().addScaledVector(u, -y.dot(u)).normalize(), x = v.clone().cross(u); return { p: p.clone().addScaledVector(u, -.085 * this.hs).addScaledVector(v, .02), q: quat([x, v, u].map(e => e.toArray())), a }; }
  // ——— sitting and driving
  seated(dt, d) {
    const S = this.a.S, s = S.seat, e = 1 - exp(-dt * 10); this.brt += dt; this.gas += ((d.gas || 0) - this.gas) * e; this.brk += ((d.brk || 0) - this.brk) * e; const onB = this.brk > .02 || !d.gas && this.brkT > 0; this.brkT = this.brk > .02 ? .6 : (this.brkT || 0) - dt; this.fb = (this.fb || 0) + ((onB ? 1 : 0) - (this.fb || 0)) * (1 - exp(-dt * 11)); const ft = S.foot || [[.255, .3, .8], [.39, .335, .83]], rf = V(...ft[0]).lerp(V(...ft[1]), this.fb); rf.y += sin(PI * this.fb) * .02; rf.z += this.gas * .025 + this.brk * .03; const g = this.grip(dt, d.sw || 0), al = max(-.12, min(.12, (d.lat || 0) * .012)); let rh = g[0], lh = g[1];
    if (this.task) { const k = this.task; k.t += dt; const u = k.t / k.T, to = k.go(u); if (to) { const b = k.i ? lh : rh, c = min(1, min(u, 1 - u) * k.T / .3); const h = this.toward(b, to, c); k.i ? lh = h : rh = h; } if (u >= 1) { k.f?.(); this.task = null; } }
    this.show(1); this.solve({ hip: V(s[0] + .025, s[1] + .055 * this.q, s[2] + .25), yaw: 0, lean: (S.lean ?? -.285) + (d.fwd || 0), side: -al, look: (d.look || 0), lf: S.restFoot ? V(...S.restFoot) : V(s[0]+.145, ft[0][1]+.02, ft[0][2]-.05), rf, toe: V(0, .42, 1), rh, lh });
  }
  // ——— in and out
  enter(f, fast) { this.mode = 'in'; this.t = 0; this.done = f; this.fast = fast ? 2.4 : 1; this.keep = null; this.fired = {}; this.from = null; }
  leave(f) { this.mode = 'out'; this.t = 0; this.done = f; this.fast = 1; this.keep = null; this.fired = {}; }
  once(k, f) { if (!this.fired[k]) { this.fired[k] = 1; f?.(); } }
  // true while the film runs. ev: what is heard and what happens ('open', 'shut', 'belt', 'start')
  film(dt, ev, hurry) {
    if (!this.mode) return false; const A = this.a, d = A.door[0], S = A.S, out = this.mode === 'out'; this.brt += dt; const v = (hurry ? 2.6 : 1) * this.fast * 1.12; this.t += dt * v; let t = this.t; const E = V(...S.out), inn = V(...S.inn);
    // on the way out the first second belongs to the belt and the door, then the film of getting in runs backwards
    let b = t, hl = null, hr = null, belt = 0, bh = null; if (out) b = 3.15 - min(2, max(0, t - .95));
    if (!out) { if (t > .42) this.once('o', () => { d.to = OPEN; d.k = 34; d.c = 9.5; ev('open'); }); if (t > 3.2) this.once('c', () => { d.to = 0; d.k = 90; d.c = 15; }); if (d.to === 0 && d.a < .03 && t > 3.3) this.once('s', () => ev('shut')); if (this.fired.s && t > 4.42) this.once('b', () => ev('belt')); if (this.fired.b && t > 5.0) this.once('e', () => ev('start')); }
    else { if (t > .1) this.once('e', () => ev('stop')); if (t > .3) this.once('b', () => ev('unbelt')); if (t > .62) this.once('o', () => { d.to = OPEN; d.k = 40; d.c = 10; ev('open'); }); if (t > 3) this.once('c', () => { d.to = 0; d.k = 70; d.c = 14; }); if (d.to === 0 && d.a < .03 && t > 3.1) this.once('s', () => ev('shut')); }
    const [x, z] = track(out ? EXIT_ROOT : IN.root, b), yaw = track(IN.yaw, b), sit = part(b, 1.62, 1.95), f = this.f; if (b < 1.62) { const p = this.last || [x, z], sp = Math.hypot(x - p[0], z - p[1]) / max(dt, .001); this.sp = (this.sp || 0) + (min(1.5, sp) - (this.sp || 0)) * min(1, dt * 8); } else this.sp = 0; this.last = [x, z]; A.b.updateWorldMatrix(true, false); f.g.position.copy(A.at(x, 0, z)); f.g.position.y = this.o.ground?.(f.g.position.x, f.g.position.z) ?? f.g.position.y; f.g.quaternion.copy(A.g.quaternion).multiply(qa.setFromAxisAngle(UP, yaw)); f.g.rotation.order = 'YXZ'; f.step(dt, this.sp); f.g.updateMatrixWorld(true); this.show(1);
    const hip = V(x, track(IN.hip, b) * (b < 1.62 ? this.q : 1) + (b >= 1.62 ? (this.q - 1) * .5 * (1 - part(b, 1.62, 2.7)) : 0), z), lean = track(IN.lean, b), side = track(IN.side, b); if (b >= 1.62) hip.y += .055 * (this.q - 1) * part(b, 2, 2.7);
    if (b > 2.55) hip.lerp(V(S.seat[0] + .025, S.seat[1] + .055 * this.q, S.seat[2] + .25), part(b, 2.55, 3.12));
    // Fold below the low GT roof before the head crosses the rail.
    // Both directions use the same path in local film time.
    if (S.lowRoof) {
      const tuck = part(b, 1.84, 2.28) * (1 - part(b, 2.39, 2.94));
      hip.y -= .19 * tuck;
      hip.z -= .14 * tuck;
    }
    // Reversing the track must land on pavement, not the seated foot pose.
    if (out && !this.keep && b >= 1.62) this.keep = { LeftFoot: V(1.41, .08, .14), RightFoot: V(1.17, .08, -.1) };
    // feet: walking by itself until they are lifted over the sill
    let lf = null, rf = null; if (b >= 1.62) { if (!this.keep) { this.keep = {}; for (const n of ['LeftFoot', 'RightFoot']) { const p = f.b[n].getWorldPosition(V()); A.b.updateWorldMatrix(true, false); this.keep[n] = p.applyMatrix4(A.b.matrixWorld.clone().invert()); } this.keep.LeftFoot.x = max(1.16, this.keep.LeftFoot.x); } const kp = (n, L) => { const k = this.keep[n].toArray(); return V(...track(L.map(q => [q[0], q[1] || k]), b)); }; rf = kp('RightFoot', IN.rf); lf = kp('LeftFoot', IN.lf);
      if (S.lift) {
        rf.y += S.lift * part(b, 1.62, 1.82);
        lf.y += S.lift * part(b, 2.35, 2.62);
        hip.y += S.lift * part(b, 1.62, 2.1) * (1 - part(b, 2.55, 3.12));
      } } else if (out) this.keep = null;
    const W = this.grip(0, A.sw), wr = W[0], wl = W[1], hand = n => { const p = f.b[n + 'Hand'].getWorldPosition(V()).applyMatrix4(A.b.matrixWorld.clone().invert()); return { p, q: Q(), a: POSES.rest }; };
    // left hand: the outer handle, later the inner one, then the wheel
    const oh = () => { const h = V(...A.handle(0, S.out)), a = d.a, nx = V(cos(a), 0, -sin(a) * d.s * -1); return this.at(h, V(-nx.x * .5, .35, .8), nx, HOLD); }, ih = () => { const h = V(...A.handle(0, [inn.x, inn.y, .56])); return this.at(h, V(.35, -.1, .95), V(-.25, .95, .1), HOLD); };
    const lerpH = (a, c, u) => ({ p: a.p.clone().lerp(c.p, soft(u)), q: a.q.clone().slerp(c.q, soft(u)), a: mixPose(a.a, c.a, soft(u)) });
    if (!out) {
      if (b < 1.12) { const o = oh(), u = b < .34 ? b / .34 : b < .86 ? 1 : 1 - (b - .86) / .26; const h0 = hand('Left'); h0.q = o.q; hl = lerpH(h0, o, u); if (u >= 1) this.held = 1; } else if (b > 2.7) { const o = ih(), h0 = b < 3.05 ? { p: V(.6, .62, .2), q: o.q, a: POSES.rest } : null; hl = b < 3.05 ? lerpH(h0, o, (b - 2.7) / .32) : d.a > .05 && b < 4 ? o : lerpH(o, wl, (b - (this.shutT ||= b)) / .5); }
      if (b > 1.95 && b < 3.55) { const h0 = hand('Right'); h0.q = wr.q; hr = lerpH(h0, wr, (b - 1.95) / .45); } else if (b >= 3.55) {
        const top = this.at(V(.6, 1.03, -.22), V(.9, .25, -.35), V(-.2, .4, .9), HOLD), end = this.at(V(...S.belt[1]).add(V(.02, .05, .03)), V(-.35, -.9, -.2), V(-.75, .2, .6), HOLD), key = this.at(V(...S.key), V(.12, -.06, 1), V(-.25, 1, .1), PRESS); if (b < 3.9) hr = lerpH(wr, top, (b - 3.55) / .35); else if (b < 4.45) { hr = lerpH(top, end, (b - 3.9) / .52); hr.p.z += sin(PI * soft((b - 3.9) / .52)) * .16; } else if (b < 4.52) hr = end; else if (b < 4.92) hr = lerpH(end, key, (b - 4.52) / .4); else if (b < 5.1) { hr = key; hr.p.z += sin(PI * (b - 4.92) / .18) * .012; } else hr = lerpH(key, wr, (b - 5.1) / .38); belt = part(b, 3.86, 4.45); if (b >= 3.86 && b < 4.45) bh = hr.p.clone().add(V(-.02, -.05, .02)); }
    } else { belt = 1 - part(t, .3, .7); if (t < 1) { hr = t < .5 ? lerpH(wr, this.at(V(...S.belt[1]).add(V(.02, .05, .03)), V(-.35, -.9, -.2), V(-.75, .2, .6), PRESS), t / .3) : wr; const o = ih(); hl = lerpH(wl, o, (t - .3) / .32); } else if (b > 2.7) { hl = ih(); } else if (t > 2.8) { const o = oh(), h0 = hand('Left'); h0.q = o.q; hl = lerpH(h0, o, min((t - 2.8) / .25, (3.75 - t) / .3)); } }
    // Brace against the door while crossing the sill. Keep the right
    // hand on the wheel until the weight is back on the outside foot.
    if (b >= 1.35 && b <= 2.7 && !hl) {
      const grip = ih(), start = hand('Left');
      start.q = grip.q;
      hl = lerpH(start, grip, part(b, 1.35, 1.8));
      if (!out) hl = lerpH(hl, { p: V(.6, .62, .2), q: grip.q, a: POSES.rest }, part(b, 2.4, 2.7));
    }
    if (out && !hr && b > 1.95) {
      const start = hand('Right');
      start.q = wr.q;
      hr = lerpH(start, wr, part(b, 1.95, 2.4));
    }
    A.strap(belt, bh, null); this.belt = belt; if (hl) hl.e = V(.8, -.8, -.2); if (b < 1.62) { const w = 1; const K = { hip: V(x, this.hipH, z), yaw, lean: lean, side: 0, lh: hl, rh: null }; this.arms(K, w); } else this.solve({ hip, level:part(b,2.65,3.12), yaw: b > 3 ? 0 : yaw, lean, side, lf, rf, toe: b > 2.6 ? V(0, .42, 1) : V(sin(yaw) * .6, .02, 1), kl: V(.25, .75, .8), kr: V(-.1, .9, .6), lh: hl, rh: hr, nod: b > 2 && b < 2.6 ? .25 * sin(PI * (b - 2) / .6) : 0 });
    this.K0 = { b, d: d.a }; if (this.fired.s && this.t >= (out ? 3.75 : END)) { const k = this.mode, fn = this.done; this.mode = ''; this.shutT = 0; this.last = null; if (k === 'out') { this.show(0); A.strap(0); } else this.H = [{ psi: 8 * D2 - A.sw, m: 0 }, { psi: 172 * D2 - A.sw, m: 0 }]; fn?.(); return false; } void sit; return true;
  }
  // only the arms while the body still walks
  arms(K) { const f = this.f, B = f.b, A = this.a, car = A.b.getWorldQuaternion(Q()), M = v => A.at(v.x, v.y, v.z), wp = n => B[n].getWorldPosition(V()); [K.rh, K.lh].forEach((h, i) => { const n = i ? 'Left' : 'Right'; if (h) f.reach(n + 'Arm', n + 'ForeArm', n + 'Hand', M(h.p), (h.e || V(i ? .55 : -.55, -1, -.25)).clone().applyQuaternion(car)); if (!this.hm || !this.shown) return; const p = wp(n + 'Hand'), e = wp(n + 'ForeArm'); this.hm.set(i, p, h ? car.clone().multiply(h.q) : this.rest(p, e, i), h ? h.a : POSES.rest, this.hs, e); }); }
  // where the eyes are, in the world
  eye(out = V()) { return this.f.b.Head.getWorldPosition(out); }
  head(on) { this.veil(!on && this.o.coat); this.lap(!on && this.o.coat && this.K); if (this.vl) this.skin.material.userData.veil.uV.value.copy(this.a.b.matrixWorld).invert().premultiply(this.vo ||= new THREE.Matrix4().makeTranslation(.372 - this.a.S.eye[0], 1.172 - this.a.S.eye[1], -.07 - this.a.S.eye[2])); if (this.K && this.shown) { const g = on ? this.K.cut : this.K.blind ||= blind(this.K.cut, this.skin); if (this.skin.geometry !== g) this.skin.geometry = g; } else { const h = this.f.b.Head; if (h) h.scale.setScalar(on ? 1 : .001); } }
  drop() { this.gone = 1; this.show(0); this.head(1); this.veil(0); if (this.lp) { this.lp.removeFromParent(); this.lp.geometry.dispose(); this.lp.material.dispose(); this.lp = null; } if (this.hm) { this.scene.remove(this.hm.mesh); this.hm.mesh.material.dispose(); } }
}
export { SX, PRESS, soft };
