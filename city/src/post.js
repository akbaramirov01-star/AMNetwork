// The camera: soft shadows in the corners, warm haze towards the sun, glow of bright things, blur of fast movement and the colours of a film.
import * as THREE from 'three';
const { min, max, abs, tan, PI } = Math, VS = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', v2 = new THREE.Vector2(), M4 = new THREE.Matrix4();
const mat = (fs, un, d = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, defines: d, toneMapped: false }), U = v => ({ value: v });
const DEPTH = 'uniform highp sampler2D tD; uniform vec2 uC, uT; float lin(vec2 p) { float z = texture2D(tD, p).x; return uC.x * uC.y / (uC.y - z * (uC.y - uC.x)); } vec3 at(vec2 p) { float d = lin(p); return vec3((p * 2. - 1.) * uT * d, -d); }';
export class Post {
  constructor(r, o = {}) {
    this.r = r; this.o = o; this.q = new THREE.Mesh(new THREE.BufferGeometry(), null); const g = this.q.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q.frustumCulled = false; this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.sc.add(this.q); this.w = this.h = 0; this.blur = 0; this.prev = new THREE.Matrix4(); this.has = false; this.gl = o.bloom ?? 1;
    const C = this.C = { tD: U(null), uC: U(new THREE.Vector2(.35, 1000)), uT: U(new THREE.Vector2(1, 1)) }, N = o.ao || 9;
    // corners and contact shadows: short and long reach in one go
    this.mA = mat(`${DEPTH} varying vec2 u; uniform vec2 uH; void main() { vec3 P = at(u); float d = -P.z; if (d > 170.) { gl_FragColor = vec4(1., 1., 0., 1.); return; } vec2 px = uH; vec3 a = at(u + vec2(px.x, 0.)) - P, b = P - at(u - vec2(px.x, 0.)), c = at(u + vec2(0., px.y)) - P, e = P - at(u - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e));
float ph = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) * 6.2832, o = 0.; for (int i = 0; i < ${N}; i++) { float f = (float(i) + .5) / ${N}., R = mix(.22, 3.4, f * f), an = ph + float(i) * 2.39996; vec2 s = vec2(cos(an), sin(an)) * R * .72 / (uT * 2. * max(d, .6)); float m = length(s / px); if (m < 1.5) s *= 1.5 / max(m, .01); vec3 q = at(clamp(u + s, vec2(.001), vec2(.999))) - P; float l = length(q); o += max(0., dot(q, n) / (l + .001) - .11) * max(0., 1. - l * l / (R * R)); }
o = max(0., 1. - o * 2.9 / ${N}.); o = mix(o, 1., smoothstep(90., 170., d)); gl_FragColor = vec4(o, fract(d * .125), floor(d * .125) / 255., 1.); }`, { ...C, uH: U(new THREE.Vector2()) });
    this.mB = mat(`uniform sampler2D tA; uniform vec2 uH; varying vec2 u; float dp(vec4 c) { return (floor(c.b * 255. + .5) + c.g) * 8.; } float cl(float a, float b) { return abs(a) < abs(b) ? a : b; } void main() { vec4 c = texture2D(tA, u); float d = dp(c), s = c.r, w = 1.; vec4 e0 = texture2D(tA, u + vec2(uH.x, 0.)), e1 = texture2D(tA, u - vec2(uH.x, 0.)), e2 = texture2D(tA, u + vec2(0., uH.y)), e3 = texture2D(tA, u - vec2(0., uH.y)); vec2 gr = vec2(cl(dp(e0) - d, d - dp(e1)), cl(dp(e2) - d, d - dp(e3))); float k = 9. / (.12 + d * .02 + abs(gr.x) + abs(gr.y)) * .25;
for (int y = -2; y <= 1; y++) for (int x = -2; x <= 1; x++) { vec2 o = vec2(float(x), float(y)) + step(0., vec2(float(x), float(y))) * 1.; if (x == 0 && y == 0) o = vec2(1.); vec4 q = texture2D(tA, u + o * uH); float g = max(0., 1. - abs(dp(q) - d - dot(o, gr)) * k); s += q.r * g; w += g; } gl_FragColor = vec4(s / w, c.gba); }`, { tA: U(null), uH: U(new THREE.Vector2()) });
    this.mD = mat('uniform sampler2D tA; uniform vec2 uH; uniform float uK; varying vec2 u; vec3 f(vec2 o) { vec3 c = min(texture2D(tA, u + o * uH).rgb, vec3(14.)); if (uK > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uK * .55, uK * 1.6, l); c /= 1. + l * .12; } return c; } void main() { gl_FragColor = vec4((f(vec2(-1.)) + f(vec2(1., -1.)) + f(vec2(-1., 1.)) + f(vec2(1.))) * .25, 1.); }', { tA: U(null), uH: U(new THREE.Vector2()), uK: U(0) });
    this.mU = mat('uniform sampler2D tA; uniform vec2 uH; uniform float uK; varying vec2 u; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(tA, u + (vec2(float(i & 1), float(i >> 1)) * 2. - 1.) * uH * 1.1).rgb; gl_FragColor = vec4(c * .25 * uK, 1.); }', { tA: U(null), uH: U(new THREE.Vector2()), uK: U(1) }); this.mU.blending = THREE.AdditiveBlending; this.mU.transparent = true;
    this.mC = mat(`#include <common>
${DEPTH} uniform sampler2D tC, tA, tB; uniform vec3 uS, uSc; uniform float uE, uAo, uB, uBl, uK, uN, uHz, uSat, uV, uTi; uniform mat4 uI, uP; uniform vec2 uH; varying vec2 u;
vec3 fit(vec3 v) { return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); }
vec3 film(vec3 c) { c *= uE / .6; c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = fit(c); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
void main() { float d = lin(u); vec3 c = texture2D(tC, u).rgb;
#ifdef BLUR
if (uBl > .001) { vec4 w = uI * vec4(u * 2. - 1., texture2D(tD, u).x * 2. - 1., 1.); w /= w.w; vec4 p = uP * w; vec2 v = (u - (p.xy / p.w * .5 + .5)) * uBl; float l = length(v); v *= min(1., .055 / max(l, 1e-5)) * smoothstep(uK, uK + 5., d); if (dot(v, v) > 2e-7) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, s = 1.; for (int i = 0; i < 7; i++) { vec2 q = u + v * ((float(i) + n + .5) / 7. - .5); if (lin(q) > uK + 1.) { c += texture2D(tC, q).rgb; s += 1.; } } c /= s; } }
#endif
#ifdef AO
float a = texture2D(tA, u).r; float lm = dot(c, vec3(.2126, .7152, .0722)); a = mix(1., a, uAo * (1. - smoothstep(1.2, 4., lm))); c *= mix(vec3(a), vec3(pow(a, .82), pow(a, .92), a), .7);
#endif
vec3 dir = normalize(vec3((u * 2. - 1.) * uT, -1.)); float sv = max(dot(dir, uS), 0.), hz = 1. - exp(-min(d, 30000.) * uHz); c += uSc * (hz * (pow(sv, 5.) * .55 + pow(sv, 32.) * .5) + pow(sv, 90.) * .05);
c += texture2D(tB, u).rgb * uB; vec2 e = u - .5; c *= 1. - dot(e, e) * uV;
c = film(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat); c += (vec3(.012, .019, .03) * (1. - l) * (1. - l) * uTi + vec3(.02, .006, -.022) * l * l) * (1. - uN); c = clamp(c, 0., 1.); c = mix(c * 12.92, 1.055 * pow(c, vec3(.41666)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`, { ...C, tC: U(null), tA: U(null), tB: U(null), uS: U(new THREE.Vector3()), uSc: U(new THREE.Vector3()), uE: U(.8), uAo: U(.85), uB: U(.1), uBl: U(0), uK: U(8), uN: U(0), uHz: U(.0002), uSat: U(1.16), uV: U(.42), uTi: U(.6), uI: U(new THREE.Matrix4()), uP: U(new THREE.Matrix4()), uH: U(new THREE.Vector2()) }, { ...(o.ao !== 0 ? { AO: 1 } : {}), ...(o.blur !== false ? { BLUR: 1 } : {}) });
  }
  rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(max(1, w | 0), max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); }
  size() {
    const s = this.r.getDrawingBufferSize(v2); if (s.x === this.w && s.y === this.h) return; this.w = s.x; this.h = s.y; this.drop0(); const w = s.x, h = s.y, d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.c = this.rt(w, h, { depthBuffer: true, samples: this.o.samples ?? 4, depthTexture: d }); this.C.tD.value = d;
    if (this.o.ao !== 0) { const a = { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.a = [this.rt(w / 2, h / 2, a), this.rt(w / 2, h / 2, { type: THREE.UnsignedByteType })]; }
    this.b = []; let bw = w / 2, bh = h / 2; for (let i = 0; i < (this.o.levels || 5); i++) { bw /= 2; bh /= 2; if (min(bw, bh) < 6) break; this.b.push(this.rt(bw, bh)); }
  }
  go(m, to) { this.q.material = m; this.r.setRenderTarget(to || null); this.r.render(this.sc, this.cam); }
  // o: sun (direction in the world), col, night, exposure, keep (nothing nearer than this is blurred), blur
  render(scene, cam, o) {
    const r = this.r, ac = r.autoClear; this.size(); const C = this.C, m = this.mC.uniforms; r.setRenderTarget(this.c); r.autoClear = true; r.render(scene, cam); const au = r.shadowMap.needsUpdate; C.uC.value.set(cam.near, cam.far); const t = tan(cam.fov * PI / 360); C.uT.value.set(t * cam.aspect, t); r.autoClear = false;
    if (this.a) { const [a, b] = this.a; this.mA.uniforms.uH.value.set(1 / a.width, 1 / a.height); this.go(this.mA, a); this.mB.uniforms.tA.value = a.texture; this.mB.uniforms.uH.value.set(1 / a.width, 1 / a.height); this.go(this.mB, b); m.tA.value = b.texture; }
    const D = this.mD.uniforms, Q = this.mU.uniforms, B = this.b; let s = this.c; B.forEach((b, i) => { D.tA.value = s.texture; D.uH.value.set(i ? 1 / s.width : 1.6 / s.width, i ? 1 / s.height : 1.6 / s.height); D.uK.value = i ? 0 : (o.glow ?? 1.15); this.go(this.mD, b); s = b; }); for (let i = B.length - 1; i > 0; i--) { Q.tA.value = B[i].texture; Q.uH.value.set(1 / B[i].width, 1 / B[i].height); Q.uK.value = .95; this.go(this.mU, B[i - 1]); }
    m.tC.value = this.c.texture; m.tB.value = B[0]?.texture || null; m.uB.value = (o.bloom ?? .075) * this.gl; m.uE.value = o.exposure; m.uN.value = o.night || 0; m.uS.value.copy(o.sun).transformDirection(cam.matrixWorldInverse); m.uSc.value.set(...o.col); m.uHz.value = o.haze ?? .0002; m.uK.value = o.keep ?? 8; m.uSat.value = o.sat ?? 1.16; m.uAo.value = o.ao ?? .85; m.uTi.value = o.tint ?? .6;
    M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); m.uP.value.copy(this.has ? this.prev : M4); m.uI.value.copy(M4).invert(); m.uBl.value = this.has ? min(1, o.blur || 0) : 0; this.prev.copy(M4); this.has = true;
    this.go(this.mC, null); r.autoClear = ac; r.shadowMap.needsUpdate = au;
  }
  cut() { this.has = false; }
  // one step cheaper; false when nothing is left to save
  lower() { if (this.o.ao !== 0) { this.o.ao = 0; this.w = 0; delete this.mC.defines.AO; this.mC.needsUpdate = true; return true; } if ((this.o.samples ?? 4) > 2) { this.o.samples = 2; this.w = 0; delete this.mC.defines.BLUR; this.mC.needsUpdate = true; return true; } return false; }
  drop0() { this.c?.depthTexture?.dispose(); this.c?.dispose(); for (const x of [...(this.a || []), ...(this.b || [])]) x.dispose(); this.c = this.a = this.b = null; }
  drop() { this.drop0(); for (const m of [this.mA, this.mB, this.mD, this.mU, this.mC]) m.dispose(); this.q.geometry.dispose(); this.w = this.h = 0; }
}
