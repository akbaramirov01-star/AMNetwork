import * as THREE from 'three';
import { Pics } from './squeeze.js';
import './far.js';
import { A } from './asset.js';
export const uni = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uSky: { value: 0 }, uTime: { value: 0 }, uSnow: { value: 0 }, uAut: { value: 0 }, uBare: { value: 0 }, uBloom: { value: 0 }, uWet: { value: 0 }, uRoad: { value: new THREE.Vector3(1, 1, 0) } };
// roads of a country: cracks and patches, how light the asphalt is, how fresh the paint is
export const ROADS = { dushanbe: [.05, .6, .97], tj: [.35, .74, .7], uz: [.35, .8, .65], kz: [.45, .84, .55], ru: [.4, .8, .6], tr: [.5, .86, .35], eg: [.9, .95, .1], ma: [.5, .9, .4], ae: [.05, .72, .97], qa: [.05, .72, .97], pk: [.9, .95, .1], id: [.45, .82, .5], my: [.3, .78, .65], cn: [.15, .76, .85], jp: [.2, .8, .85], gb: [.5, .84, .5], fr: [.5, .88, .5], de: [.35, .84, .7], ba: [.6, .88, .35], us: [1, .98, .05] };
const TL = new Pics();
export const tex = (n, srgb = true) => { const t = TL.load(A('tex/' + n + '.webp')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const S = o => new THREE.MeshStandardMaterial(o);
// one shader for all surfaces: snow lies on what looks up, walls take the colour of their own building (aTint),
// plain parts carry colour, roughness, metalness and night glow in the vertices (aCol, aRM), leaves sway and turn gold
function skin(m, o = {}) {
  const V = ['attribute float aLit; varying float vLit; varying float vUp;'], v = ['vUp = normal.y; vLit = aLit;'], F = ['uniform float uNight, uSnow, uAut, uWet; varying float vLit; varying float vUp;'], c = [], r = [], e = [];
  if (o.tint) { V.push('attribute vec3 aTint; varying vec3 vTint;'); v.push('vTint = aTint;'); F.push('varying vec3 vTint;'); c.push('diffuseColor.rgb *= vTint;'); }
  if (o.flat) { V.push('attribute vec3 aCol; attribute vec3 aRM; varying vec3 vCol; varying vec3 vRM;'); v.push('vCol = aCol; vRM = aRM;'); F.push('varying vec3 vCol; varying vec3 vRM;'); c.push('diffuseColor.rgb = vCol;'); r.push('roughnessFactor = vRM.x;'); e.push('totalEmissiveRadiance += vCol * vRM.z * uNight;'); }
  if (o.glass) { v.push('#ifdef USE_INSTANCING\nvLit = aLit <= 0. ? -1. : fract(aLit * 7.31 + float(gl_InstanceID) * .377);\n#endif'); e.push('if (vLit >= 0. && vLit < .62) totalEmissiveRadiance += mix(vec3(1., .62, .27), vec3(1., .85, .6), fract(vLit * 9.) * .7) * uNight * .5;'); }
  if (o.sway) { V.push('uniform float uTime;'); v.push(`#ifdef USE_INSTANCING\nfloat sw = sin(uTime * 1.3 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .27 + position.y * .5) * ${o.sway} * max(position.y - 1.5, 0.); transformed.x += sw; transformed.z += sw * .6;\n#endif`); }
  if (o.aut) c.push('diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.g * mix(vec3(2.5, 1.45, .22), vec3(2.6, .82, .2), fract(vLit * 3.1 + float(gl_FrontFacing) * .2 + diffuseColor.r * 9.)), uAut * .9);');
  const sn = o.snow === undefined ? 1 : o.snow; if (sn) c.push(`float sn = uSnow * ${sn.toFixed(2)} * smoothstep(.3, .75, vUp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .94), sn);`);
  if (o.wet) r.push('roughnessFactor = mix(roughnessFactor, .34, uWet * smoothstep(.6, .9, vUp));');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V.join('\n')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v.join('\n'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + F.join('\n')).replace('#include <map_fragment>', '#include <map_fragment>\n' + c.join('\n')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + r.join('\n')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + e.join('\n'));
    if (o.flat) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vRM.y;');
  };
  m.customProgramCacheKey = () => 'skin' + JSON.stringify(o); return m;
}
// every textured material: size of one tile in metres (uv are laid out in metres by Builder)
function pbr(name, size, o = {}, ns = 1, sk = {}) { const m = S({ map: tex(name + '_d'), normalMap: tex(name + '_n', false), normalScale: new THREE.Vector2(ns, ns), roughness: .92, ...o }); m.userData.size = size; return skin(m, sk); }
const leafTex = canvasTex(256, 256, g => { const R = (a, b) => a + Math.random() * (b - a); for (let i = 0; i < 210; i++) { const a = R(0, 6.28), r = Math.sqrt(Math.random()) * 104, l = R(40, 100); g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(R(0, 6.28)); g.fillStyle = `hsl(${R(72, 104)} ${R(34, 56)}% ${l * .42}%)`; g.beginPath(); g.ellipse(0, 0, R(9, 17), R(4, 7.5), 0, 0, 7); g.fill(); g.restore(); } });
const leaf = (o, s) => skin(S({ map: leafTex, alphaTest: .42, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .5, ...o }), s);
// plain colours share one material: far fewer draw calls, which is what phones need. [colour, roughness, metalness, night glow]
export const FLAT = { wood: [0x7b5434, .75], dark: [0x2b2f33, .7], metal: [0xaeb6bb, .38, .8], frame: [0xf2efe9, .55], teal: [0x1f6468, .34, .1], gold: [0xe0b145, .24, 1], blue: [0x31557c, .55], red: [0x7e2f26, .85], yellow: [0xb98a3a, .85], green: [0x3a5f38, .85], crop: [0x4d6b26, 1], wheat: [0xa3843f, 1], paint: [0xc9c5ba, .8], rubber: [0x17181a, .9], bark: [0x5e4a37, 1], lamp: [0xffd79a, .6, 0, 1.5], tail: [0xc02418, .6, 0, 2.2], cloth: [0xe8e2d2, .9], cream: [0xe3d3b4, .8] };
for (const k in FLAT) { const c = new THREE.Color(FLAT[k][0]); FLAT[k] = { c: [c.r, c.g, c.b], m: [FLAT[k][1], FLAT[k][2] || 0, FLAT[k][3] || 0] }; }
export const M = {
  flat: skin(S({ envMapIntensity: 1.15, metalness: 1 }), { flat: 1, snow: .85 }),
  wall: pbr('plaster', 5, { roughness: .95 }, .7, { tint: 1 }), white: pbr('plaster', 5, { color: 0xe6ddcd }, .6), brick: pbr('brick', 2.6, {}, 1, { tint: 1 }), stone: pbr('stone', 3.2, { color: 0xf1e2c4 }),
  conc: pbr('concrete', 4, { color: 0xffffff }, .6), roof: pbr('roof', 3.4, { roughness: .8 }, 1.4), paving: pbr('paving', 3.4, { color: 0xffffff }, .8, { snow: .55, wet: 1 }), soil: pbr('soil', 5, { color: 0xb89a7c }, 1, { snow: .7 }), lawn: pbr('grass', 5, { color: 0xb9d27c }, .8),
  asphalt: pbr('asphalt', 9, { color: 0xb9b4ac, roughness: .95, envMapIntensity: .6 }, .5, { snow: .16, wet: 1 }), mark: skin(S({ color: 0xc9c5ba, roughness: .8 }), { snow: .1 }),
  water: S({ color: 0x3f8fa0, roughness: .06, metalness: .2, envMapIntensity: 1.4 }),
  solar: S({ roughness: .16, metalness: .55, envMapIntensity: 1.5, map: canvasTex(128, 128, (g, w) => { g.fillStyle = '#12284d'; g.fillRect(0, 0, w, w); g.strokeStyle = '#8fa3bd'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, w); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }) }),
  glass: skin(S({ color: 0x24343d, roughness: .07, metalness: .55, envMapIntensity: 1.5 }), { glass: 1, snow: 0 }), sign: skin(S({ color: 0xffffff, roughness: .6, emissive: 0xffffff, emissiveIntensity: 0 }), { snow: 0 }), carBody: skin(S({ color: 0xffffff, roughness: .28, metalness: .35 }), { tint: 1, snow: .3 }),
  leaf: leaf({}, { sway: '.011', aut: 1, snow: .7 }), leaf2: leaf({ color: 0xc7d8a0 }, { sway: '.017', aut: 1, snow: .7 }), pine: leaf({ color: 0x5f8a66, roughness: 1, envMapIntensity: .4 }, { sway: '.006', snow: .85 }),
};
M.solar.map.wrapS = M.solar.map.wrapT = THREE.RepeatWrapping; M.solar.userData.size = 1.6;
for (const [k, f] of [['asphalt', 2.1], ['paving', 1.9], ['brick', 1.25], ['conc', 1.25], ['lawn', 1.35]]) M[k].color.multiplyScalar(f);
for (const k in M) { M[k].name = k; M[k].userData.size ||= 4; }
TL.load('/icons/icon-192.png', t => { t.colorSpace = THREE.SRGBColorSpace; M.sign.map = M.sign.emissiveMap = t; M.sign.needsUpdate = true; });
