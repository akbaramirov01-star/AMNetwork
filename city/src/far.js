// Long shadows: the sun light has a sharp shadow map round the hero; beyond it a second, calm map of the whole quarter
// (or of the whole city during the flight) is drawn only now and then. Every lit material reads it by itself.
import * as THREE from 'three';
const none = new THREE.DepthTexture(1, 1); none.compareFunction = THREE.LessEqualCompare; none.minFilter = none.magFilter = THREE.LinearFilter; none.needsUpdate = true;
export const FAR = { uFarM: { value: none }, uFarV: { value: new THREE.Matrix4() }, uFarP: { value: new THREE.Vector4(0, 0, 0, 0) } };
const PARS = `#include <common>
uniform highp sampler2DShadow uFarM; uniform mat4 uFarV; uniform vec4 uFarP;
float farShade(vec3 c, vec3 n, vec3 v) { if (uFarP.x < .5) return 1.; vec2 e = abs(c.xy - .5); float w = smoothstep(.4, .492, max(e.x, e.y)); if (w <= 0.) return 1.; vec3 p = cameraPosition + (n * uFarP.z - v) * mat3(viewMatrix); vec3 q = (uFarV * vec4(p, 1.)).xyz; e = abs(q.xy - .5); float o = max(e.x, e.y); if (o > .499 || q.z > 1.) return 1.; q.z -= uFarP.w; float t = uFarP.y; float s = (texture(uFarM, vec3(q.xy + vec2(-.6, -1.4) * t, q.z)) + texture(uFarM, vec3(q.xy + vec2(1.4, -.6) * t, q.z)) + texture(uFarM, vec3(q.xy + vec2(.6, 1.4) * t, q.z)) + texture(uFarM, vec3(q.xy + vec2(-1.4, .6) * t, q.z))) * .25; return mix(1., s, w * (1. - smoothstep(.46, .499, o))); }`;
const KEY = 'vDirectionalShadowCoord[ i ] ) : 1.0;', BODY = THREE.ShaderChunk.lights_fragment_begin.replace(KEY, KEY + '\n\t\tdirectLight.color *= receiveShadow ? farShade( vDirectionalShadowCoord[ i ].xyz, geometryNormal, vViewPosition ) : 1.0;');
if (!BODY.includes('farShade')) console.warn('far shadow: chunk changed');
function base(s) { if (!s.fragmentShader.includes('#include <lights_fragment_begin>') || !s.fragmentShader.includes('vViewPosition')) return; Object.assign(s.uniforms, FAR); s.fragmentShader = s.fragmentShader.replace('#include <common>', PARS).replace('#include <lights_fragment_begin>', BODY); }
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true, get() { return this._obc || base; }, set(f) { const w = function (s, r) { base(s); f.call(this, s, r); }; w.toString = () => f.toString(); this._obc = w; } });
// very bright glints are tamed before the picture is smoothed, otherwise edges of cars and windows turn into stairs
THREE.ShaderChunk.opaque_fragment += '\nif ( gl_FragColor.a > 0. ) { float hm = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ); gl_FragColor.rgb /= 1. + max( 0., hm - 1.6 ) * .42; }';
export class FarMap {
  constructor(r, size) {
    this.r = r; const l = this.l = new THREE.DirectionalLight(); l.castShadow = true; const s = l.shadow; s.mapSize.set(size, size); s.bias = 0; s.normalBias = 0; this.size = size; this.want = null; this.t = 0; this.dir = new THREE.Vector3(0, -1, 0);
    // it is drawn inside the ordinary shadow pass, so that nothing of the renderer has to be prepared twice
    const m = r.shadowMap; if (!m.amn) { m.amn = m.render; m.render = function (L, scene, cam) { const f = m.far, w = f?.want; if (w && w.scene === scene) { f.want = null; const n = m.needsUpdate; m.needsUpdate = true; f.pass = true; w.before?.(); m.amn.call(m, [f.l], scene, cam); w.after?.(); f.pass = false; m.needsUpdate = n; f.ready(w); } m.amn.call(m, L, scene, cam); }; }
    m.far = this;
  }
  // ask for a new picture: centre, half size of the square, height of the highest thing
  ask(scene, dir, x, z, R, H = 320, o = {}) { const l = this.l, c = l.shadow.camera, D = R * 1.5 + H * 2; l.target.position.set(x, 0, z); l.position.copy(dir).multiplyScalar(D).add(l.target.position); c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = D * 2.2; c.updateProjectionMatrix(); l.updateMatrixWorld(); l.target.updateMatrixWorld(); this.dir.copy(dir); this.want = { scene, R, D, far: c.far, ...o }; }
  ready(w) { FAR.uFarM.value = this.l.shadow.map.depthTexture; FAR.uFarV.value.copy(this.l.shadow.matrix); const px = w.R * 2 / this.size; FAR.uFarP.value.set(1, 1 / this.size, px * 1.1, .35 * px / w.far + .0002); this.R = w.R; }
  off() { FAR.uFarP.value.x = 0; this.want = null; this.R = 0; }
  drop() { this.off(); FAR.uFarM.value = none; const s = this.l.shadow; s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = null; if (this.r.shadowMap.far === this) this.r.shadowMap.far = null; }
}
