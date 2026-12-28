// Everything you see: valley, sky and light, roads, buildings, trees, cars, camera.
import { FrameStats } from './frame-stats.js';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { N, T, HALF, RIVER, rng, fbm, step, riverX, riverD, cx, isWater } from './land.js';
import { M, uni, tex, canvasTex } from './mats.js';
import { model, variants, tree, car, streetLamp, rotor, boat, scaffold, TINTS } from './build.js';
import { valley as height, extent, colors } from './districts.js';
import { DIRS, key, coords, districts } from './sim.js';
import { squeezer, pack } from './squeeze.js';
import { dev } from './asset.js';
const { sin, cos, PI, min, max, abs } = Math, D = THREE.MathUtils.degToRad, Y = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
const mat = (x, y, z, r = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, r), new THREE.Vector3(s, sy, s));

// copies of one model, drawn in a single call per material
class Pool {
  constructor(scene, geo, mats, cap = 24, tinted = false, shadow = true) { this.scene = scene; this.src = geo; this.mats = mats; this.tinted = tinted; this.shadow = shadow; this.ids = []; this.mk(cap); }
  mk(cap) { const g = this.src.clone(), o = this.mesh; if (this.tinted) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); if (o) a.array.set(o.geometry.attributes.aTint.array); g.setAttribute('aTint', a); } const m = new THREE.InstancedMesh(g, this.mats, cap); if (o) { m.instanceMatrix.array.set(o.instanceMatrix.array); if (o.instanceColor) { m.setColorAt(0, new THREE.Color()); m.instanceColor.array.set(o.instanceColor.array); } this.scene.remove(o); o.geometry.dispose(); o.dispose(); } if (o) m.renderOrder = o.renderOrder; m.count = this.ids.length; m.castShadow = this.shadow; m.receiveShadow = true; m.frustumCulled = false; this.mesh = m; this.cap = cap; this.scene.add(m); }
  add(id, mx, c) { if (this.ids.length >= this.cap) this.mk(this.cap * 2); const i = this.ids.push(id) - 1; this.mesh.count = i + 1; this.set(i, mx, c); return i; }
  set(i, mx, c) { this.mesh.setMatrixAt(i, mx); this.mesh.instanceMatrix.needsUpdate = true; if (c && this.tinted) { const a = this.mesh.geometry.attributes.aTint; a.setXYZ(i, ...c); a.needsUpdate = true; } }
  del(id) { const i = this.ids.indexOf(id); if (i < 0) return; const l = this.ids.length - 1; if (i !== l) { this.mesh.getMatrixAt(l, m4); this.mesh.setMatrixAt(i, m4); if (this.tinted) { const a = this.mesh.geometry.attributes.aTint; a.setXYZ(i, a.getX(l), a.getY(l), a.getZ(l)); a.needsUpdate = true; } this.ids[i] = this.ids[l]; } this.ids.pop(); this.mesh.count = l; this.mesh.instanceMatrix.needsUpdate = true; }
}

