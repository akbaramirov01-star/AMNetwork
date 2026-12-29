// What paint, glass and chrome mirror: the street itself. A small cube of pictures is taken at the place of the hero, one side in a frame,
// and softly replaces the one before; things in it are thought to stand about sixteen metres away, so the reflections slide over a passing car.
import * as THREE from 'three';
import { MR } from './mirror.js';
import { faceDue } from './paint-cadence.js';
const { hypot, min, max, abs } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SH = { uCubeA: { value: null }, uCubeB: { value: null }, uCubeM: { value: 0 }, uCubeOn: { value: 0 }, uProbeA: { value: V() }, uProbeB: { value: V() } };
const A0 = 'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );', PARS = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(A0, A0 + `
			if (uCubeOn > .001 && roughness < .8) envMapColor.rgb = mix(envMapColor.rgb, streetIn(reflectVec, roughness) / max(.05, envMapIntensity), uCubeOn * (1. - smoothstep(.5, .8, roughness)));`);
if (!PARS.includes('streetIn')) console.warn('sheen: chunk changed');
const HEAD = `
uniform samplerCube uCubeA, uCubeB; uniform float uCubeM, uCubeOn; uniform vec3 uProbeA, uProbeB;
vec3 streetIn(vec3 d, float r) { vec3 P = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, o = P - uProbeA, p = P - uProbeB; float l = r * 7.; float b = dot(o, d), c = dot(o, o) - 256., e = dot(p, d), f = dot(p, p) - 256.; vec3 x = o + d * (sqrt(max(0., b * b - c)) - b), y = p + d * (sqrt(max(0., e * e - f)) - e); return min(mix(textureLod(uCubeA, x, l).rgb, textureLod(uCubeB, y, l).rgb, uCubeM), vec3(9.)); }
`;
// a material of three.js whose reflections come from the street; call it inside onBeforeCompile
// The local probe is scene-linear. For paint retain a little of the sky
// radiance already sampled by Three and respect the lacquer's IBL gain.
// No additional samples or passes. Other surfaces keep the original mix.
const PAINT = PARS.replace('streetIn(reflectVec, roughness) / max(.05, envMapIntensity)',
  'mix(streetIn(reflectVec, roughness), envMapColor.rgb, .18)');
