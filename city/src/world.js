// Everything you see: valley, sky and light, roads, buildings, trees, cars, camera.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { N, T, HALF, RIVER, rng, fbm, step, riverX, riverD, height, cx, inside, isWater } from './land.js';
import { M, uni, tex, canvasTex } from './mats.js';
import { model, variants, tree, car, streetLamp, TINTS } from './build.js';
import { DIRS, key } from './sim.js';
const { sin, cos, PI, min, max, abs } = Math, D = THREE.MathUtils.degToRad, Y = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
const mat = (x, y, z, r = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, r), new THREE.Vector3(s, sy, s));

// copies of one model, drawn in a single call per material
class Pool {
  constructor(scene, geo, mats, cap = 24, tinted = false, shadow = true) { this.scene = scene; this.src = geo; this.mats = mats; this.tinted = tinted; this.shadow = shadow; this.ids = []; this.mk(cap); }
  mk(cap) { const g = this.src.clone(), o = this.mesh; if (this.tinted) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); if (o) a.array.set(o.geometry.attributes.aTint.array); g.setAttribute('aTint', a); } const m = new THREE.InstancedMesh(g, this.mats, cap); if (o) { m.instanceMatrix.array.set(o.instanceMatrix.array); this.scene.remove(o); o.dispose(); } m.count = this.ids.length; m.castShadow = this.shadow; m.receiveShadow = true; m.frustumCulled = false; this.mesh = m; this.cap = cap; this.scene.add(m); }
  add(id, mx, c) { if (this.ids.length >= this.cap) this.mk(this.cap * 2); const i = this.ids.push(id) - 1; this.mesh.count = i + 1; this.set(i, mx, c); return i; }
  set(i, mx, c) { this.mesh.setMatrixAt(i, mx); this.mesh.instanceMatrix.needsUpdate = true; if (c && this.tinted) { const a = this.mesh.geometry.attributes.aTint; a.setXYZ(i, ...c); a.needsUpdate = true; } }
  del(id) { const i = this.ids.indexOf(id); if (i < 0) return; const l = this.ids.length - 1; if (i !== l) { this.mesh.getMatrixAt(l, m4); this.mesh.setMatrixAt(i, m4); if (this.tinted) { const a = this.mesh.geometry.attributes.aTint; a.setXYZ(i, a.getX(l), a.getY(l), a.getZ(l)); a.needsUpdate = true; } this.ids[i] = this.ids[l]; } this.ids.pop(); this.mesh.count = l; this.mesh.instanceMatrix.needsUpdate = true; }
}

