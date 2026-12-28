// The aryks of Dushanbe: open channels of concrete with running water along the streets, small bridges over them. And the raised pavement.
// A map of half metres says what a wheel or a foot stands on: 1 pavement, 2 channel.
import * as THREE from 'three';
import { uni } from './mats.js';
import { along } from './lines.js';
export const DEEP = .34, UP = .075, A0 = .24, A1 = .94;
export class Level {
  constructor(r) { this.r = r; this.n = Math.ceil(r * 4); this.a = new Uint8Array(this.n * this.n); }
  put(x, z, v) { const i = Math.floor((x + this.r) * 2), j = Math.floor((z + this.r) * 2); if (i >= 0 && j >= 0 && i < this.n && j < this.n) this.a[j * this.n + i] = v; }
  at(x, z) { const i = Math.floor((x + this.r) * 2), j = Math.floor((z + this.r) * 2); return i >= 0 && j >= 0 && i < this.n && j < this.n ? this.a[j * this.n + i] : 0; }
  // a band beside a path: from a to b metres to the side g
  band(P, g, a, b, v) { along(P, .4, 0, (x, z, ux, uz) => { for (let o = a; o <= b; o += .4) this.put(x - uz * g * o, z + ux * g * o, v); }); }
  // metres above or below the asphalt
  h(x, z) { const v = this.at(x, z); return v === 1 ? UP : v === 2 ? -DEEP : 0; }
}
const CON = 'mix(vec3(.5, .485, .45), vec3(.36, .35, .32), hA(floor(vA.y / 1.5)))';
function water() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, envMapIntensity: .5 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA; varying vec4 vA; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uSnow, uWet; varying vec4 vA; varying vec3 vP; float aW; float hA(float n) { return fract(sin(n * 91.7) * 437.5); } float nA(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 q = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1, 0), vec2(12.9, 78.2)), dot(i + vec2(0, 1), vec2(12.9, 78.2)), dot(i + 1., vec2(12.9, 78.2)))) * 437.5); return mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y); }`)
      // the look goes down into the channel: which wall or the water does it meet first
      .replace('#include <map_fragment>', `vec3 dv = normalize(vP - cameraPosition); float W = ${(A1 - A0).toFixed(2)}, l0 = .09, l1 = W - .09, a = vA.x; aW = 0.; vec3 con = ${CON}; float jt = abs(fract(vA.y / 1.5) - .5); con *= .82 + .3 * nA(vec2(a * 9., vA.y * 4.)) - .35 * smoothstep(.485, .495, jt);
if (a < l0 || a > l1) diffuseColor.rgb = con; else { vec2 n = vA.zw; float da = dot(dv.xz, n), ds = dot(dv.xz, vec2(-n.y, n.x)), dy = min(dv.y, -.02), tw = .36 / -dy, ts = da > 0. ? (l1 - a) / max(da, 1e-4) : (l0 - a) / min(da, -1e-4), t = min(tw, ts), dep = -dy * t, sy = vA.y + ds * t; float ao = 1. - .7 * dep / .36;
if (ts < tw) { float dirt = nA(vec2(sy * 3., dep * 14.)); diffuseColor.rgb = mix(con, vec3(.09, .1, .055), smoothstep(.08, .32, dep + dirt * .12)) * ao; } else { float ax = a + da * t, fl = nA(vec2(ax * 11., sy * 2.6 - uTime * 1.5)) * .6 + nA(vec2(ax * 26. + 3., sy * 6. - uTime * 2.6)) * .4, fr = pow(1. + dy, 3.); aW = 1.; diffuseColor.rgb = mix(vec3(.05, .052, .032), vec3(.12, .118, .078), fl) + vec3(.4, .45, .48) * (fr * .4 + smoothstep(.66, .86, fl) * .13); diffuseColor.rgb *= mix(.35, 1., smoothstep(l0, l0 + .2, ax) * smoothstep(l1, l1 - .2, ax)); } }
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .94), uSnow * .8 * (1. - aW) * step(.0, max(l0 - a, a - l1)));`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .5, aW);');
  };
  m.customProgramCacheKey = () => 'aryk1'; return m;
}
// all channels of a quarter in one piece, the bridges in another
export class Aryks {
  constructor(level) { this.lv = level; this.p = []; this.a = []; this.i = []; this.s = []; this.len = 0; }
  // P: the edge of the road, g: side, y: height of the edge
  run(P, g, y) {
    let s = 0; const b = this.p.length / 3; P.forEach((c, k) => { const q = P[Math.max(0, k - 1)], e = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, nx = -(e[1] - q[1]) / l * g, nz = (e[0] - q[0]) / l * g; if (k) s += Math.hypot(c[0] - P[k - 1][0], c[1] - P[k - 1][1]); for (const o of [A0, A1]) { this.p.push(c[0] + nx * o, y, c[1] + nz * o); this.a.push(o - A0, this.len + s, nx, nz); } if (k) { const i = b + (k - 1) * 2; g > 0 ? this.i.push(i, i + 1, i + 2, i + 1, i + 3, i + 2) : this.i.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } }); this.len += s + 7; this.lv.band(P, g, A0 + .12, A1 - .12, 2);
  }
  // a slab of concrete to walk and drive over
  slab(x, z, nx, nz, y, L) { this.s.push([x + nx * (A0 + A1) / 2, y, z + nz * (A0 + A1) / 2, Math.atan2(nx, nz), L]); }
  mesh() {
    const o = []; if (!this.i.length) return o; const g = new THREE.BufferGeometry(), N = new Int8Array(this.p.length); for (let i = 1; i < N.length; i += 3) N[i] = 127; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('aA', new THREE.Float32BufferAttribute(this.a, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); const m = new THREE.Mesh(g, water()); m.receiveShadow = true; m.frustumCulled = false; o.push(m);
    if (this.s.length) { const b = new THREE.BoxGeometry(1, .1, A1 - A0 + .3), I = new THREE.InstancedMesh(b, new THREE.MeshStandardMaterial({ color: 0x9d988c, roughness: .92, envMapIntensity: .5 }), this.s.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); this.s.forEach(([x, y, z, a, L], i) => { M.compose(new THREE.Vector3(x, y - .03, z), Q.setFromAxisAngle(U, a), new THREE.Vector3(L, 1, 1)); I.setMatrixAt(i, M); }); I.receiveShadow = true; I.frustumCulled = false; o.push(I); } return o;
  }
}
