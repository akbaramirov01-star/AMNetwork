// Real cars of the street (tools/traffic.mjs): one mesh without pictures. The colour of every point stands in the attribute aCo, its fourth
// number says what it is (role + 16 x wheel): 0 dark plastic, 1 paint, 2 glass, 3 chrome, 4 headlight, 5 tail light, 6 indicator, 7 tyre,
// 8 rim, 9 plate, 10 as it is. What changes from car to car comes with the instance: aB paint, aR roof and bonnet of a taxi, aL band, aC motion.
import * as THREE from 'three';
import { uni } from './mats.js';
// [bonnet begins at z, roof from z, roof to z, height of the bonnet] in shares of the length and height: where the film of a taxi lies
export const FILM2 = { evsuv: [.2, .16, -.46, .86], ev: [.2, .1, -.3, .84] };
export function carMat(name, W, size) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, envMapIntensity: 1.05 }), w = [0, 1, 2, 3].map(i => new THREE.Vector4(...(W[i] || [0, 0, 0, .3]))), F = FILM2[name] || [.22, .12, -.3, .82];
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uW: { value: w }, uD: { value: new THREE.Vector3(...size) }, uK: { value: new THREE.Vector4(...F) }, uNight: uni.uNight, uSnow: uni.uSnow, uTime: uni.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCo, aR, aL, aC; attribute vec3 aB; attribute float aDm; uniform vec4 uW[4]; varying vec3 vB, vO, vCo; varying vec4 vR, vL, vC; varying float vNy, vDm; varying float vRo, vWh;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float ro = floor(aCo.a * 255. + .5), wi = floor(ro / 16.); vRo = ro - wi * 16.; vWh = wi; float wa = 0., wb = 0.; vec4 wq = vec4(0., 0., 0., 1.); if (wi > .5) { wq = uW[int(wi) - 1]; wa = aC.x / max(.1, wq.w); wb = wq.z > 0. ? aC.y : 0.; float c = cos(wa), sn = sin(wa); objectNormal = vec3(objectNormal.x, objectNormal.y * c - objectNormal.z * sn, objectNormal.y * sn + objectNormal.z * c); c = cos(wb); sn = sin(wb); objectNormal = vec3(objectNormal.x * c + objectNormal.z * sn, objectNormal.y, -objectNormal.x * sn + objectNormal.z * c); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vB = aB; vR = aR; vL = aL; vC = aC; vO = position; vDm = aDm; vNy = normal.y; vCo = pow(aCo.rgb, vec3(2.2)); if (wi > .5) { vec3 q = transformed - wq.xyz; float c = cos(wa), sn = sin(wa); q = vec3(q.x, q.y * c - q.z * sn, q.y * sn + q.z * c); c = cos(wb); sn = sin(wb); q = vec3(q.x * c + q.z * sn, q.y, -q.x * sn + q.z * c); transformed = q + wq.xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNight, uSnow, uTime; uniform vec3 uD; uniform vec4 uK; varying vec3 vB, vO, vCo; varying vec4 vR, vL, vC; varying float vNy, vDm, vRo, vWh; float is(float r) { return step(abs(vRo - r), .5); }`)
      .replace('#include <map_fragment>', `float paint = is(1.), glass = is(2.), zz = vO.z / uD.z, yy = vO.y / uD.y; vec3 body = vB;
float top = step(.8, yy) * step(uK.z, zz) * step(zz, uK.y) * smoothstep(.35, .6, vNy), hood = step(1.5, vR.a) * smoothstep(.66, .74, vNy) * step(.4, yy) * step(yy, uK.w) * step(uK.x, zz), wrap = min(1., vR.a) * max(top, hood); body = mix(body, vR.rgb, wrap);
float bnd = step(.5, yy) * step(yy, .57 + step(1.5, vL.a) * .02) * (1. - smoothstep(.5, .7, abs(vNy))); if (vL.a > 1.5) bnd *= step(.5, fract(vO.z * 2.6 + step(.545, yy) * .5)); body = mix(body, vL.rgb, min(1., vL.a) * bnd); diffuseColor.rgb = mix(vCo, body, paint);
if (vDm > .02) { float sc = fract(sin(dot(floor(vO.xy * vec2(9., 60.) + vO.z * 40.), vec2(12.9, 78.2))) * 43758.5), br = fract(sin(dot(floor(vO * 34.), vec3(7.1, 91.7, 33.3))) * 9137.3); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.32, .32, .33), vec3(.05, .05, .055), step(.5, br)), smoothstep(.25, 1., vDm) * step(.62 - vDm * .3, sc) * .85); paint *= 1. - vDm * .7; }
if (glass > .5) diffuseColor.rgb = vec3(.012, .016, .018); float dust = smoothstep(.34, .0, vO.y) * .35 * (1. - glass); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .21, .17), dust * (paint + is(0.) * .6 + is(7.) * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95), uSnow * .8 * smoothstep(.6, .9, vNy) * (1. - min(1., vC.w) * .6) * step(vWh, .5));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = paint > .5 ? .2 + dust : glass > .5 ? .06 : is(3.) > .5 ? .16 : is(4.) + is(5.) + is(6.) > .5 ? .12 : is(8.) > .5 ? .34 : is(7.) > .5 ? .92 : .62;')
      .replace('#include <metalnessmap_fragment>', 'float lum = max(vB.r, max(vB.g, vB.b)), metalnessFactor = is(3.) > .5 ? 1. : is(8.) > .5 ? .7 : paint > .5 ? (lum > .8 ? .05 : lum < .1 ? .25 : .5) * (1. - wrap) : 0.;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float on = step(.5, vC.w); totalEmissiveRadiance += vec3(1.7, .05, .03) * is(5.) * (.05 + (vC.z * 1.5 + uNight * .7) * on); totalEmissiveRadiance += vec3(1.5, 1.42, 1.25) * is(4.) * uNight * on * smoothstep(.3, .75, max(vCo.r, vCo.g)); if (vC.w > 1.5) { float iL = step(vC.w, 2.5) + step(3.5, vC.w), iR = step(2.5, vC.w), sd = vO.x > 0. ? iL : iR, cor = max(is(6.), (is(4.) + is(5.)) * smoothstep(.36, .41, abs(vO.x) / uD.x)); totalEmissiveRadiance += vec3(3.4, 1.25, .06) * cor * sd * smoothstep(.3, .5, .5 + .5 * sin(uTime * 9.2)); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(2.8));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'car2'; return m;
}