export class World {
  constructor(canvas, high) {
    this.canvas = canvas; this.high = high;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, 2, 5200);
    s.fog = new THREE.FogExp2(0xbfd0dc, .00042);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(high ? 4096 : 2048, high ? 4096 : 2048); sh.camera.near = 10; sh.camera.far = 1200; sh.bias = -.0004; sh.normalBias = .5; s.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0x9fb8d8, 0x54503f, .25); s.add(this.hemi);
    this.sky = new Sky(); this.sky.scale.setScalar(4800); s.add(this.sky); const u = this.sky.material.uniforms; u.cloudCoverage.value = .42; u.cloudDensity.value = .5; u.cloudElevation.value = .42; u.mieDirectionalG.value = .8; u.showSunDisc.value = true;
    this.stars(); this.pm = new THREE.PMREMGenerator(r); this.envScene = new THREE.Scene(); this.envSky = new Sky(); this.envSky.scale.setScalar(4000); Object.assign(this.envSky.material.uniforms.showSunDisc, { value: false }); this.envScene.add(this.envSky); this.envNight = new THREE.Mesh(new THREE.SphereGeometry(3000, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0c1626, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false })); this.envScene.add(this.envNight);
    this.land(); this.river(); this.pools = {}; this.meta = {}; this.anim = []; this.forest(); this.roads = new Map(); this.roadMesh = null;
    const L = streetLamp(); this.lamps = new Pool(s, L.geo, L.mats, 64); this.cars = [0, 1, 2].map(k => { const c = car(k); return new Pool(s, c.geo, c.mats, 24, true); }); this.fleet = [];
    const gt = canvasTex(128, 128, (g, w) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,214,150,1)'); a.addColorStop(.18, 'rgba(255,200,125,.5)'); a.addColorStop(.42, 'rgba(255,180,95,.16)'); a.addColorStop(.7, 'rgba(255,170,80,.035)'); a.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = a; g.fillRect(0, 0, w, w); });
    this.poolMat = new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const pg = new THREE.PlaneGeometry(30, 30); pg.rotateX(-PI / 2); this.light = new Pool(s, pg, this.poolMat, 64, false, false);
    this.glowMat = new THREE.PointsMaterial({ map: gt, size: 5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }); this.glow = new THREE.Points(new THREE.BufferGeometry(), this.glowMat); this.glow.frustumCulled = false; s.add(this.glow);
    const sq = canvasTex(64, 64, (g, w) => { g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.roundRect(3, 3, 58, 58, 9); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.stroke(); });
    const tg = new THREE.PlaneGeometry(T * .96, T * .96); tg.rotateX(-PI / 2); this.spots = new Pool(s, tg, new THREE.MeshBasicMaterial({ map: sq, color: 0xf1cf74, transparent: true, opacity: .62, depthWrite: false, fog: false }), 128, false, false); this.spots.mesh.renderOrder = 3;
    this.mark = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: sq, transparent: true, depthWrite: false, fog: false })); this.mark.visible = false; this.mark.renderOrder = 4; s.add(this.mark);
    this.view = { x: -40, z: 20, d: 330, a: .72, tx: -40, tz: 20, td: 330, ta: .72 }; this.day = .3; this.envAt = 9; this.sh = 0;
    this.quality(high); this.resize(); this.light0();
  }
  quality(high) {
    this.high = high; this.r.setPixelRatio(min(devicePixelRatio || 1, high ? 2 : 1.6)); this.comp = null;
    if (high) { const w = innerWidth, h = innerHeight, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), c = this.comp = new EffectComposer(this.r, rt); c.addPass(new RenderPass(this.scene, this.cam)); const ao = this.ao = new GTAOPass(this.scene, this.cam, w, h); ao.updateGtaoMaterial({ radius: 3.2, distanceExponent: 1.4, thickness: 2, scale: 1.25, samples: 12 }); ao.blendIntensity = .85; c.addPass(ao); this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .22, .5, .92); c.addPass(this.bloom); c.addPass(new OutputPass()); }
    const z = high ? 4096 : 2048; if (this.sun.shadow.mapSize.x !== z) { this.sun.shadow.mapSize.set(z, z); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } this.resize(); this.sh = 0;
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.r.getPixelRatio()); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.fov = w < h ? 46 : 36; this.cam.updateProjectionMatrix(); }
  stars() { const n = 1400, p = new Float32Array(n * 3), R = rng(5); for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.asin(R() * .97 + .03); p.set([cos(a) * cos(e) * 4300, sin(e) * 4300, sin(a) * cos(e) * 4300], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.starM = new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); this.scene.add(new THREE.Points(g, this.starM)); }
  land() {
    const S = this.high ? 330 : 220, P = 2.5, R = 2500, n = S + 1, pos = new Float32Array(n * n * 3), w = i => { const u = i / S * 2 - 1; return Math.sign(u) * (Math.pow(abs(u), P) * (R - 300) + abs(u) * 300); };
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) { const x = w(i), z = w(j); pos[k] = x; pos[k + 1] = height(x, z); pos[k + 2] = z; }
    const ix = new Uint32Array(S * S * 6); for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.set([a, c, b, b, c, d], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
    const ma = new THREE.MeshStandardMaterial({ roughness: .97, envMapIntensity: .75 }), t = { tGrass: tex('grass_d'), tMead: tex('meadow_d'), tRock: tex('rock_d'), tSoil: tex('soil_d') };
    ma.onBeforeCompile = s => {
      for (const k in t) s.uniforms[k] = { value: t[k] };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vN2 = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform sampler2D tGrass, tMead, tRock, tSoil;
float hh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `float slope = 1. - normalize(vN2).y, dist = length(cameraPosition - vW);
vec2 q = vW.xz; float a = ns(q * .021) * .6 + ns(q * .083) * .4, far = smoothstep(120., 900., dist);
vec3 g1 = mix(texture2D(tGrass, q / 5.).rgb, texture2D(tGrass, q.yx / 23.).rgb, .45), g2 = mix(texture2D(tMead, q / 6.).rgb, texture2D(tMead, q.yx / 27.).rgb, .45);
vec3 grass = mix(g1 * vec3(.74, 1.04, .44) * 1.2, (g2 + .02) * vec3(1.5, 1.95, .8), smoothstep(.35, .7, a)); grass = mix(grass, vec3(.12, .185, .058) * (.75 + a * .5), far * .7);
float wood = smoothstep(.5, .62, ns(q * .012 + 7.) * .55 + ns(q * .05) * .45) * smoothstep(6., 40., vW.y) * (1. - smoothstep(170., 240., vW.y)); grass = mix(grass, vec3(.035, .062, .024) * (.55 + ns(q * .33) * .9), wood * smoothstep(260., 620., dist));
vec3 dry = grass * vec3(1.35, 1.12, .95); grass = mix(grass, dry, smoothstep(40., 190., vW.y) * .8);
vec3 rock = mix(texture2D(tRock, vec2(q.x + q.y, vW.y * 1.4) / 34.).rgb, texture2D(tRock, q / 90.).rgb, .5) * vec3(.92, .86, .84) + .03; rock = mix(rock, vec3(.24, .215, .2) * (.7 + a * .6), far * .5);
vec3 soil = texture2D(tSoil, q / 4.).rgb * vec3(1.9, 1.75, 1.45) + .03;
vec3 c = mix(grass, rock, smoothstep(.2, .42, slope + (a - .5) * .12 + smoothstep(150., 330., vW.y) * .22));
c = mix(c, soil, smoothstep(-.1, -1.5, vW.y + (a - .5) * .7));
float snow = smoothstep(265., 350., vW.y + (a - .5) * 95. - slope * 130.); c = mix(c, vec3(.86, .9, .96), snow);
diffuseColor.rgb = c;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .6, smoothstep(265., 350., vW.y));');
    };
    const m = this.ground = new THREE.Mesh(g, ma); m.receiveShadow = true; this.scene.add(m);
  }
  river() {
    const S = 260, W = RIVER + 9, p = [], uv = [], ix = []; for (let i = 0; i <= S; i++) { const z = -2300 + i * 4600 / S, x = riverX(z); for (const k of [-1, 1]) { p.push(x + k * W, -1.75, z); uv.push(k * W / 34, z / 34); } if (i < S) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const n = this.wn = tex('water_n', false); const ma = new THREE.MeshStandardMaterial({ color: 0x1b5560, roughness: .05, metalness: .1, normalMap: n, normalScale: new THREE.Vector2(.2, .2), transparent: true, opacity: .86, envMapIntensity: 1.5 });
    ma.onBeforeCompile = s => { s.uniforms.uTime = uni.uTime; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(/texture2D\( normalMap, vNormalMapUv \)/g, '(texture2D(normalMap, vNormalMapUv + vec2(.004, -.045) * uTime) * .5 + texture2D(normalMap, vNormalMapUv * 1.73 + vec2(-.013, -.03) * uTime) * .5)'); };
    const w = new THREE.Mesh(g, ma); w.receiveShadow = true; this.scene.add(w);
  }
  forest() {
    const R = rng(77), L = { round: [], poplar: [], pine: [] }; this.treeAt = new Map();
    const put = (k, x, z, s, t) => { const o = { k, x, z, s, t, i: 0, r: R() * 6.3 }; L[k].push(o); if (t) { if (!this.treeAt.has(t)) this.treeAt.set(t, []); this.treeAt.get(t).push(o); } };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (isWater(i, j)) continue; const x = cx(i), z = cx(j), f = fbm(x * .017 + 5, z * .017, 3), c = f > .53 ? 3 : f > .45 ? 1 : R() < .16 ? 1 : 0; for (let k = 0; k < c; k++) put(f > .57 && R() < .4 ? 'pine' : R() < .74 ? 'round' : 'poplar', x + (R() - .5) * 13, z + (R() - .5) * 13, .75 + R() * .5, key(i, j)); }
    for (let z = -250; z < 250; z += 9) for (const s of [-1, 1]) if (R() < .5) { const x = riverX(z) + s * (RIVER + 8.5 + R() * 2.5); if (abs(x) < HALF) put(R() < .75 ? 'poplar' : 'round', x, z + R() * 4, .85 + R() * .5, key(Math.floor((x + HALF) / T), Math.floor((z + HALF) / T))); }
    const far = this.high ? 1500 : 620; for (let n = 0, g = 0; n < far && g < far * 7; g++) { const a = R() * 6.283, d = 235 + Math.pow(R(), 1.35) * 620, x = cos(a) * d * 1.12, z = sin(a) * d * 1.12; if (max(abs(x), abs(z)) < HALF + 8 || riverD(x, z) < RIVER + 9) continue; const y = height(x, z); if (y > 150 || fbm(x * .011, z * .011 + 9, 3) < .43) continue; put(y > 42 || R() < .3 ? 'pine' : 'round', x, z, .95 + R() * .75); n++; }
    this.treePools = {}; for (const k in L) { const g = tree(k, 11, this.high ? 1 : .55), p = this.treePools[k] = new Pool(this.scene, g.geo, g.mats, L[k].length); for (const o of L[k]) o.i = p.add(o, mat(o.x, height(o.x, o.z), o.z, o.r, o.s, o.s * (.9 + (o.r % 1) * .25))); p.mesh.computeBoundingSphere(); }
  }
  trees(k, show) { for (const o of this.treeAt.get(k) || []) this.treePools[o.k].set(o.i, show ? mat(o.x, height(o.x, o.z), o.z, o.r, o.s) : mat(0, -90, 0, 0, .001)); this.sh = 0; }
  // ——— buildings
  put(k, t, grow = true) {
    const [i, j] = k.split('_').map(Number); if (t.t === 'road') { this.roads.set(k, 1); this.trees(k, false); this.dirty = true; return; }
    this.drop(k, true); const l = t.l || 1, v = t.s % variants(t.t, l), id = t.t + l + '_' + v, md = model(t.t, l, v); const p = this.pools[id] ||= new Pool(this.scene, md.geo, md.mats, 12, true); const c = TINTS[t.s % TINTS.length], r = [0, PI / 2, PI, -PI / 2][t.r];
    this.meta[k] = { id, i, j, r, c }; p.add(k, mat(cx(i), .02, cx(j), r, 1, grow ? .02 : 1), c); this.trees(k, false); if (grow) this.anim.push({ k, t: 0 }); this.sh = 0;
  }
  drop(k, keep) { if (this.roads.delete(k)) { this.dirty = true; this.trees(k, true); return; } const m = this.meta[k]; if (!m) return; this.pools[m.id].del(k); delete this.meta[k]; this.anim = this.anim.filter(a => a.k !== k); if (!keep) this.trees(k, true); this.sh = 0; }
  clear() { for (const k of [...Object.keys(this.meta), ...this.roads.keys()]) this.drop(k); this.dirty = true; }
  makeRoads() {
    this.dirty = false; const B = { asphalt: [], paving: [], paint: [], conc: [], metal: [] }, lamps = [], has = (i, j) => this.roads.has(key(i, j));
    const box = (m, x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position, Q = g.attributes.normal, u = g.attributes.uv, s = M[m].userData.size; g.translate(x, y + h / 2, z); for (let i = 0; i < P.count; i++) { const n = abs(Q.getY(i)) > .5; u.setXY(i, (n ? P.getX(i) : P.getX(i) + P.getZ(i)) / s, (n ? P.getZ(i) : P.getY(i)) / s); } B[m].push(g); };
    for (const k of this.roads.keys()) {
      const [i, j] = k.split('_').map(Number), x = cx(i), z = cx(j), n = DIRS.map(d => has(i + d[0], j + d[1])), c = n.filter(Boolean).length, w = isWater(i, j), y = 0;
      if (w) { box('conc', x, -1.1, z, T, 1.12, T); const ew = n[1] || n[3]; for (const s of [-1, 1]) for (const e of [-1, 1]) box('conc', x + (ew ? s * 4 : e * 5), -7, z + (ew ? e * 5 : s * 4), 1.6, 6, 1.6); }
      box('asphalt', x, y, z, 8, .1, 8);
      DIRS.forEach((d, q) => { const h = q % 2 === 0, ox = d[0] * 6, oz = d[1] * 6; if (n[q]) { box('asphalt', x + ox, y, z + oz, h ? 8 : 4, .1, h ? 4 : 8); if (c > 2) for (let e = 0; e < 6; e++) box('paint', x + d[0] * 5.2 + (h ? (e - 2.5) * 1.3 : 0), y + .1, z + d[1] * 5.2 + (h ? 0 : (e - 2.5) * 1.3), h ? .6 : 1.9, .012, h ? 1.9 : .6); else for (const e of [1.6, 5.2]) box('paint', x + d[0] * e, y + .1, z + d[1] * e, h ? .16 : 1.9, .012, h ? 1.9 : .16); } else { box('paving', x + ox, y, z + oz, h ? 8 : 4, .24, h ? 4 : 8); if (w) box('conc', x + d[0] * 7.8, .24, z + d[1] * 7.8, h ? 16 : .4, 1, h ? .4 : 16); } });
      for (const a of [-1, 1]) for (const b of [-1, 1]) box('paving', x + a * 6, y, z + b * 6, 4, .24, 4);
      if ((i + j) % 2 === 0) { const q = n.findIndex(v => !v); if (q >= 0) { const d = DIRS[q]; lamps.push([x + d[0] * 5, z + d[1] * 5, Math.atan2(-d[0], -d[1])]); } else lamps.push([x + 5, z + 5, -PI * .75]); }
    }
    if (this.roadMesh) { this.scene.remove(this.roadMesh); this.roadMesh.geometry.dispose(); this.roadMesh = null; }
    const ks = Object.keys(B).filter(k => B[k].length); if (ks.length) { const g = mergeGeometries(ks.map(k => mergeGeometries(B[k])), true); this.roadMesh = new THREE.Mesh(g, ks.map(k => M[k])); this.roadMesh.receiveShadow = true; this.roadMesh.castShadow = true; this.scene.add(this.roadMesh); }
    this.lamps.ids.length = this.light.ids.length = 0; this.lamps.mesh.count = this.light.mesh.count = 0; const gp = []; lamps.forEach(([x, z, r], i) => { this.lamps.add(i, mat(x, .22, z, r)); const lx = x + sin(r) * 1.7, lz = z + cos(r) * 1.7; this.light.add(i, mat(lx, .3, lz)); gp.push(lx, 6.4, lz); }); this.glow.geometry.dispose(); this.glow.geometry = new THREE.BufferGeometry(); this.glow.geometry.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    this.fleet = this.fleet.filter(c => has(...c.at) && has(...c.to)); this.sh = 0;
  }
  // ——— cars drive on the right and turn where the road goes
  traffic(n, dt) {
    const rs = this.roads; n = min(n, Math.floor(rs.size * .8), this.high ? 46 : 26);
    if (this.fleet.length < n && Math.random() < dt * 2) { const ks = [...rs.keys()], k = ks[Math.floor(Math.random() * ks.length)].split('_').map(Number), o = this.ways(k); if (o.length) this.fleet.push({ at: k, to: o[Math.floor(Math.random() * o.length)], f: null, u: .5, v: 6.5 + Math.random() * 3.5, m: Math.floor(Math.random() * 3), c: [[.75, .75, .77], [.09, .1, .12], [.5, .07, .06], [.08, .17, .36], [.85, .84, .8], [.16, .3, .22]][Math.floor(Math.random() * 6)] }); }
    while (this.fleet.length > n + 3) this.fleet.pop();
    for (const p of this.cars) { p.ids.length = 0; p.mesh.count = 0; }
    for (const c of this.fleet) {
      if (!c.f) c.f = [c.at[0] * 2 - c.to[0], c.at[1] * 2 - c.to[1]]; c.u += c.v * dt / T; if (c.u >= 1) { c.u -= 1; const o = this.ways(c.to), b = o.filter(k => k[0] !== c.at[0] || k[1] !== c.at[1]), g = b.length ? b : o; if (!g.length) { c.dead = 1; continue; } c.f = c.at; c.at = c.to; c.to = g[Math.floor(Math.random() * g.length)]; }
      const A = this.lane(c.f, c.at), E = this.lane(c.at, c.to), X = cx(c.at[0]), Z = cx(c.at[1]), a = [X - A.dx * 8 + A.ox, Z - A.dz * 8 + A.oz], e = [X + E.dx * 8 + E.ox, Z + E.dz * 8 + E.oz], st = A.dx === E.dx && A.dz === E.dz, h = st ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : [A.dx ? e[0] : a[0], A.dx ? a[1] : e[1]], u = c.u, i = 1 - u;
      const x = i * i * a[0] + 2 * i * u * h[0] + u * u * e[0], z = i * i * a[1] + 2 * i * u * h[1] + u * u * e[1], tx = i * (h[0] - a[0]) + u * (e[0] - h[0]), tz = i * (h[1] - a[1]) + u * (e[1] - h[1]); if (tx || tz) c.r = Math.atan2(tx, tz); this.cars[c.m].add(c, mat(x, .1, z, c.r || 0), c.c);
    }
    this.fleet = this.fleet.filter(c => !c.dead);
  }
  lane(a, b) { const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]); return { dx, dz, ox: -dz * 2, oz: dx * 2 }; }
  ways(k) { return DIRS.map(d => [k[0] + d[0], k[1] + d[1]]).filter(p => this.roads.has(key(...p))); }
  // ——— light of the day: 0 midnight, .25 sunrise, .5 noon, .75 sunset
  light0() {
    const h = sin((this.day - .25) * 2 * PI), el = h * 58, az = this.day * 2 * PI - .5, dir = new THREE.Vector3(cos(D(el)) * sin(az), sin(D(el)), cos(D(el)) * cos(az)), night = 1 - step(-7, 7, el), low = 1 - step(2, 26, abs(el));
    this.night = night; uni.uNight.value = night; const u = this.sky.material.uniforms; for (const k of [u, this.envSky.material.uniforms]) { k.sunPosition.value.copy(dir); k.turbidity.value = 2.4 + low * 5; k.rayleigh.value = 1.1 + low * 1.7; k.mieCoefficient.value = .004 + low * .004; k.cloudCoverage.value = .42; k.cloudDensity.value = .5; }
    const moon = el < -3; this.dir = moon ? new THREE.Vector3(.45, .72, .35).normalize() : dir.clone().setY(max(dir.y, .09)).normalize();
    this.sun.color.set(moon ? 0x9db8e8 : 0xffeed6); if (!moon) this.sun.color.lerp(new THREE.Color(0xff9a4a), low * .75); this.sun.intensity = moon ? .55 * step(-3, -10, el) + .02 : 5.2 * step(-3, 12, el) + .02;
    this.hemi.intensity = .7 + night * .1; this.hemi.color.set(night > .5 ? 0x4a6a9c : 0xe4dfd2); this.hemi.groundColor.set(night > .5 ? 0x16181c : 0x7a705a);
    const fog = new THREE.Color(0xb9cfdf).lerp(new THREE.Color(0xe3a983), low * (1 - night) * .75).lerp(new THREE.Color(0x0a1220), night); this.scene.fog.color.copy(fog); this.scene.fog.density = .00036 + low * .0001; this.starM.opacity = step(.75, 1, night) * .9; this.poolMat.opacity = night * .42; this.glowMat.opacity = night * .95; this.sky.material.uniforms.showSunDisc.value = el > -2;
    this.r.toneMappingExposure = .54 + night * .62 + low * (1 - night) * .34; if (this.bloom) this.bloom.strength = .08 + night * .26;
    if (abs(this.envAt - el) > 3.5) { this.envAt = el; this.envNight.material.opacity = night * .94; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, 1, 6000); this.scene.environment = this.env.texture; this.scene.environmentIntensity = .5 + night * .12; old?.dispose(); }
  }
  // ——— camera and touch
  clamp() { const v = this.view; v.tx = min(HALF + 30, max(-HALF - 30, v.tx)); v.tz = min(HALF + 30, max(-HALF - 30, v.tz)); v.td = min(620, max(62, v.td)); }
  pan(dx, dy) { const v = this.view, k = v.td * 2 * Math.tan(D(this.cam.fov / 2)) / innerHeight, c = cos(v.ta), s = sin(v.ta), p = this.pitch(v.td), fy = dy * k / sin(p), fx = dx * k; v.tx -= fx * c + fy * s; v.tz -= -fx * s + fy * c; this.clamp(); }
  zoom(f) { this.view.td *= f; this.clamp(); }
  turn(a) { this.view.ta += a; }
  pitch(d) { return D(15 + 29 * step(60, 560, d)); }
  pick(px, py) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), this.cam); const o = r.ray.origin, d = r.ray.direction; if (d.y > -.01) return null; const t = -o.y / d.y; return [Math.floor((o.x + d.x * t + HALF) / T), Math.floor((o.z + d.z * t + HALF) / T)]; }
  screen(i, j, y = 12) { v3.set(cx(i), y, cx(j)).project(this.cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z < 1]; }
  hints(list) { const p = this.spots; p.ids.length = 0; p.mesh.count = 0; for (const [i, j] of list) p.add(key(i, j), mat(cx(i), isWater(i, j) ? .2 : .14, cx(j))); }
  hover(t, ok) { this.mark.visible = !!t; if (t) { this.mark.position.set(cx(t[0]), .34, cx(t[1])); this.mark.material.color.set(ok ? 0x7dff9b : 0xff7d6b); } }
  frame(dt, speed, cars) {
    const v = this.view, k = 1 - Math.exp(-dt * 9); v.x += (v.tx - v.x) * k; v.z += (v.tz - v.z) * k; v.d += (v.td - v.d) * k; v.a += (v.ta - v.a) * k;
    const p = this.pitch(v.d), c = this.cam; c.position.set(v.x + sin(v.a) * cos(p) * v.d, sin(p) * v.d, v.z + cos(v.a) * cos(p) * v.d); const gy = height(c.position.x, c.position.z) + 6; if (c.position.y < gy) c.position.y = gy; c.lookAt(v.x, v.d < 130 ? 7 : 2, v.z); c.near = max(2, v.d * .03); c.updateProjectionMatrix();
    uni.uTime.value += dt; this.sky.material.uniforms.time.value += dt * 6; this.day = (this.day + dt * speed / (this.night > .5 ? 200 : 330)) % 1; this.light0();
    if (this.dirty) this.makeRoads(); this.traffic(cars * (1 - this.night * .55), dt * (speed ? 1 : 0));
    for (const a of this.anim) { a.t += dt; const m = this.meta[a.k], u = min(1, a.t / 1.1), e = 1 - Math.pow(1 - u, 3); if (m) { const P = this.pools[m.id]; P.set(P.ids.indexOf(a.k), mat(cx(m.i), .02, cx(m.j), m.r, 1, max(.02, e * (1 + .06 * sin(u * PI)))), m.c); } this.sh = 0; } this.anim = this.anim.filter(a => a.t < 1.1);
    const R = min(420, max(90, v.d * .95)), sc = this.sun.shadow.camera; this.sun.target.position.set(v.x, 0, v.z); this.sun.position.copy(this.dir).multiplyScalar(560).add(this.sun.target.position); if (abs(sc.right - R) > 4) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.updateProjectionMatrix(); }
    this.sh -= dt; if (this.sh <= 0) { this.r.shadowMap.needsUpdate = true; this.sh = this.high ? .05 : .16; }
    this.comp ? this.comp.render(dt) : this.r.render(this.scene, this.cam);
  }
  shot() { const h = [this.spots.mesh.visible, this.mark.visible]; this.spots.mesh.visible = this.mark.visible = false; this.comp ? this.comp.render(0) : this.r.render(this.scene, this.cam); const u = this.canvas.toDataURL('image/jpeg', .92); [this.spots.mesh.visible, this.mark.visible] = h; return u; }
  // small pictures of the buildings for the toolbar, made from the same models
  thumbs(list, S = 144) {
    const  sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 1, 200), l = new THREE.DirectionalLight(0xfff1dc, 3.4), rt = new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), out = {}, buf = new Uint8Array(S * S * 4), cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), n = uni.uNight.value; uni.uNight.value = 0; l.position.set(18, 30, 22); sc.add(l, new THREE.HemisphereLight(0xcfe0f5, 0x6b6555, 1)); sc.environment = this.env.texture;
    const r = this.r, tm = r.toneMapping, ex = r.toneMappingExposure, al = r.getClearAlpha(); r.setClearColor(0, 0); r.toneMappingExposure = .72; r.toneMapping = THREE.NoToneMapping;
    for (const [id, t, L, v, h] of list) { const m = typeof t === 'string' ? model(t, L, v) : t, geo = m.geo.clone(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array([1, .92, .78]), 3)); const me = new THREE.InstancedMesh(geo, m.mats, 1); me.setMatrixAt(0, new THREE.Matrix4()); me.frustumCulled = false; sc.add(me); const d = 42 + h * 1.5; c.position.set(d * .55, d * .5 + h * .4, d * .78); c.lookAt(0, h * .42, 0); r.setRenderTarget(rt); r.clear(); r.render(sc, c); r.readRenderTargetPixels(rt, 0, 0, S, S, buf); const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = ((S - 1 - y) * S + x) * 4, b = (y * S + x) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = min(255, 255 * Math.pow(min(1, buf[a + q] / 255 * .62), 1 / 2.2)); im.data[b + 3] = buf[a + 3]; } g.putImageData(im, 0, 0); out[id] = cv.toDataURL('image/png'); sc.remove(me); me.dispose(); }
    r.setRenderTarget(null); r.setClearColor(0, al); r.toneMapping = tm; r.toneMappingExposure = ex; uni.uNight.value = n; rt.dispose(); return out;
  }
}