export class World {
  constructor(canvas, high) {
    this.canvas = canvas; this.high = high;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    squeezer(r); pack({ traverse: f => f({ material: Object.values(M) }) }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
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
    this.plots = new Pool(s, tg, new THREE.MeshBasicMaterial({ map: sq, transparent: true, depthWrite: false, fog: false }), 32, false, false);
    this.plots.mesh.renderOrder = 2;
    // Up to nine outlines in a single draw. Only shown with a building tool.
    this.borders = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf9db83, transparent: true, opacity: .72, depthWrite: false }));
    this.borders.visible = false; s.add(this.borders);
    this.mark = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: sq, transparent: true, depthWrite: false, fog: false })); this.mark.visible = false; this.mark.renderOrder = 4; s.add(this.mark);
    this.life(); this.view = { x: -40, z: 20, d: 330, a: .72, tx: -40, tz: 20, td: 330, ta: .72 }; this.day = .3; this.envAt = 9; this.sh = 0;
    this.quality(high); this.resize(); this.light0();
  }
  // ——— things that move: turbines, boats, scaffolds, smoke, rain and snow, a wave of light
  life() {
    const s = this.scene, R = rotor(), B = boat(), F = scaffold(); this.rot = new Pool(s, R.geo, R.mats, 8); this.boats = new Pool(s, B.geo, B.mats, 6, true); this.scaf = new Pool(s, F.geo, F.mats, 6); this.fleetB = []; this.season = { snow: 0, aut: 0, wet: 0 }; this.rainT = 0; this.gloom = 0;
    const n = 260, g = new THREE.BufferGeometry(); this.pf = { n, i: 0, p: new Float32Array(n * 3), a: new Float32Array(n * 4), l: Array.from({ length: n }, () => ({ t: 1, T: 1 })) }; g.setAttribute('position', new THREE.BufferAttribute(this.pf.p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.pf.a, 4));
    const soft = canvasTex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
    this.pfM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: soft }, uL: { value: 1 }, uH: { value: 800 } }, vertexShader: 'attribute vec4 aA; varying vec4 vA; uniform float uH; void main() { vA = aA; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = aA.w * uH / max(1., -q.z); }', fragmentShader: 'uniform sampler2D map; uniform float uL; varying vec4 vA; void main() { float a = texture2D(map, gl_PointCoord).a * vA.x; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.62, .52, .4), vec3(.86), vA.y) * uL, a); }' });
    const pt = this.puffs = new THREE.Points(g, this.pfM); pt.frustumCulled = false; pt.renderOrder = 5; s.add(pt);
    const m = this.high ? 5200 : 3000, w = new Float32Array(m * 6), Q = rng(9); for (let i = 0; i < m; i++) { const x = (Q() - .5) * 260, y = Q() * 130, z = (Q() - .5) * 260; w.set([x, y, z, x + .35, y - 3.6, z + .2], i * 6); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(w, 3)); this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc4d4e2, transparent: true, opacity: 0, depthWrite: false, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; s.add(this.rain);
    const k = this.high ? 1400 : 700, f = new Float32Array(k * 3); for (let i = 0; i < k; i++) f.set([(Q() - .5) * 260, Q() * 130, (Q() - .5) * 260], i * 3); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(f, 3)); this.flakes = new THREE.Points(fg, new THREE.PointsMaterial({ map: soft, color: 0xffffff, size: 1.5, transparent: true, opacity: 0, depthWrite: false, fog: false })); this.flakes.frustumCulled = false; this.flakes.visible = false; s.add(this.flakes);
    const rp = new THREE.PlaneGeometry(900, 900); rp.rotateX(-PI / 2); this.ring = new THREE.Mesh(rp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { r: { value: 0 }, o: { value: 0 } }, vertexShader: 'varying vec2 v; void main() { v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float r, o; varying vec2 v; void main() { float d = length(v), a = smoothstep(r - 46., r, d) * smoothstep(r + 5., r, d); gl_FragColor = vec4(vec3(1., .8, .36) * a * o, 1.); }' })); this.ring.position.y = 1.2; this.ring.visible = false; this.ring.renderOrder = 6; s.add(this.ring);
  }
  puff(x, y, z, o = {}) { const P = this.pf, i = P.i = (P.i + 1) % P.n; P.l[i] = { t: 0, T: o.T || 4, vx: (o.vx || .7) + (Math.random() - .5) * .5, vy: o.vy || 2.1, vz: (Math.random() - .5) * .6, s: o.s || 2, g: o.g || 1.5, a: o.a || .34, k: o.k === undefined ? 1 : o.k }; P.p.set([x, y, z], i * 3); }
  // a point given in the building's own metres, moved to the world
  spot(k, x, y, z) { const m = this.meta[k], c = cos(m.r), n = sin(m.r); return [cx(m.i) + x * c + z * n, y, cx(m.j) - x * n + z * c]; }
  weather(o) { Object.assign(this.goal ||= { snow: 0, aut: 0 }, o); if (o.rain) this.rainT = 26; }
  wave() { this.rk = 0; }
  motion(dt, on) {
    const S = this.season, G = this.goal || S, e = 1 - Math.exp(-dt * .5); S.snow += (G.snow - S.snow) * e; S.aut += (G.aut - S.aut) * e; this.rainT = max(0, this.rainT - dt * (on ? 1 : 0)); const wet = this.rainT > 0 ? 1 : 0; S.wet += (wet - S.wet) * (1 - Math.exp(-dt * (wet ? .9 : .25))); this.gloom += (wet * .9 + (G.snow > .5 ? .35 : 0) - this.gloom) * (1 - Math.exp(-dt * .8)); uni.uSnow.value = S.snow; uni.uAut.value = S.aut; uni.uWet.value = S.wet;
    const v = this.view, fall = (o, a, sp, dx) => { o.visible = a > .02; if (!o.visible) return; o.material.opacity = a; const h = 130; o.position.set(v.x, ((-uni.uTime.value * sp) % h) + (this.cam.position.y - h * .75), v.z + dx); }; fall(this.rain, wet * min(1, this.rainT / 3) * .5, 96, 0); fall(this.flakes, (G.snow > .5 ? 1 : 0) * step(.15, .6, S.snow) * .75, 7, sin(uni.uTime.value * .4) * 5);
    // turbines
    this.rot.ids.length = 0; let ri = 0; for (const k of this.has('wind')) { const m = this.meta[k], [x, , z] = this.spot(k, 0, 0, 2.1); m4.compose(new THREE.Vector3(x, 27.65, z), q4.setFromAxisAngle(Y, m.r), s3); this.rot.add(ri, m4.clone().multiply(new THREE.Matrix4().makeRotationZ(uni.uTime.value * -1.5 + m.i)).multiply(new THREE.Matrix4().makeScale(this.grow(k), this.grow(k), 1))); ri++; } this.rot.mesh.count = ri; if (ri) this.sh = min(this.sh, .12);
    // boats
    const nb = min(6, (this.boatN || 0)); while (this.fleetB.length < nb) this.fleetB.push({ z: -330 + this.fleetB.length * 130, v: (this.fleetB.length % 2 ? -1 : 1) * (4.5 + this.fleetB.length), c: [[.85, .83, .78], [.12, .3, .42], [.55, .16, .1], [.9, .62, .2]][this.fleetB.length % 4] }); this.fleetB.length = min(this.fleetB.length, nb); this.boats.ids.length = 0;
    this.fleetB.forEach((b, i) => { b.z += b.v * dt * (on ? 1 : 0); if (abs(b.z) > 420) b.v *= -1; const d = Math.sign(b.v), x = riverX(b.z) + d * 4.5, a = Math.atan2((riverX(b.z + 3) - riverX(b.z - 3)) / 6 * d, d); this.boats.add(i, mat(x, -1.95 + sin(uni.uTime.value * 1.1 + i) * .09, b.z, a, step(420, 380, abs(b.z)) * 1.15 + .001), b.c); if (on && Math.random() < dt * 3) this.puff(x - sin(a) * 5, -1.5, b.z - cos(a) * 5, { vy: .1, vx: 0, s: 1.6, g: 1.6, a: .3, T: 2.4 }); }); this.boats.mesh.count = nb;
    // smoke and fountains
    if (on) { const q = dt * 1.6; for (const k of this.has('work')) if (Math.random() < q) this.puff(...this.spot(k, -5.6, 13.6, -5.2), { a: .28 }); for (const k of this.has('factory')) for (const z of [-5.6, -3]) if (Math.random() < q) this.puff(...this.spot(k, -6.2, 16.8, z), { s: 2.6, g: 2, T: 5, a: .3 }); if (S.snow > .4) for (const k of this.has('home1_0')) if (Math.random() < q * .35) this.puff(...this.spot(k, 1.8, 6.6, -3.8), { s: 1.1, g: .9, a: .26 }); if (v.d < 190) for (const k of this.has('park')) if (Math.random() < dt * 9 && S.snow < .4) this.puff(...this.spot(k, 0, 2.4, 0), { s: .5, g: .4, vy: 1.6, vx: 0, a: .5, T: .9 }); }
    const P = this.pf; for (let i = 0; i < P.n; i++) { const l = P.l[i]; if (l.t >= l.T) { P.a[i * 4] = 0; continue; } l.t += dt; const u = l.t / l.T; P.p[i * 3] += l.vx * dt; P.p[i * 3 + 1] += l.vy * dt * (1 - u * .6); P.p[i * 3 + 2] += l.vz * dt; P.a[i * 4] = l.a * min(1, u * 6) * (1 - u); P.a[i * 4 + 1] = l.k; P.a[i * 4 + 3] = l.s + l.g * l.t; } this.puffs.geometry.attributes.position.needsUpdate = this.puffs.geometry.attributes.aA.needsUpdate = true; this.pfM.uniforms.uL.value = 1 - this.night * .78; this.pfM.uniforms.uH.value = this.canvas.height / (2 * Math.tan(D(this.cam.fov / 2)));
    if (this.rk !== undefined) { this.rk += dt; const u = this.rk / 3.4; this.ring.visible = u < 1; this.ring.position.x = v.x; this.ring.position.z = v.z; this.ring.material.uniforms.r.value = u * 420; this.ring.material.uniforms.o.value = (1 - u) * 1.5; if (u >= 1) this.rk = undefined; }
  }
  has(id) { const o = []; for (const p in this.pools) if (p.startsWith(id)) o.push(...this.pools[p].ids); return o; }
  grow(k) { const a = this.anim.find(x => x.k === k); return a ? max(.001, step(1.7, 2.4, a.t)) : 1; }
  quality(high) {
    this.high = high; this.r.setPixelRatio(min(devicePixelRatio || 1, high ? 2 : dev.lite ? 1.25 : 1.75)); this.loose();
    if (high && !this.nap) { const w = innerWidth, h = innerHeight, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), c = this.comp = new EffectComposer(this.r, rt); c.addPass(new RenderPass(this.scene, this.cam)); const ao = this.ao = new GTAOPass(this.scene, this.cam, w, h); ao.updateGtaoMaterial({ radius: 3.2, distanceExponent: 1.4, thickness: 2, scale: 1.25, samples: 12 }); ao.blendIntensity = .85; c.addPass(ao); this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .22, .5, .92); c.addPass(this.bloom); c.addPass(new OutputPass()); }
    const z = high ? 4096 : 2048; if (this.sun.shadow.mapSize.x !== z) { this.sun.shadow.mapSize.set(z, z); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } this.resize(); this.sh = 0;
  }
  // the hills behind the title are not needed while a life is lived: their shadows and picture buffers give the memory back
  sleep() { if (this.nap) return; this.nap = true; const m = this.sun.shadow; m.map?.dispose(); m.map = null; this.loose(); this.scene.traverse(o => o.geometry?.dispose()); this.env?.dispose(); this.env = null; this.scene.environment = null; this.envAt = 99; }
  loose() { const c = this.comp; if (!c) return; for (const p of c.passes) p.dispose?.(); c.dispose(); this.comp = null; }
  wake() { if (!this.nap) return; this.nap = false; this.quality(this.high); }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.r.getPixelRatio()); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.fov = w < h ? 46 : 36; this.cam.updateProjectionMatrix(); }
  stars() { const n = 1400, p = new Float32Array(n * 3), R = rng(5); for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.asin(R() * .97 + .03); p.set([cos(a) * cos(e) * 4300, sin(e) * 4300, sin(a) * cos(e) * 4300], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.starM = new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); this.scene.add(new THREE.Points(g, this.starM)); }
  land() {
    const S = this.high ? 330 : 220, n = S + 1, pos = new Float32Array(n * n * 3);
    // Keep enough cross-sections along the river without adding vertices.
    const w = i => {
      const u = i / S * 2 - 1, f = abs(u);
      return Math.sign(u) * (f <= .68 ? f * 800 : 544 + 1956 * ((f - .68) / .32) ** 2);
    };
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) { const x = w(i), z = w(j); pos[k] = x; pos[k + 1] = height(x, z); pos[k + 2] = z; }
    const ix = new Uint32Array(S * S * 6); for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.set([a, c, b, b, c, d], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
    const ma = new THREE.MeshStandardMaterial({ roughness: .97, envMapIntensity: .75 }), t = { tGrass: tex('grass_d'), tMead: tex('meadow_d'), tRock: tex('rock_d'), tSoil: tex('soil_d') };
    ma.onBeforeCompile = s => {
      for (const k in t) s.uniforms[k] = { value: t[k] }; Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vN2 = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform sampler2D tGrass, tMead, tRock, tSoil; uniform float uSnow, uAut;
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
grass = mix(grass, grass.g * vec3(1.18, .98, .4), uAut * .7);
vec3 c = mix(grass, rock, smoothstep(.2, .42, slope + (a - .5) * .12 + smoothstep(150., 330., vW.y) * .22));
c = mix(c, soil, smoothstep(-.1, -1.5, vW.y + (a - .5) * .7));
float fall = uSnow * smoothstep(.62, .22, slope) * smoothstep(-1.4, -.2, vW.y) * (.62 + .5 * ns(q * .13)); 
float snow = smoothstep(265., 350., vW.y + (a - .5) * 95. - slope * 130.); c = mix(c, vec3(.86, .9, .96), max(snow, min(fall, .96)));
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
    const far = this.high ? 1500 : 620; for (let n = 0, g = 0; n < far && g < far * 7; g++) { const a = R() * 6.283, d = 235 + Math.pow(R(), 1.35) * 620, x = cos(a) * d * 1.12, z = sin(a) * d * 1.12; if (max(abs(x), abs(z)) < HALF + 8 || riverD(x, z) < RIVER + 9) continue; const y = height(x, z); if (y > 150 || fbm(x * .011, z * .011 + 9, 3) < .43) continue; put(y > 42 || R() < .3 ? 'pine' : 'round', x, z, .95 + R() * .75, max(abs(x), abs(z)) < extent ? key(Math.floor((x + HALF) / T), Math.floor((z + HALF) / T)) : null); n++; }
    this.treePools = {}; for (const k in L) { const g = tree(k, 11, this.high ? 1 : .55), p = this.treePools[k] = new Pool(this.scene, g.geo, g.mats, L[k].length); for (const o of L[k]) o.i = p.add(o, mat(o.x, height(o.x, o.z), o.z, o.r, o.s, o.s * (.9 + (o.r % 1) * .25))); p.mesh.computeBoundingSphere(); }
  }
  trees(k, show) { for (const o of this.treeAt.get(k) || []) this.treePools[o.k].set(o.i, show ? mat(o.x, height(o.x, o.z), o.z, o.r, o.s) : mat(0, -90, 0, 0, .001)); this.sh = 0; }
  // ——— buildings
  put(k, t, grow = true) {
    const [i, j] = coords(k); if (t.t === 'road') { this.roads.set(k, 1); this.trees(k, false); this.dirty = true; return; }
    this.drop(k, true); const l = t.l || 1, v = t.s % variants(t.t, l), id = t.t + l + '_' + v, md = model(t.t, l, v); const p = this.pools[id] ||= new Pool(this.scene, md.geo, md.mats, 12, true), up = grow === 'up'; const c = TINTS[t.s % TINTS.length], r = [0, PI / 2, PI, -PI / 2][t.r];
    // Reuse the scaffold pool during construction, including on reload.
    if (t.wing === 1 || t.wing === 2) {
      grow = false;
      this.scaf.add(k, mat(cx(i), 0, cx(j), 0, 1, md.h * (t.wing === 1 ? .5 : 1)));
    }
    this.meta[k] = { id, i, j, r, c, h: md.h }; p.add(k, mat(cx(i), .02, cx(j), r, 1, grow ? .02 : 1), c); this.trees(k, false); if (grow) { this.anim.push({ k, t: 0 }); this.scaf.add(k, mat(cx(i), 0, cx(j), 0, 1, max(3, md.h * .92))); } this.sh = 0;
  }
  drop(k, keep) { if (this.roads.delete(k)) { this.dirty = true; this.trees(k, true); return; } const m = this.meta[k]; if (!m) return; this.pools[m.id].del(k); delete this.meta[k]; this.anim = this.anim.filter(a => a.k !== k); this.scaf.del(k); if (!keep) this.trees(k, true); this.sh = 0; }
  planning(s, active) {
    this.borders.visible = !!active;
    if (!active || this.borderLevel === s.level) return;
    this.borderLevel = s.level;
    const vertices = [];
    for (const d of districts) if (s.level >= d.level) {
      const x = cx(d.x) - T / 2, z = cx(d.z) - T / 2, X = cx(d.endX) - T / 2, Z = cx(d.endZ) - T / 2;
      vertices.push(x,.32,z, X,.32,z, X,.32,z, X,.32,Z, X,.32,Z, x,.32,Z, x,.32,Z, x,.32,z);
    }
    this.borders.geometry.dispose();
    this.borders.geometry = new THREE.BufferGeometry();
    this.borders.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  }
  permits(s) {
    const p = this.plots;
    p.ids.length = p.mesh.count = 0;
    for (const id in s.zones) {
      const [i, j] = coords(id);
      const index = p.add(id, mat(cx(i), .27, cx(j)));
      p.mesh.setColorAt(index, new THREE.Color(colors[s.zones[id].t]));
    }
    if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
  }
  focusDistrict(d) {
    const x = cx((d.x + d.endX - 1) / 2), z = cx((d.z + d.endZ - 1) / 2);
    Object.assign(this.view, { x, tx: x, z, tz: z, a: 0, ta: 0, d: 225, td: 225 });
  }
  clear() { this.borders.visible = false; this.permits({}); for (const k of [...Object.keys(this.meta), ...this.roads.keys()]) this.drop(k); this.dirty = true; }
  makeRoads() {
    this.dirty = false; const B = { asphalt: [], paving: [], mark: [], conc: [] }, lamps = [], has = (i, j) => this.roads.has(key(i, j));
    const box = (m, x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position, Q = g.attributes.normal, u = g.attributes.uv, s = M[m].userData.size; g.translate(x, y + h / 2, z); for (let i = 0; i < P.count; i++) { const n = abs(Q.getY(i)) > .5; u.setXY(i, (n ? P.getX(i) : P.getX(i) + P.getZ(i)) / s, (n ? P.getZ(i) : P.getY(i)) / s); } B[m].push(g); };
    for (const k of this.roads.keys()) {
      const [i, j] = coords(k), x = cx(i), z = cx(j), n = DIRS.map(d => has(i + d[0], j + d[1])), c = n.filter(Boolean).length, w = isWater(i, j), y = 0;
      if (w) { box('conc', x, -1.1, z, T, 1.12, T); const ew = n[1] || n[3]; for (const s of [-1, 1]) for (const e of [-1, 1]) box('conc', x + (ew ? s * 4 : e * 5), -7, z + (ew ? e * 5 : s * 4), 1.6, 6, 1.6); }
      box('asphalt', x, y, z, 8, .1, 8);
      DIRS.forEach((d, q) => { const h = q % 2 === 0, ox = d[0] * 6, oz = d[1] * 6; if (n[q]) { box('asphalt', x + ox, y, z + oz, h ? 8 : 4, .1, h ? 4 : 8); if (c > 2) for (let e = 0; e < 6; e++) box('mark', x + d[0] * 5.2 + (h ? (e - 2.5) * 1.3 : 0), y + .1, z + d[1] * 5.2 + (h ? 0 : (e - 2.5) * 1.3), h ? .6 : 1.9, .012, h ? 1.9 : .6); else for (const e of [1.6, 5.2]) box('mark', x + d[0] * e, y + .1, z + d[1] * e, h ? .16 : 1.9, .012, h ? 1.9 : .16); } else { box('paving', x + ox, y, z + oz, h ? 8 : 4, .24, h ? 4 : 8); if (w) box('conc', x + d[0] * 7.8, .24, z + d[1] * 7.8, h ? 16 : .4, 1, h ? .4 : 16); } });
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
    if (this.fleet.length < n && Math.random() < dt * 2) { const ks = [...rs.keys()], k = coords(ks[Math.floor(Math.random() * ks.length)]), o = this.ways(k); if (o.length) this.fleet.push({ at: k, to: o[Math.floor(Math.random() * o.length)], f: null, u: .5, v: 6.5 + Math.random() * 3.5, m: Math.floor(Math.random() * 3), c: [[.75, .75, .77], [.09, .1, .12], [.5, .07, .06], [.08, .17, .36], [.85, .84, .8], [.16, .3, .22]][Math.floor(Math.random() * 6)] }); }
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
    this.night = night; uni.uNight.value = night; const u = this.sky.material.uniforms; for (const k of [u, this.envSky.material.uniforms]) { k.sunPosition.value.copy(dir); k.turbidity.value = 2.4 + low * 5; k.rayleigh.value = 1.1 + low * 1.7; k.mieCoefficient.value = .004 + low * .004; k.cloudCoverage.value = .42 + (this.gloom || 0) * .5; k.cloudDensity.value = .5 + (this.gloom || 0) * .35; }
    const moon = el < -3; this.dir = moon ? new THREE.Vector3(.45, .72, .35).normalize() : dir.clone().setY(max(dir.y, .09)).normalize();
    this.sun.color.set(moon ? 0x9db8e8 : 0xffeed6); if (!moon) this.sun.color.lerp(new THREE.Color(0xff9a4a), low * .75); this.sun.intensity = moon ? .55 * step(-3, -10, el) + .02 : 5.2 * step(-3, 12, el) + .02;
    this.hemi.intensity = .7 + night * .1; this.hemi.color.set(night > .5 ? 0x4a6a9c : 0xe4dfd2); this.hemi.groundColor.set(night > .5 ? 0x16181c : 0x7a705a);
    const fog = new THREE.Color(0xb9cfdf).lerp(new THREE.Color(0xe3a983), low * (1 - night) * .75).lerp(new THREE.Color(0x0a1220), night); this.scene.fog.color.copy(fog); this.scene.fog.density = .00036 + low * .0001 + (this.gloom || 0) * .0011; this.scene.fog.color.lerp(new THREE.Color(night > .5 ? 0x0d131c : 0x9aa6b0), (this.gloom || 0) * .7); this.sun.intensity *= 1 - (this.gloom || 0) * .86; this.scene.environmentIntensity = (.5 + night * .12) * (1 - (this.gloom || 0) * .5); this.hemi.intensity *= 1 + (this.gloom || 0) * .5; this.starM.opacity = step(.75, 1, night) * .9; this.poolMat.opacity = night * .42; this.glowMat.opacity = night * .95; this.sky.material.uniforms.showSunDisc.value = el > -2;
    this.r.toneMappingExposure = .54 + night * .62 + low * (1 - night) * .34; if (this.bloom) this.bloom.strength = .08 + night * .26;
    if (abs(this.envAt - el) > 3.5) { this.envAt = el; this.envNight.material.opacity = night * .94; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, 1, 6000); this.scene.environment = this.env.texture; this.scene.environmentIntensity = .5 + night * .12; old?.dispose(); }
  }
  // ——— camera and touch
  clamp() { const v = this.view; v.tx = min(extent, max(-extent, v.tx)); v.tz = min(extent, max(-extent, v.tz)); v.td = min(620, max(62, v.td)); }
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
    this.motion(dt, speed); if (this.dirty) this.makeRoads(); this.traffic(cars * (1 - this.night * .55), dt * (speed ? 1 : 0));
    for (const a of this.anim) { a.t += dt; const m = this.meta[a.k]; if (!m) continue; const u = min(1, a.t / 2), e = u * u * (3 - 2 * u), P = this.pools[m.id], b = a.t > 2 ? 1 + .035 * sin((a.t - 2) * 11) * Math.exp(-(a.t - 2) * 5) : e; P.set(P.ids.indexOf(a.k), mat(cx(m.i), .02, cx(m.j), m.r, 1, max(.02, b)), m.c); const f = this.scaf.ids.indexOf(a.k), x = cx(m.i), z = cx(m.j); if (f >= 0) this.scaf.set(f, mat(x, 0, z, 0, 1, max(.6, max(3, m.h * .92) * min(1, a.t * 2.2) * (1 - step(2, 2.5, a.t))))); if (Math.random() < dt * 16 && a.t < 2.1) this.puff(x + (Math.random() - .5) * 15, .5, z + (Math.random() - .5) * 15, { k: 0, s: 1.6, g: 2.6, vy: .9, a: .34, T: 1.5, vx: 0 }); if (a.t > 2 && !a.p) { a.p = 1; for (let q = 0; q < 14; q++) { const w = q / 14 * 6.28; this.puff(x + cos(w) * 7.6, .5, z + sin(w) * 7.6, { k: .15, s: 2, g: 3.4, vy: .8, a: .42, T: 1.7, vx: cos(w) * 1.6 }); } } this.sh = 0; } this.anim = this.anim.filter(a => { if (a.t < 2.9) return true; this.scaf.del(a.k); return false; });
    const R = min(420, max(90, v.d * .95)), sc = this.sun.shadow.camera; this.sun.target.position.set(v.x, 0, v.z); this.sun.position.copy(this.dir).multiplyScalar(560).add(this.sun.target.position); if (abs(sc.right - R) > 4) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.updateProjectionMatrix(); }
    this.sh -= dt; if (this.sh <= 0) { this.r.shadowMap.needsUpdate = true; this.sh = this.high ? .05 : .16; }
    this.draw(dt);
  }
  draw(dt) { this.comp ? this.comp.render(dt) : this.r.render(this.scene, this.cam); }
  // the points of the screen itself that are filled: up to two and a half for every point of the page
  // points for one point of the screen: up to Full HD across; how much of it is drawn follows the speed of the phone (pace)
  fine() { return min(devicePixelRatio || 1, max(2, 1080 / min(innerWidth, innerHeight))); }
  // the picture is never drawn with less than HD: 720 points along the short side (or all the screen has)
  hd() { return min(1, 720 / (min(innerWidth, innerHeight) * this.fine())); }
  // one line for the menu: a screenshot of it tells how the game runs on this phone
  frames = new FrameStats();
  info1(S) { const c = S?.post?.c, g = this.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return VER + ' · ' + this.frames.summary() + ' · ' + (c ? c.width + '×' + c.height : this.canvas.width + '×' + this.canvas.height) + ' · ' + (S?.step || 0) + '/' + dev.lite + ' · ' + String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '').replace(/[<>&]/g, '').slice(0, 40); }
  // keep the picture smooth: a little fewer pixels when the phone is busy, more when it is free
  // post: the camera of the mode that is played. It draws fewer points and enlarges them itself (post.js); without it the whole canvas gets coarser
  preparePost(post) {
    const p = this.pc ||= { L: [], k: 1, t0: performance.now(), bad: 0 };
    if (post) {
      const R = this.fine();
      if (abs(this.r.getPixelRatio() - R) > .01) this.r.setPixelRatio(R);
      if (!p.post) {
        p.post = 1;
        p.k = this.high ? min(1, R > 1.3 ? 1.9 / R : 1) : this.hd();
      }
      post.scale(p.k);
    }
    return p;
  }
  pace(dt, post) {
    const p = this.preparePost(post);
    if (dt > .25 || performance.now() - p.t0 < 5000) { p.L.length = 0; return; } p.L.push(dt); if (p.L.length < 50) return; const m = p.L.sort((a, b) => a - b)[30]; p.L = []; const o = p.k, dpr = devicePixelRatio || 1, top = min(dpr, max(2, 1080 / min(innerWidth, innerHeight))), low = post ? this.hd() : min(1, 720 / (min(innerWidth, innerHeight) * top)); if (!post && p.post) { p.post = 0; p.k = low; this.r.setPixelRatio(top * p.k); }
    // the middle frame decides, so that one hiccup of loading never makes the picture coarse; it always climbs back
    if (m > 1 / 33) p.k = max(low, p.k * .88); else if (m < 1 / 50) p.k = min(1, p.k * 1.06); if (post) post.scale(p.k); else if (abs(o - p.k) > .02) { this.r.setPixelRatio(top * p.k); this.comp?.setPixelRatio(this.r.getPixelRatio()); } p.bad = m > 1 / 31 && p.k <= low + .02 ? p.bad + 1 : 0; p.slow = p.bad > 1; /* then effects go, one after another, not the sharpness */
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
