import * as THREE from 'three';
export const uni = { uNight: { value: 0 }, uTime: { value: 0 } };
const TL = new THREE.TextureLoader();
export const tex = (n, srgb = true) => { const t = TL.load('/city/tex/' + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const S = o => new THREE.MeshStandardMaterial(o);
// every material: size of one texture tile in metres (uv are laid out in metres by Builder)
function pbr(name, size, o = {}, ns = 1) { const m = S({ map: tex(name + '_d'), normalMap: tex(name + '_n', false), normalScale: new THREE.Vector2(ns, ns), roughness: .92, ...o }); m.userData.size = size; return m; }
const patch = (m, vs, fs, key) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); if (vs) vs(s); if (fs) fs(s); }; m.customProgramCacheKey = () => key; return m; };
// walls take the colour of their own building (aTint is an instanced attribute)
const tint = (m, k) => patch(m, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTint; varying vec3 vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = aTint;'); },
  s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vTint;'); }, 'tint' + k);
// glass: reflects the sky by day; at night some windows of every building are lit
const glass = patch(S({ color: 0x24343d, roughness: .07, metalness: .55, envMapIntensity: 1.5 }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit; varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit <= 0. ? -1. : fract(aLit * 7.31 + float(gl_InstanceID) * .377);'); },
  s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; uniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vLit >= 0. && vLit < .62) totalEmissiveRadiance += mix(vec3(1., .62, .27), vec3(1., .85, .6), fract(vLit * 9.) * .7) * uNight * .5;'); }, 'glass');
const glow = (c, k) => patch(S({ color: c, roughness: .6 }), null, s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uNight * ' + k + ';'); }, 'glow' + k);
const sway = (m, amt) => patch(m, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float sw = sin(uTime * 1.3 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .27 + position.y * .5) * ${amt} * max(position.y - 1.5, 0.);
transformed.x += sw; transformed.z += sw * .6;
#endif`); }, null, 'sway' + amt);
const leafTex = canvasTex(256, 256, (g, w) => { const R = (a, b) => a + Math.random() * (b - a); for (let i = 0; i < 210; i++) { const a = R(0, 6.28), r = Math.sqrt(Math.random()) * 104, l = R(40, 100); g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(R(0, 6.28)); g.fillStyle = `hsl(${R(72, 104)} ${R(34, 56)}% ${l * .42}%)`; g.beginPath(); g.ellipse(0, 0, R(9, 17), R(4, 7.5), 0, 0, 7); g.fill(); g.restore(); } });
export const M = {
  wall: tint(pbr('plaster', 5, { roughness: .95 }, .7), 'w'), white: pbr('plaster', 5, { color: 0xe6ddcd }, .6), brick: tint(pbr('brick', 2.6, {}, 1), 'b'), stone: pbr('stone', 3.2, { color: 0xf1e2c4 }),
  conc: pbr('concrete', 4, { color: 0xffffff }, .6), roof: pbr('roof', 3.4, { roughness: .8 }, 1.4), paving: pbr('paving', 3.4, { color: 0xffffff }, .8), soil: pbr('soil', 5, { color: 0xb89a7c }), lawn: pbr('grass', 5, { color: 0xb9d27c }, .8),
  asphalt: pbr('asphalt', 9, { color: 0xb9b4ac, roughness: .95, envMapIntensity: .6 }, .5), wood: S({ color: 0x7b5434, roughness: .75 }), dark: S({ color: 0x2b2f33, roughness: .7 }), metal: S({ color: 0xaeb6bb, roughness: .38, metalness: .8 }), frame: S({ color: 0xf2efe9, roughness: .55 }),
  teal: S({ color: 0x1f6468, roughness: .34, metalness: .1, envMapIntensity: 1.1 }), gold: S({ color: 0xe0b145, roughness: .24, metalness: 1, envMapIntensity: 1.4 }), blue: S({ color: 0x31557c, roughness: .55 }), red: S({ color: 0x7e2f26, roughness: .85 }), yellow: S({ color: 0xb98a3a, roughness: .85 }), green: S({ color: 0x3a5f38, roughness: .85 }),
  crop: S({ color: 0x4d6b26, roughness: 1 }), wheat: S({ color: 0xa3843f, roughness: 1 }), water: S({ color: 0x3f8fa0, roughness: .06, metalness: .2, envMapIntensity: 1.4 }), paint: S({ color: 0xc9c5ba, roughness: .8 }), rubber: S({ color: 0x17181a, roughness: .9 }),
  solar: S({ roughness: .16, metalness: .55, envMapIntensity: 1.5, map: canvasTex(128, 128, (g, w) => { g.fillStyle = '#12284d'; g.fillRect(0, 0, w, w); g.strokeStyle = '#8fa3bd'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, w); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }) }),
  bark: S({ color: 0x5e4a37, roughness: 1 }), glass, lamp: glow(0xffd79a, '1.5'), sign: glow(0xffffff, '.8'), carBody: tint(S({ color: 0xffffff, roughness: .28, metalness: .35 }), 'c'), tail: glow(0xc02418, '2.2'),
  leaf: sway(S({ map: leafTex, alphaTest: .42, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .5 }), '.011'), leaf2: sway(S({ map: leafTex, color: 0xc7d8a0, alphaTest: .42, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .5 }), '.017'), pine: sway(S({ map: leafTex, color: 0x5f8a66, alphaTest: .42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .4 }), '.006'),
};
M.solar.map.wrapS = M.solar.map.wrapT = THREE.RepeatWrapping; M.solar.userData.size = 1.6;
for (const [k, f] of [['asphalt', 2.1], ['paving', 1.9], ['brick', 1.25], ['conc', 1.25], ['lawn', 1.35]]) M[k].color.multiplyScalar(f);
for (const k in M) { M[k].name = k; M[k].userData.size ||= 4; }
TL.load('/icons/icon-192.png', t => { t.colorSpace = THREE.SRGBColorSpace; M.sign.map = t; M.sign.needsUpdate = true; });
