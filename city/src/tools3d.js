// The things for the garden, made by formula: a digging spade and a watering can, with the grips of the hands that hold them. Sizes in metres for a grown person; a child gets smaller ones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bar, ball, box, join, fit, OPEN, FIST, axes } from './grasp.js';
const { sin, cos, PI, max, min, abs } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tube = (P, r, S = 10, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, S);
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
// ——— spade: nought is the edge of the blade, y goes up along the shaft, z is the hollow side that carries the earth
export const TREAD = .285, GRIP = 1.03;
export function spade(k = 1) {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: .82, roughness: .38, envMapIntensity: 1, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: 0xb98a52, roughness: .5, envMapIntensity: .5 }), dark = new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: .5, metalness: .2 });
  const b = new THREE.PlaneGeometry(1, 1, 14, 16), P = b.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2, v = P.getY(i) + .5, w = .083 + .011 * v - (v < .22 ? (.22 - v) ** 2 * .5 : 0), y = v * .285 + (1 - u * u) * (v < .001 ? -.012 : 0); P.setXYZ(i, u * w, y, .017 * u * u * (.5 + v * .5) + .018 * (1 - v) ** 2 - .008); } b.computeVertexNormals(); const back = b.clone(); back.translate(0, 0, -.0026);
  g.add(mesh(mergeGeometries([b, back]), steel)); for (const s of [-1, 1]) { const t = new THREE.BoxGeometry(.066, .005, .024); t.translate(s * .058, .287, .002); g.add(mesh(t, steel)); }
  const so = new THREE.CylinderGeometry(.0185, .021, .2, 16, 1); so.translate(0, .345, -.004); g.add(mesh(so, steel)); const rib = new THREE.ConeGeometry(.021, .13, 14); rib.scale(1, 1, .55); rib.rotateX(PI); rib.translate(0, .2, -.007); g.add(mesh(rib, steel));
  g.add(mesh(tube([[0, .4, -.004], [0, .6, -.004], [0, .8, -.002], [0, .93, 0]], .0165, 14), wood)); const y = GRIP; g.add(mesh(mergeGeometries([tube([[0, .9, 0], [.018, .945, 0], [.052, .975, 0], [.062, y - .005, 0]], .0105, 10), tube([[0, .9, 0], [-.018, .945, 0], [-.052, .975, 0], [-.062, y - .005, 0]], .0105, 10), new THREE.CylinderGeometry(.0205, .019, .075, 14).translate(0, .908, 0)]), dark));
  const h = new THREE.CapsuleGeometry(.0145, .118, 6, 14); h.rotateZ(PI / 2); h.translate(0, y, 0); g.add(mesh(h, dark)); g.scale.setScalar(k); return g;
}
// ——— watering can: nought is the middle of its bottom, z goes to the spout
export const CAN = { h: .285, rose: [0, .278, .395] };
export function can(k = 1) {
  const g = new THREE.Group(), zinc = new THREE.MeshStandardMaterial({ color: 0x4f7f5c, metalness: .25, roughness: .42, envMapIntensity: .9, side: THREE.DoubleSide }), rim = new THREE.MeshStandardMaterial({ color: 0xb8bcbc, metalness: .8, roughness: .35 }); const lathe = new THREE.LatheGeometry([[0, .002], [.088, .002], [.092, .01], [.092, .165], [.088, .172], [.082, .165], [.082, .02], [0, .018]].map(p => new THREE.Vector2(...p)), 36); lathe.scale(1, 1, 1.12); g.add(mesh(lathe, zinc));
  const lid = new THREE.SphereGeometry(.089, 28, 10, 0, PI, 0, PI / 2); lid.rotateY(0); lid.scale(1, .42, 1.12); lid.translate(0, .166, 0); g.add(mesh(lid, zinc)); for (const y of [.012, .166]) { const t = new THREE.TorusGeometry(.092, .0035, 8, 40); t.rotateX(PI / 2); t.scale(1, 1, 1.12); t.translate(0, y, 0); g.add(mesh(t, rim)); }
  g.add(mesh(tube([[0, .045, .092], [0, .09, .16], [0, .19, .285], [0, .262, .372]], .0125, 12), zinc)); const ro = new THREE.CylinderGeometry(.036, .012, .045, 24); ro.rotateX(PI / 2 - .55); ro.translate(0, .278, .39); g.add(mesh(ro, rim)); g.add(mesh(tube([[0, .135, .12], [0, .165, .2]], .004, 6, 6), rim));
  g.add(mesh(tube([[0, .17, .085], [0, .238, .07], [0, CAN.h, .03], [0, CAN.h, -.045], [0, .235, -.098], [0, .15, -.118], [0, .09, -.106]], .0095, 10, 40), rim)); g.scale.setScalar(k); return g;
}
// ——— grips. A grip is { p: the wrist, y: the back of the hand, z: the fingers, a: their angles } in the space of the thing, k: size of the hand, s: size of the thing
export function round1(c, x, z, r, thing, k, o = {}) { const q = axes([z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z), d = o.d ?? .08, h = (r + (o.up ?? .0135) * k), p = c.map((v, i) => v + q.y[i] * h - q.z[i] * d * k), f = { p, ...q, k }; return { p, y: q.y, z: q.z, a: fit(f, thing, OPEN, FIST, { left: o.left }) }; }
export function spadeGrips(k, s) { const r1 = .0145 * s, r2 = .0165 * s, y = GRIP * s, top = bar([-.06 * s, y, 0], [.06 * s, y, 0], r1), shaft = bar([0, .42 * s, 0], [0, .9 * s, 0], r2); return { top: round1([0, y, 0], [1, 0, 0], [0, -.45, .9], r1, top, k), low: round1([0, .54 * s, 0], [0, 1, 0], [-1, 0, .12], r2, shaft, k, { left: true }) }; }
export function canGrip(k, s) { const r = .0095 * s, y = CAN.h * s, t = bar([0, y, -.045 * s], [0, y, .03 * s], r); return round1([0, y, -.006 * s], [0, 0, 1], [.25, -1, 0], r, t, k); }
// both hands under a ball of roots; side 1: the left one
export function ballGrip(r, k, side) { const s = side ? 1 : -1, n = V(s * .93, .16, -.1).normalize(), z = V(-s * .12, -.42, .9).addScaledVector(n, -V(-s * .12, -.42, .9).dot(n)).normalize(), p = n.clone().multiplyScalar(r + .017 * k).addScaledVector(z, -.075 * k), x = n.clone().cross(z), f = { p: p.toArray(), x: x.toArray(), y: n.toArray(), z: z.toArray(), k }; return { p: f.p, y: f.y, z: f.z, a: fit(f, ball([0, 0, 0], r), OPEN, FIST, { left: !!side }) }; }
// flat hands on the earth
export const FLAT = [[-.1, .12, .1, .08], [.07, .12, .1, .06], [.01, .1, .1, .06], [-.05, .12, .1, .06], [-.13, .16, .12, .08]], SCOOP = [[.1, .3, .25, .2], [.03, .34, .32, .2], [0, .32, .34, .2], [-.03, .34, .34, .2], [-.07, .38, .34, .22]];
export { V, sin, cos, max, min, abs, box, join };