export const sheen = (s, paint = false) => { if (!s.fragmentShader.includes('#include <envmap_physical_pars_fragment>')) return; Object.assign(s.uniforms, SH); s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', HEAD + (paint ? PAINT : PARS)); };
// the shadow of the sun is coarse (nine centimetres a point): on a car it would draw grids and steps. Only what stands well above it shades a car;
// what one part of the car takes from another is baked into its points. d: how far above, in shares of the depth of the shadow
export function shaded(s, d) { s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\nvDirectionalShadowCoord[ 0 ].z -= ' + d.toFixed(5) + ';\n#endif'); }
export class Sheen {
  constructor(S) { this.S = S; const n = S.high ? 256 : 160, o = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }; this.T = [new THREE.WebGLCubeRenderTarget(n, o), new THREE.WebGLCubeRenderTarget(n, o)]; this.k = 0; this.face = -1; this.n = 0; this.age = 1e9; this.at = V(1e9); this.next = V(); this.c = new THREE.PerspectiveCamera(-90, 1, .3, S.high ? 900 : 500); /* an angle below zero is right here: the sides of a cube are kept upside down */ this.ups = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]]; SH.uCubeOn.value = 0; SH.uCubeA.value = SH.uCubeB.value = null; }
  // things that move, and the car in whose place the picture is taken, are not in it
  hide(on) { const S = this.S; if (on) { this.h = []; const f = o => { if (o?.visible) { o.visible = false; this.h.push(o); } }; f(S.rig?.g); f(S.me?.g); for (const k in S.fl) S.fl[k].each(f); for (const q of S.shells || []) q.f.each?.(f); for (const q of S.ppl || []) f(q.f?.g); for (const o of S.sheenOff || []) f(o); f(S.bm); f(S.gras?.o); f(S.un?.m); f(S.un2?.m); } else for (const o of this.h) o.visible = true; }
  frame(dt) {
    const S = this.S, o = S.wheels, P = S.p, x = o ? o.x : P.x, z = o ? o.z : P.z; this.age += dt; if (!S.dn) return; if (S.aloft || S.fly || S.c.d > 40) { SH.uCubeOn.value = max(0, SH.uCubeOn.value - dt * 3); return; } SH.uCubeM.value = min(1, SH.uCubeM.value + dt * 5); if (this.first) SH.uCubeOn.value = min(1, SH.uCubeOn.value + dt * 3);
    const L = Math.round((S.dir?.y || 0) * 30) + (S.night > .5 ? 100 : 0); if (this.face < 0) { if (hypot(x - this.at.x, z - this.at.z) < (o ? 2.2 : 3) && this.age < 9 && L === this.L || SH.uCubeM.value < 1) return; this.face = 0; this.L = L; SH.uCubeA.value = SH.uCubeB.value; this.next.set(x, S.floor(x, z) + 1.25, z); }
    if (!faceDue(this, S)) return; const T = this.T[this.k], c = this.c, r = S.r, h = r.getRenderTarget(), cf = r.getActiveCubeFace(), ml = r.getActiveMipmapLevel(), U = this.ups[this.face]; c.position.copy(this.next); c.up.set(U[3], U[4], U[5]); c.lookAt(this.next.x + U[0], this.next.y + U[1], this.next.z + U[2]); c.updateMatrixWorld(); T.texture.mipmapsAutoUpdate = this.face === 5; MR.uRefK.value = 0; this.hide(true); const nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(T, this.face); r.clear(); r.render(S.scene, c); r.setRenderTarget(h, cf, ml); r.shadowMap.needsUpdate = nu; this.hide(false);
    if (++this.face > 5) { this.face = -1; this.at.copy(this.next); this.age = 0; SH.uCubeA.value = this.first ? SH.uCubeB.value : T.texture; SH.uProbeA.value.copy(this.first ? SH.uProbeB.value : this.next); SH.uCubeB.value = T.texture; SH.uProbeB.value.copy(this.next); SH.uCubeM.value = this.first ? 0 : 1; this.first = 1; this.k = 1 - this.k; }
  }
  move(dx, dz) { for (const v of [this.at, this.next, SH.uProbeA.value, SH.uProbeB.value]) { v.x -= dx; v.z -= dz; } }
  drop() { for (const t of this.T) t.dispose(); SH.uCubeA.value = SH.uCubeB.value = null; SH.uCubeOn.value = 0; }
}
// the dark ground under a car: without it a car seems to float over the road
let blot = null; const stain = () => { if (blot) return blot; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), I = g.createImageData(64, 128), s = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = abs(x - 31.5) / 32, v = abs(y - 63.5) / 64, a = (1 - s(.62, 1, u)) * (1 - s(.8, 1, v)), w = [[.68, .62], [.68, -.53]].reduce((m, [p, q]) => max(m, 1 - s(0, .3, hypot((u - p) * .75, ((y - 63.5) / 64 - q) * 2))), 0); I.data[(y * 64 + x) * 4 + 3] = 255 * min(1, a * .8 + w * .35 * (1 - s(.86, 1, u))); } g.putImageData(I, 0, 0); blot = new THREE.CanvasTexture(c); return blot; };
// under a person: soft and round, darkest between the feet
let dot = null; const spot = () => { if (dot) return dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 31); a.addColorStop(0, 'rgba(0,0,0,.62)'); a.addColorStop(.35, 'rgba(0,0,0,.4)'); a.addColorStop(.7, 'rgba(0,0,0,.12)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return dot = new THREE.CanvasTexture(c); };
export class Under {
  constructor(scene, cap, man) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x05060a, map: man ? spot() : stain(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), cap); this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.count = 0; this.cap = cap; scene.add(this.m); }
  begin() { this.n = 0; }
  add(x, y, z, h, w, l) { if (this.n >= this.cap) return; const e = this.m.instanceMatrix.array, o = this.n++ * 16, s = Math.sin(h), c = Math.cos(h); w *= 1.2; l *= 1.08; e[o] = c * w; e[o + 1] = 0; e[o + 2] = -s * w; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = 1; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = s * l; e[o + 9] = 0; e[o + 10] = c * l; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1; }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; }
}
