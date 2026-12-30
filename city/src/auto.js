import { panelEdges } from './panel-edges.js';
import { rise } from './fastback.js';
import { arcTrim, turbine } from './arc-trim.js';
// The car one can touch: doors on their hinges, seats, a steering wheel, pedals, instruments with needles, wipers, lamps.
// The bodies are real models of 3D artists (CC BY, see README), without the marks of the makers. One car at a time is drawn like this;
// all others on the street are lighter (actors.js). Measures in metres: forward is +z, left is +x, the ground is 0.
import { rollHubs } from './vehicle-contact.js';
import { plate } from './cars.js';
import * as THREE from 'three';
import { crumple, far } from './metal.js';
import { gauge, sweep } from './gauges.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { A, has } from './asset.js';
import { pack, Pics } from './squeeze.js';
import { uni } from './mats.js';
import { MeshoptDecoder } from './unmesh.js';
import { sheen } from './sheen.js';
import { cloth, dial as dial2, CABIN, CLEAR } from './grand.js';
const { sin, cos, min, max, abs, PI, hypot, exp, round } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2 = PI / 180, GL = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), jobs = {};
const step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// lock: how far the steering wheel turns to one side; st: how far the front wheels then stand; seat: the hips, eye: the eyes of the driver;
// out/inn: the handles of the driver's door; key: the button that starts the engine; rim: radius of the steering wheel
export const SPEC = {
  e: { size: [1.88, 1.45, 4.871], r: .329, x: .767, zf: 1.572, zr: -1.293, lock: 400 * D2, st: .6, seat: [.36, .5, -.2], eye: [.372, 1.172, -.07], rim: .186, out: [.95, .842, -.17], inn: [.8, .72, .08], key: [.176, .782, .625], belt: [[.66, 1.08, -.36], [.12, .43, -.24], [.62, .3, -.3]], scr: [-.056, .913, .08, .997, .7305], dial: [.3615, .9495, .7485, .0415], gear: [0, .55, .42], sill: .42, roof: 1.33, floor: .235,
    sign: [[0, .629, 2.412, .098], [.359, .869, .4625, .029], [0, .96, -2.352, .05]], mir: [[.024, 1.236, .368, .327, -.056, -.943, .254, .072, .33, .5], [.965, 1.023, .597, -.325, .171, -.93, .188, .114, .8, .3]], plate: [[0, .4025, 2.428, 0], [0, .793, -2.349, PI]], kmh: .915 * D2, rpm: 29.8 * D2 / 1000, inside: /leather|salon|panel|gauges/ },
  // the big sedan of tools/real.mjs: everything a point more exact, screens instead of needles
  s90: { v: 2, cal: 1, size: [1.88, 1.44, 4.996], r: .358, x: .815, zf: 1.612, zr: -1.33, lock: 400 * D2, st: .6, seat: [.385, .475, -.06], eye: [.385, 1.135, .05], rim: .18, out: [.915, .882, .05], inn: [.79, .7, .36], key: [.05, .62, .43], belt: [[.69, 1.07, -.27], [.12, .42, -.08], [.64, .3, -.16]], gear: [.05, .64, .555], sill: .42, roof: 1.4, floor: .203, foot: [[.26, .25, .79], [.42, .31, .8]],
    mir: [[0, 1.257, .4085, 0, -.03, -1, .19, .05, .33, .5], [.9, 1.062, .569, -.2195, 0, -.9756, .165, .1, .8, .3]], plate: [[0, .435, 2.512, 0], [0, .5, -2.428, PI]], inside: CABIN },
  // the small electric car, the first one a hero can buy: cameras instead of mirrors, their pictures on two small screens
  he: { v: 2, cal: 1, ev: 1, size: [1.73, 1.51, 3.89], r: .3248, x: .733, zf: 1.248, zr: -1.257, lock: 400 * D2, st: .62, seat: [.33, .575, -.21], eye: [.33, 1.245, -.07], rim: .163, out: [.848, .855, -.17], inn: [.655, .9, .24], key: [.179, .955, .5], belt: [[.6, 1.17, -.37], [.1, .6, -.27], [.6, .42, -.3]], gear: [0, .66, .2], sill: .5, roof: 1.44, floor: .375, foot: [[.158, .545, .64], [.28, .54, .62]], px: { cluster: [1024, 510], screen: [1200, 225] }, mir: [], plate: [[0, .44, 1.938, 0], [0, .46, -1.897, PI]], inside: CABIN },
};
// which body belongs to which kind of car of the street
export const BODY = { lux: 'e', grand: 's90', mini: 'he' };
export const bodyOf = k => { const b = BODY[k]; return b && has('m/r_' + b + '.glb') ? b : null; };
// Process the cached driver asset once, before creating any articulated
// instances. Keep authored split normals, transformed by inverse transpose.
function fastback(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), step = .001;
  for (const part of root.children) {
    if (!/^(body|hood|trunk|dFL|dFR|dRL|dRR)$/.test(part.name)) continue;
    part.traverse(m => {
      if (!m.isMesh) return;
      const g = m.geometry, pos = g.attributes.position, norm = g.attributes.normal;
      const mat = m.matrixWorld, inv = mat.clone().invert();
      const normal = new THREE.Matrix3().getNormalMatrix(mat);
      const back = new THREE.Matrix3().getNormalMatrix(inv);
      const panel = m.material.name === 'body' && part.name !== 'body' && g.index;
      const u = panel && new Float32Array(pos.count), w = panel && new Float32Array(pos.count);
      const xyz = new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
      const ns = new THREE.BufferAttribute(new Int16Array(pos.count*3),3,true);
      for (let i=0; i<pos.count; i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(mat);
        n.fromBufferAttribute(norm,i);
        const {x,y,z} = v, dy = rise(x,y,z);
        if (panel) {
          const door = part.name.startsWith('d');
          u[i] = door ? z : x;
          w[i] = door ? y : part.name === 'trunk' ? (z+y)*.7071 : z;
        }
        if (dy || y > .5 && (z > 1.2 || z < -.15)) {
          n.applyNormalMatrix(normal);
          const h = n.y/(step+rise(x,y+step,z)-dy);
          n.set(n.x-h*(rise(x+step,y,z)-dy),h*step,n.z-h*(rise(x,y,z+step)-dy)).applyNormalMatrix(back);
          v.y += dy;
        }
        v.applyMatrix4(inv);
        xyz.setXYZ(i,v.x,v.y,v.z);
        ns.setXYZ(i,n.x,n.y,n.z);
      }
      if (m.material.name === 'body') {
        const edges = panel ? panelEdges(u,w,g.index.array) : new Uint16Array(4*pos.count).fill(65535);
        g.setAttribute('panelEdge',new THREE.BufferAttribute(edges,4));
      }
      g.setAttribute('position',xyz);
      g.setAttribute('normal',ns);
      g.boundingBox = g.boundingSphere = null;
    });
  }
}
const file = (id, lite) => jobs[id] ||= GL.loadAsync(A('m/r_' + id + (lite && has('m/r_' + id + 'm.glb') ? 'm' : '') + '.glb')).then(g => { if (id === 's90') fastback(g.scene); pack(g.scene); return g.scene; }).catch(e => { delete jobs[id]; throw e; });
// glass: the reflection stays strong although one looks through it
const GLASS = 'vec3 gs = totalSpecular; float gm = max(gs.r, max(gs.g, gs.b)); gs /= 1. + max(0., gm - 1.6) * .42; float gf = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.); float ga = mix(diffuseColor.a, 1., gf * .75); gl_FragColor = vec4(totalDiffuse * ga + gs + totalEmissiveRadiance, ga);';
export class Auto {
  static async load(scene, id, r, lite) { const s = await file(id, lite); return new Auto(scene, id, s, r); }
  // a simple body throws the shadow for all these parts
  shade(geo) { const m = this.sm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.castShadow = true; this.free.push(m.material); this.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); for (const k of ['dFL', 'dFR']) this.p[k]?.traverse(o => { if (o.isMesh && o.material.name === 'body') o.castShadow = true; }); this.b.add(m); }
  // what cannot be seen from the seat is not drawn: wheels, lamps, grille, the tail of the car
  within(on) { if (this.inn1 === on || this.S.v !== 2) return; this.inn1 = on; for (const h of this.hub) h.h.visible = !on; if (this.p.trunk) this.p.trunk.visible = !on; this.p.body?.traverse(o => { if (o.isMesh && /^(tail|tailglow|taildiff|tailglass|turnR|turnF|turnM|head|drl|lampglass|gloss|steel)$/.test(o.material.name)) o.visible = !on; }); }
  constructor(scene, id, src, r) {
    this.scene = scene; this.id = id; this.S = SPEC[id]; const S = this.S, g = this.g = new THREE.Group(), b = this.b = new THREE.Group(); g.add(b); g.rotation.order = 'YXZ'; b.rotation.order = 'YXZ'; this.p = {}; this.mats = {}; this.free = []; const M = new Map();
    this.u = { uCar: { value: new THREE.Matrix4() }, uBrk: { value: 0 }, uNt: { value: 0 }, uInd: { value: new THREE.Vector2() }, uRev: { value: 0 }, uHl: { value: 0 } };
    src.updateMatrixWorld(true); const IM = new THREE.Matrix4(); for (const n of src.children) { const o = new THREE.Group(); o.position.copy(n.position); o.name = n.name; IM.copy(n.matrixWorld).invert(); n.traverse(m => { if (!m.isMesh) return; const q = new THREE.Mesh(m.geometry, this.mat(m.material, M)); q.applyMatrix4(IM.clone().multiply(m.matrixWorld)); const mn = q.material.name, two = S.v === 2, cl = two ? CLEAR.test(mn) : /glass/.test(mn); q.castShadow = two ? !cl && !CABIN.test(mn) : !/glass|leather|gauges|panel/.test(mn); q.receiveShadow = true; if (cl) q.renderOrder = mn === 'glass' ? 5 : 4; o.add(q); }); this.p[n.name] = o; if (!/^(wheel|brake|disk)$/.test(n.name)) b.add(o); }
    // four wheels from one; the right ones are its mirror
    this.hub = [[1, S.zf], [-1, S.zf], [1, S.zr], [-1, S.zr]].map(([s, z], i) => { const h = new THREE.Group(), t = new THREE.Group(), q = new THREE.Group(); h.position.set(s * S.x, S.r, z); h.add(t); t.scale.x = s; for (const k of ['wheel', 'disk']) if (this.p[k]) { const c = this.p[k].clone(); c.position.set(0, 0, 0); q.add(c); } t.add(q); if (this.p.brake) { const c = this.p.brake.clone(); c.position.set(0, 0, 0); if (i > 1 && !S.cal) c.rotation.y = PI, c.position.x = 0, c.scale.x = -1; t.add(c); } g.add(h); return { h, t, q }; });
    for (const k of ['wheel', 'disk', 'brake']) delete this.p[k];
    if (id === "s90") { this.trimLights = arcTrim(this); turbine(this); }
    this.axis = this.tilt(); this.lampsAt(); this.door = ['dFL', 'dFR', 'dRL', 'dRR'].map((k, i) => ({ o: this.p[k], s: i % 2 ? 1 : -1, a: 0, v: 0, to: 0 })); this.lid = { hood: { a: 0, to: 0 }, trunk: { a: 0, to: 0 } }; this.sw = 0; this.wip = 0; this.wipT = 0; this.nd = { spd: 0, rpm: 0, fuel: 0, tmp: 0 }; this.on = 0; this.screens(r); this.beltMesh(); this.marks(); scene.add(g); g.visible = false;
  }
  mat(m, M) {
    if (M.has(m)) return M.get(m); const n = m.name, S = this.S; let q; if (S.v === 2) { q = cloth(this, m); const old = q.onBeforeCompile; q.onBeforeCompile = (s, r) => { Object.assign(s.uniforms, this.u); old.call(q, s, r); }; q.name = n; M.set(m, q); this.mats[n] = q; this.free.push(q); return q; } if (n === 'body') { q = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .5, roughness: .4, clearcoat: 1, clearcoatRoughness: .035, aoMap: m.aoMap, aoMapIntensity: .9, envMapIntensity: 1.15 }); this.paintM = q; }
    else if (/glass/.test(n)) { q = new THREE.MeshPhysicalMaterial({ color: n === 'glass' ? 0x0a1411 : 0xffffff, map: n === 'glass' ? null : m.map, normalMap: n === 'glass' ? null : m.normalMap, metalness: 0, roughness: n === 'glass' ? .015 : .08, transparent: true, opacity: n === 'glass' ? .3 : .5, envMapIntensity: 1.5, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', GLASS); }; q.customProgramCacheKey = () => 'autoglass'; if (n === 'glass') this.glassM = q; }
    else { q = m.clone(); q.envMapIntensity = 1; q.transparent = false; q.alphaTest = 0; q.depthWrite = true; if (S.inside.test(n)) { q.emissiveMap = q.map; q.emissive = new THREE.Color(0, 0, 0); (this.cabM ||= []).push(q); q.envMapIntensity = .75; /* what is light grey in the picture is brushed metal: it lives from what it mirrors, not from the light of the cabin */ if (/panel|gauges/.test(n)) { const K = /panel/.test(n) ? .2 : .5; q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(1., ' + K.toFixed(2) + ', smoothstep(.3, .52, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));'); }; q.customProgramCacheKey = () => 'cabin' + K; } } if (n === 'chrome') { q.metalness = 1; q.roughness = .12; q.envMapIntensity = 1.3; } if (n === 'tires') { q.envMapIntensity = .5; } if (n === 'lights') this.lamp(q); }
    /* thin bright edges would sparkle: no point of the body shines brighter than this */ if (!/glass/.test(n)) { const a = q.onBeforeCompile, k = q.customProgramCacheKey, L = n === 'chrome' ? '1.5' : '2.6'; q.onBeforeCompile = (s, r) => { a.call(q, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(' + L + '));\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => k.call(q) + 'c' + L; }
    { const a = q.onBeforeCompile, k = q.customProgramCacheKey; q.onBeforeCompile = (s, r) => { a.call(q, s, r); sheen(s); }; q.customProgramCacheKey = () => k.call(q) + 'sh'; } q.name = n; M.set(m, q); this.mats[n] = q; this.free.push(q); return q;
  }
  // the lamps know by their colour what they are: red burns at night and when braking, orange blinks, pale glass in front is the headlight
  lamp(q) { q.emissive = new THREE.Color(0, 0, 0); q.emissiveMap = null; const u = this.u; q.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; uniform mat4 uCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = (uCar * modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBrk, uNt, uRev, uHl; uniform vec2 uInd; varying vec3 vCar;').replace('#include <emissivemap_fragment>', `vec3 lc = diffuseColor.rgb; float lr = smoothstep(.03, .09, lc.r - lc.g * 2.4) * step(lc.g, .06), lo = smoothstep(.2, .4, lc.r) * step(.02, lc.g) * step(lc.b, .03), lw = smoothstep(.1, .3, lc.b); totalEmissiveRadiance += vec3(2.6, .05, .03) * lr * (uBrk * 1.6 + uNt * .5) + vec3(3.6, 1.2, .05) * lo * (vCar.x > 0. ? uInd.x : uInd.y) + vec3(1.5, 1.45, 1.35) * lw * uHl * step(0., vCar.z) + vec3(1.2) * lw * uRev * step(vCar.z, 0.);`); }; q.customProgramCacheKey = () => 'autolamp'; }
  paint(c) { if (this.paintM) { this.paintM.color.setRGB(c[0], c[1], c[2]); const l = max(...c), sat = l - min(...c); this.paintM.metalness = l > .85 ? .12 : l < .09 ? .3 : sat > .3 ? .35 : .6; this.paintM.roughness = l > .85 ? .3 : .38;
    if (this.trimLights) {
      this.paintM.metalness = l > .85 ? .18 : .36;
      this.paintM.roughness = .19;
      this.paintM.clearcoatRoughness = .045;
      this.paintM.envMapIntensity = 1.45;
    } } }
  // the axis of the steering column: across the flat of the rim, towards the driver
  tilt() { const L = []; this.p.steer?.updateMatrixWorld(true); this.p.steer?.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position, v = V(); m.updateMatrix(); for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrix); if (v.length() > .15) L.push(v.clone()); } }); let b = V(0, .4, -.9), w = 9; for (let t = 0; t < 60; t += .5) { const n = V(0, sin(t * D2), -cos(t * D2)); let lo = 9, hi = -9; for (const v of L) { const d = v.dot(n); lo = min(lo, d); hi = max(hi, d); } if (hi - lo < w) { w = hi - lo; b = n; this.rimAt = (hi + lo) / 2; } } if (!L.length) this.rimAt = 0; return b; }
  // places of the lamps for the glow at night
  lampsAt() { const S = this.S; this.lampP = [[S.size[0] * .36, .68, S.size[2] / 2 - .35], [-S.size[0] * .36, .68, S.size[2] / 2 - .35]]; }
  // our own round mark where the maker had his, and the number plates of the country
  marks() { const S = this.S, t = new Pics().load('/icons/icon-192.png'); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, metalness: .55, roughness: .3, envMapIntensity: 1.2 }); this.free.push(m, t); (S.sign || []).forEach(([x, y, z, r], i) => { if (i === 1) { // the hub of the steering wheel stays plain: a thin steel ring and leather, no mark
      const p = this.p.steer.position, h = new THREE.Group(), L = new THREE.LatheGeometry([[0, .0035], [r * .5, .0031], [r * .86, .0016], [r * .9, 0]].map(q => new THREE.Vector2(...q)).reverse(), 40), R = new THREE.TorusGeometry(r * .955, r * .035, 10, 48), lm = new THREE.MeshStandardMaterial({ color: 0x5f3115, roughness: .62, envMapIntensity: .5 }), rm = new THREE.MeshStandardMaterial({ color: 0xa9adb0, roughness: .3, metalness: 1, envMapIntensity: .6 }), a = new THREE.Mesh(L, lm); a.rotation.x = PI / 2; h.add(a, new THREE.Mesh(R, rm)); h.position.set(x - p.x, y - p.y, z - p.z); h.quaternion.setFromUnitVectors(V(0, 0, 1), this.axis); this.p.steer.add(h); this.free.push(L, R, lm, rm); (this.cabM ||= []).push(lm); lm.emissiveMap = null; lm.emissive = new THREE.Color(0, 0, 0); this.hub1 = lm; return; }
    const g = new THREE.CircleGeometry(r, 40), q = new THREE.Mesh(g, m); this.free.push(g); if (i) { const p = this.p.trunk.position; q.position.set(x - p.x, y - p.y, z - p.z); q.rotation.set(.32, PI, 0, 'YXZ'); this.p.trunk.add(q); } else { q.position.set(x, y, z); q.rotation.x = -.12; this.b.add(q); } }); }
  // what is behind the car, in the mirror of the cabin and in the left one: one shared rear view for all three mirrors, the wrong way round as in life
  glassOf(tex) { if (this.mr) return; tex.wrapS = THREE.RepeatWrapping; if (this.S.v === 2) { this.mr = []; this.b.traverse(q => { const k = { mir0: [.33, .5], mir1: [.8, .3], mir2: [.2, .3] }[q.material?.name]; if (!k) return; const U = q.geometry.attributes.uv, a = new Float32Array(U.count * 2); for (let i = 0; i < U.count; i++) { a[i * 2] = k[0] + (U.getX(i) - .5) * k[1]; a[i * 2 + 1] = U.getY(i); } const g = q.geometry.clone(); g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xf3f6f8 }), o = new THREE.Mesh(g, m); o.position.copy(q.position); o.quaternion.copy(q.quaternion); o.scale.copy(q.scale); q.parent.add(o); this.free.push(g, m); this.mr.push(o); o.userData.old = q; }); return; } this.mr = (this.S.mir || []).map(([x, y, z, a, b, c, w, h, u, k]) => { const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv, m = new THREE.MeshBasicMaterial({ map: tex, color: 0xf3f6f8 }), q = new THREE.Mesh(g, m), n = new THREE.Vector3(a, b, c).normalize(), r = new THREE.Vector3(0, 1, 0).cross(n).normalize(); for (let i = 0; i < 4; i++) U.setX(i, u + (.5 - U.getX(i)) * k); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, n.clone().cross(r), n)); q.position.set(x, y, z).addScaledVector(n, .0025); this.b.add(q); this.free.push(g, m); return q; }); }
  // front and rear plate, as the city of the hero has them; seed keeps the number of this car
  plates(city, seed) { const S = this.S; if (!S.plate) return; const c = this.pc ||= document.createElement('canvas'), W = 512, H = 112; c.width = W; c.height = H * 2; const g = c.getContext('2d'); for (const q of [0, 1]) { let n = seed; plate(g, 0, q * H, W, H, city, () => (n = n * 16807 % 2147483647) / 2147483647, !!S.ev, q === 1); } if (!this.pt) { const t = this.pt = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, envMapIntensity: .8 }); this.free.push(t, m); S.plate.forEach(([x, y, z, a]) => { const e = new THREE.PlaneGeometry(.52, .112), u = e.attributes.uv, q = new THREE.Mesh(e, m); for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * .5 + (a ? 0 : .5)); this.free.push(e); q.position.set(x, y, z); q.rotation.set(a ? .12 : -.1, a, 0, 'YXZ'); this.b.add(q); }); } this.pt.needsUpdate = true; }
  // the screen in the middle shows the way, the round one behind the wheel the speed, the gear and what is missing
  screens() {
    const S = this.S, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext('2d'), t }; }, face = (geo, s) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: s.t, toneMapped: true, transparent: geo.type === 'CircleGeometry' })); m.rotation.y = PI; this.b.add(m); this.free.push(m.material, m.geometry, s.t); return m; };
    // the parts of the cabin meet with hair-thin gaps: on a telephone the bright street shone through them as white points. A black wall behind the dashboard and under the floor closes them
    if (S.v === 2) { const m = new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide }), w = S.size[0] - .34, zw = S.zf - S.r - .16, top = S.eye[1] - .235, add = (a, b, x, y, z, rx, ry) => { const g = new THREE.PlaneGeometry(a, b), q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.castShadow = q.receiveShadow = false; this.b.add(q); this.free.push(g); }; this.free.push(m); add(w, top - S.floor, 0, (top + S.floor) / 2, zw, 0, 0); add(w, 2.4, 0, S.floor - .035, zw - 1.2, PI / 2, 0); }
    if (S.scr) { const [x0, y0, x1, y1, z] = S.scr, s = this.scr = mk(512, 316); s.m = face(new THREE.PlaneGeometry(x1 - x0, y1 - y0), s); s.m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); }
    if (S.dial) { const [x, y, z, r] = S.dial, s = this.dial = mk(256, 256); s.m = face(new THREE.CircleGeometry(r, 40), s); s.m.position.set(x, y, z); }
  }
  showDial(o) {
    if (this.S.v === 2) return dial2(this, o); const s = this.dial; if (!s) return; const now = performance.now(); if (o.on && !this.onT) this.onT = now; if (!o.on) this.onT = 0; const T = o.on ? (now - this.onT) / 1000 : 9, w = o.on ? sweep(T) : null, k = [o.kmh, o.gear, o.txt, o.on, o.warn, w === null ? 0 : w.toFixed(2)].join(); if (s.k === k) return; s.k = k; const g = s.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 256, 256); gauge(g, 128, 128, 126, { v: w !== null ? w * 260 : o.on ? o.kmh : 0, max: 260, step: 20, unit: o.unit || 'km/h', light: o.on ? 1 : .12, big: o.on && w === null ? o.kmh : undefined });
    if (o.on && w === null) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e9c878'; g.font = '800 25px "DM Sans",Arial,sans-serif'; g.fillText(o.gear, 128, 88); if (o.warn || o.txt) { g.fillStyle = o.warn ? '#ff6a4d' : '#3ee07f'; g.font = '700 23px "DM Sans",Arial,sans-serif'; g.fillText(o.warn || o.txt, 128, 62); } } s.t.needsUpdate = true;
  }
  showMap(src, title, sub) { const s = this.scr; if (!s) return; const g = s.g, W = s.W || 512, H = s.H || 316; g.fillStyle = '#0c1712'; g.fillRect(0, 0, W, H); if (this.on && src) { const k = src.width * .62; g.save(); g.drawImage(src, (src.width - k) / 2, (src.height - k * H / W) / 2, k, k * H / W, 0, 0, W, H); g.restore(); if (title) { g.fillStyle = 'rgba(8,20,14,.82)'; g.fillRect(0, H - 58, W, 58); g.fillStyle = '#f5f2e6'; g.font = '600 26px "DM Sans",Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText(title, 18, H - 30, W - 150); if (sub) { g.textAlign = 'right'; g.fillStyle = '#e9c878'; g.fillText(sub, W - 18, H - 30); g.textAlign = 'left'; } } } s.t.needsUpdate = true; }
  // the belt: a flat band from the pillar over the shoulder to the buckle and across the lap
  beltMesh() { const n = 24, g = this.bg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3 * 2), 3)); const I = []; for (const o of [0, n * 2]) for (let i = 0; i < n - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.bn = n; const m = this.belt = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .8, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; m.castShadow = false; this.b.add(m); this.free.push(g, m.material); }
  // u: 0 rolled up, 1 closed; hand: where the hand holds the tongue; c: how far the chest is from the seat
  strap(u, hand, chest) { const B = this.S.belt, m = this.belt; m.visible = u > .02 && !!B; if (!m.visible) return; const top = V(...B[0]), low = V(...B[2]), end = hand || V(...B[1]), n = this.bn, P = this.bg.attributes.position, put = (o, L, w) => { for (let i = 0; i < n; i++) { const p = L(i / (n - 1)), q = L(min(1, i / (n - 1) + .02)), d = q.clone().sub(L(max(0, i / (n - 1) - .02))).normalize(), s = d.cross(V(0, .25, 1)).normalize().multiplyScalar(w); P.setXYZ(o + i * 2, p.x + s.x, p.y + s.y, p.z + s.z); P.setXYZ(o + i * 2 + 1, p.x - s.x, p.y - s.y, p.z - s.z); } }, ch = chest || V(.36, .85, .0), arc = (a, b, c) => t => { const s = 1 - t; return a.clone().multiplyScalar(s * s).addScaledVector(c, 2 * s * t).addScaledVector(b, t * t); }; const mid = top.clone().lerp(end, .45); mid.z = max(mid.z, ch.z + .46 * u); mid.x = top.x + (end.x - top.x) * .4; put(0, arc(top, end, mid.addScaledVector(V(0, .05, .12), u)), .023); const lap = low.clone().lerp(end, .5); lap.y += .3 * u; lap.z += .72 * u; put(n * 2, arc(low, end, lap), .023); P.needsUpdate = true; this.bg.computeVertexNormals(); }
  // o: the car of the street (place, lean, wheels), y: height of the ground
  place(o, y, dt, E = {}) {
    const S = this.S, g = this.g; g.visible = true; g.position.set(o.x, y + (o.gy || 0), o.z); g.rotation.set(-(o.gp || 0), o.h, o.gr || 0, 'YXZ'); const b = this.b; b.position.y = o.hy || 0; b.rotation.set(-(o.pi || 0), 0, o.ro || 0);
    const st = max(-S.st, min(S.st, o.st || 0)), distance = o.sp || 0;
    rollHubs(this.hub, S, st, distance - (this.lastDistance ?? distance), o.sus);
    this.lastDistance = distance;
    this.sw = o.sw ?? st / S.st * S.lock; if (this.p.steer) this.p.steer.quaternion.setFromAxisAngle(this.axis, this.sw); if (this.p.gas) this.p.gas.rotation.x = (E.gas || 0) * .2; if (this.p.brk) this.p.brk.rotation.x = -(E.brk || 0) * .2;
    for (const d of this.door) swing(d, dt); for (const k in this.lid) { const l = this.lid[k]; l.a += (l.to - l.a) * min(1, dt * 4); if (this.p[k]) this.p[k].rotation.x = k === 'hood' ? -l.a : l.a; }
    const N = this.nd, on = this.on, e = 1 - exp(-dt * 9), kmh = abs(o.v || 0) * 3.6; N.spd += ((on ? E.sweep ? 260 * E.sweep : kmh : 0) - N.spd) * (E.sweep ? 1 - exp(-dt * 14) : e); N.rpm += ((on ? E.sweep ? 7600 * E.sweep : E.rpm || 0 : 0) - N.rpm) * (E.sweep ? 1 - exp(-dt * 14) : 1 - exp(-dt * 12)); N.fuel += ((on ? E.fuel ?? .8 : 0) - N.fuel) * e * .4; N.tmp += ((on ? .62 : 0) - N.tmp) * e * .3; const P = this.p; if (P.nSpd) P.nSpd.rotation.z = N.spd * S.kmh; if (P.nRpm) P.nRpm.rotation.z = N.rpm * S.rpm; if (P.nFuel) P.nFuel.rotation.z = N.fuel * 63.5 * D2; if (P.nTmp) P.nTmp.rotation.z = -N.tmp * 68 * D2;
    this.within(!!E.seat && !this.door.some(d => d.a > .02));
    // wipers in the rain
    this.wipT += dt * (E.rain > .1 ? 1 : 0); const w = E.rain > .1 || this.wip > .02 ? (1 - cos(this.wipT * 4.6)) / 2 : 0; this.wip = w; if (P.wipL) P.wipL.quaternion.setFromAxisAngle(WN, w * 1.42); if (P.wipR) P.wipR.quaternion.setFromAxisAngle(WN, w * 1.36);
    const u = this.u, nt = uni.uNight.value; this.trimLights?.(nt, E.on && (E.brk > .03 || o.br) ? 1 : 0); u.uBrk.value = E.on ? E.brk > .03 || o.br ? 1 : 0 : 0; u.uNt.value = E.on ? .25 + nt * .75 : 0; u.uHl.value = E.on ? .25 + nt * 2.2 : 0; u.uRev.value = E.gear === 'R' ? 1 : 0; const bl = (E.t * 1.45) % 1 < .55 ? 1 : 0; u.uInd.value.set(E.ind === 1 || E.ind === 2 ? bl : 0, E.ind === -1 || E.ind === 2 ? bl : 0); const fill = (1 - nt) * (E.seat ? 1.05 : this.trimLights ? .12 : .5) * (1 - (E.gloom || 0) * .4) + nt * (E.dome ? .5 : on ? .1 : .012); for (const m of this.cabM || []) m === this.hub1 ? m.emissive.copy(m.color).multiplyScalar(fill) : m.emissive.setScalar(fill * (m.name === 'inside_gauges' ? 1 + nt * 3 * on : 1)); if (this.glassM) this.glassM.opacity = E.seat ? .1 : .3; if (this.mats.chrome) { const h = this.mats.chrome; this.chr ||= h.color.clone(); h.envMapIntensity = E.seat ? .5 : 1.3; h.roughness = E.seat ? .34 : .12; h.color.copy(this.chr).multiplyScalar(E.seat ? .4 : 1); } b.updateWorldMatrix(true, false); u.uCar.value.copy(b.matrixWorld).invert(); for (const q of this.mr || []) { q.visible = !!E.seat; if (q.userData.old) q.userData.old.visible = !E.seat; }
  }
  // a point of the car in the world; with the lean of the body
  at(x, y, z, out = V()) { this.b.updateWorldMatrix(true, false); return out.set(x, y, z).applyMatrix4(this.b.matrixWorld); }
  // a handle moves with its door
  handle(i, p) { const d = this.door[i], h = d.o.position, x = p[0] * (i % 2 ? -1 : 1) - h.x, z = p[2] - h.z, a = d.s * d.a; return [h.x + x * cos(a) + z * sin(a), p[1], h.z - x * sin(a) + z * cos(a)]; }
  // a blow at x, y, z (metres in the car) that pushes to nx, nz, d metres deep: only the sheet metal round it gives way
  dent(x, y, z, nx, nz, d) { const r = far(d), blow = { x, y, z, nx, nz, d }, pp = [0, 0, 0], bb = [0, 0, 0];
    const v = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
    for (const k in this.p) { if (/^(steer|gas|brk|park|n[A-Z]|wip)/.test(k)) continue; const P = this.p[k]; for (const m of P.children) { if (!m.isMesh || m === this.sm || (this.S.v === 2 ? CABIN.test(m.material.name) || /cluster|screen|mir\d|crystal|pedal/.test(m.material.name) : /leather|gauges|panel|bottom/.test(m.material.name))) continue; M.makeTranslation(P.position.x, P.position.y, P.position.z).multiply(m.matrix); let G = m.geometry; const A0 = G.attributes.position; if (!G.userData.soft) { const g = new THREE.BufferGeometry(), n = A0.count, p = new Float32Array(n * 3), o = new Float32Array(n * 3), q = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < n; i++) { v.fromBufferAttribute(A0, i).applyMatrix4(M); p.set([v.x, v.y, v.z], i * 3); v.fromBufferAttribute(G.attributes.normal, i).applyMatrix3(q).normalize(); o.set([v.x, v.y, v.z], i * 3); } let hit = false; for (let i = 0; i < n && !hit; i++) hit = hypot(p[i * 3] - x, p[i * 3 + 1] - y, p[i * 3 + 2] - z) < r; if (!hit) continue; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o, 3)); for (const k of ['uv', 'color']) if (G.attributes[k]) g.setAttribute(k, G.attributes[k]); g.setIndex(G.index); g.userData.soft = p.slice(); this.free.push(g); m.geometry = G = g; m.position.set(-P.position.x, -P.position.y, -P.position.z); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); }
      const p = G.attributes.position.array, B = G.userData.soft, N = G.attributes.normal.array; let n = 0; const T = new Set(), glass = /glass/.test(m.material.name); for (let i = 0; i < p.length; i += 3) { if (abs(p[i] - x) > r || abs(p[i + 2] - z) > r) continue; for (let k = 0; k < 3; k++) { pp[k] = p[i + k]; bb[k] = B[i + k]; } const c = crumple(pp, bb, blow, .46, glass ? .3 : 1); if (!c) continue; const [X, Y, Z] = c; p[i] = X; p[i + 1] = Y; p[i + 2] = Z; T.add(i / 3); n++; } if (!n) continue;
      const J = G.index.array, S = new Map(); for (let t = 0; t < J.length; t += 3) { const a = J[t], b = J[t + 1], c = J[t + 2]; if (!T.has(a) && !T.has(b) && !T.has(c)) continue; const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const q of [a, b, c]) if (T.has(q)) { const s = S.get(q) || S.set(q, [0, 0, 0]).get(q); s[0] += f[0]; s[1] += f[1]; s[2] += f[2]; } } for (const [q, s] of S) { const l = hypot(...s) || 1, g = q * 3, a = [0, 1, 2].map(k => s[k] / l * .82 + N[g + k] * .18), e = hypot(...a) || 1; N[g] = a[0] / e; N[g + 1] = a[1] / e; N[g + 2] = a[2] / e; } G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; } } void I;
  }
  // the garage beats everything straight again
  mend() { for (const k in this.p) for (const m of this.p[k].children) { const G = m.geometry; if (!G?.userData.soft) continue; G.attributes.position.array.set(G.userData.soft); G.attributes.position.needsUpdate = true; G.computeVertexNormals(); } }
  drop() { this.scene.remove(this.g); for (const f of this.free) f.dispose(); }
}
const WN = V(0, .84, .54);
export { step, round, hypot };

export function swing(d, dt) { const h = min(dt, .05); d.v += ((d.to - d.a) * (d.k || 60) - d.v * (d.c || 13)) * h; d.a = max(0, d.a + d.v * h); if (d.a === 0 && d.v < 0) d.v = 0; if (d.o) d.o.rotation.y = d.s * d.a; }
