// What a wet road mirrors: the street itself, seen from below through the surface of the road. The camera is turned over at the height of the road,
// the picture is laid on the asphalt where it belongs, smeared downwards where the road is only damp and sharp where the water stands.
import * as THREE from 'three';
const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true;
export const MR = { uRef: { value: none }, uRefM: { value: new THREE.Matrix4() }, uRefK: { value: 0 } }, Y = .085;
export const MR_PARS = `uniform sampler2D uRef; uniform mat4 uRefM; uniform float uRefK;
vec3 refl(vec3 w, float pud, vec2 bump, out float f) { vec3 V = cameraPosition - w; float d = length(V); vec4 p = uRefM * vec4(w, 1.); f = 0.; if (p.w <= 0. || uRefK < .01) return vec3(0.); vec2 q = p.xy / p.w + bump * (1. - pud * .85) * .02; float c = V.y / d, r = mix(1., .18, pud), s = r * mix(.05, .022, clamp(d / 70., 0., 1.)); vec3 a = vec3(0.); float t = 0., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
for (int i = -3; i <= 3; i++) { float k = (float(i) + j * .9) / 3., e = 1. - abs(k) * .62; a += min(textureLod(uRef, clamp(q + vec2(k * s * .1, k * s * 1.6), vec2(.002), vec2(.998)), r * 2.6).rgb, vec3(9.)) * e; t += e; }
f = clamp((.075 + .925 * pow(1. - c, 4.)) * mix(.8, 1.15, pud), 0., .92) * uRefK; return a / t; }`;
// goes before the last lines of a material of the ground; pud: standing water, bump: the relief of the ground
export const MR_OUT = (pud, bump) => `{ float rf; vec3 rc = refl(vW, ${pud}, ${bump}, rf); outgoingLight = (outgoingLight - totalSpecular * uRefK) * (1. - rf) + rc * rf; }\n#include <opaque_fragment>`;
const V = () => new THREE.Vector3(), a = V(), b = V(), U = V(), P = new THREE.Plane(), Q = new THREE.Vector4(), C4 = new THREE.Vector4(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export class Mirror {
  constructor(S) { this.S = S; this.c = new THREE.PerspectiveCamera(); this.t = null; this.n = 0; }
  // how strongly the road mirrors: rain most of all; on a dry evening the streets are only washed
  want() { const S = this.S, q = S.season, w = Math.min(1, q.wet) * (1 - q.snow); return S.aloft || S.fly || S.c.d > 40 || S.cam.position.y > 30 ? 0 : Math.max(w, (S.night || 0) * .34 * (1 - q.snow)); }
  frame() {
    const S = this.S, r = S.r, k = this.want(); MR.uRefK.value = 0; MR.uRef.value = none; if (k < .04 || this.off || this.n++ < 2) return; /* the shadows of the sun are drawn with the first picture */
    const every = this.slow ? 3 : S.high ? 1 : 2; if (this.has && this.n % every) { MR.uRef.value = this.t.texture; MR.uRefK.value = k; return; }
    const z = r.getDrawingBufferSize(U2), h = this.slow ? .25 : S.high ? .5 : .34, w = Math.max(64, Math.round(z.x * h)), e = Math.max(64, Math.round(z.y * h)); if (!this.t || this.t.width !== w || this.t.height !== e) { this.t?.dispose(); this.t = new THREE.WebGLRenderTarget(w, e, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); }
    const c = this.c, m = S.cam; m.updateMatrixWorld(); a.setFromMatrixPosition(m.matrixWorld); b.set(0, 0, -1).transformDirection(m.matrixWorld); U.set(0, 1, 0).transformDirection(m.matrixWorld); if (a.y < Y + .05) { this.has = 0; return; }
    c.position.set(a.x, 2 * Y - a.y, a.z); c.up.set(U.x, -U.y, U.z); c.lookAt(a.x + b.x, c.position.y - b.y, a.z + b.z); c.near = m.near; c.far = m.far; c.updateMatrixWorld(); c.projectionMatrix.copy(m.projectionMatrix);
    MR.uRefM.value.copy(BIAS).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // nothing below the road gets into the picture
    P.setFromNormalAndCoplanarPoint(a.set(0, 1, 0), b.set(0, Y, 0)).applyMatrix4(c.matrixWorldInverse); const j = c.projectionMatrix.elements; C4.set(P.normal.x, P.normal.y, P.normal.z, P.constant); Q.set((Math.sign(C4.x) + j[8]) / j[0], (Math.sign(C4.y) + j[9]) / j[5], -1, (1 + j[10]) / j[14]); C4.multiplyScalar(2 / C4.dot(Q)); j[2] = C4.x; j[6] = C4.y; j[10] = C4.z + 1; j[14] = C4.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const hid = [], f = o => { if (o?.visible) { o.visible = false; hid.push(o); } }; for (const o of S.s?.meshes || []) f(o); f(S.gras?.o); f(S.rain); f(S.flakes); f(S.un?.m); f(S.un2?.m); f(S.bm); f(S.pl); if (S.E?.seat) { f(S.rig?.g); f(S.me?.g); }
    const t0 = r.getRenderTarget(), nu = r.shadowMap.needsUpdate, ac = r.autoClear, gs = S.glowM?.size; r.shadowMap.needsUpdate = false; r.autoClear = true; if (gs) S.glowM.size = gs * h; r.setRenderTarget(this.t); r.clear(); r.render(S.scene, c); r.setRenderTarget(t0); if (gs) S.glowM.size = gs; r.shadowMap.needsUpdate = nu; r.autoClear = ac; for (const o of hid) o.visible = true;
    MR.uRef.value = this.t.texture; MR.uRefK.value = k; this.has = 1;
  }
  // other cameras (the mirrors of the car, the cube of the paint) look from elsewhere
  rest() { MR.uRefK.value = 0; MR.uRef.value = none; }
  drop() { this.rest(); this.t?.dispose(); this.t = null; }
}
const U2 = new THREE.Vector2();
