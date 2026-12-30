// The detailed car of tools/real.mjs: what each of its materials is made of, how much daylight reaches every point (baked into the colour of the
// points), lamps that burn, and two screens that are drawn by us: the instruments behind the wheel and the map in the middle.
import * as THREE from 'three';
import { sheen, shaded } from './sheen.js';
const { min, max, PI, round, sin, cos } = Math, St = THREE.MeshStandardMaterial, Ph = THREE.MeshPhysicalMaterial;
export const CABIN = /^(shell|dash|panelF|panelR|seatF|seatR|console|wheelhub|trim|trimS|trimW|clothW|clothG|roofc|wood|floor|belt|buttons)$/, CLEAR = /glass$|^crystal$|^taildiff$/;
// daylight of the point, reflections of the street; inside: the sun comes only where the sky is seen, so no light leaks through the roof
const light = (q, key, more = '', emi = '', inside = false) => { const old = q.onBeforeCompile; q.onBeforeCompile = (s, r) => { old.call(q, s, r);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying float vAo; varying vec3 vCar; uniform mat4 uCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = color.r; vCar = (uCar * modelMatrix * vec4(position, 1.)).xyz;'); shaded(s, inside ? .0044 : .0034);
  if (key === 'paint' && q.userData.fastback) {
    // Panel distances are attached to the moving mesh. Roll the normals
    // into the join, then occlude both diffuse and reflected light at its lip.
    s.vertexShader = 'attribute vec4 panelEdge; varying vec4 vEdge;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = panelEdge * .00005;');
    s.fragmentShader = 'varying vec4 vEdge;\n' + s.fragmentShader
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        vec2 edgePair = min(vEdge.xy,vEdge.zw);
        float gap = min(edgePair.x,edgePair.y);
        // Split the fixed bumper returns from wheel arch to lamp housing.
        float front = step(0.,vCar.z);
        float run = abs(vCar.z) - mix(1.53,1.84,front);
        float joint = abs(vCar.y - mix(.596,.56,front) - run*mix(.16,.39,front));
        float mask = smoothstep(.74,.82,abs(vCar.x))*smoothstep(.0,.04,run)
                   * (1.-smoothstep(.79,.87,run)) * (1.-front*smoothstep(.31,.34,run));
        gap = min(gap,joint+.04*(1.-mask));
        vec2 grad = vec2(dFdx(gap),dFdy(gap));
        float px = max(.0003,length(grad));
        float detail = smoothstep(.00006,.0009,length(grad)) * (1.-smoothstep(.012,.035,px));
        float recess = detail * (1.-smoothstep(.0015,.004+px*.45,gap)) * min(1.,.005/px);
        float bevel = detail * (1.-smoothstep(.001,.008,gap));
        vec3 delta = dFdx(vViewPosition)*grad.x + dFdy(vViewPosition)*grad.y;
        delta -= normal*dot(delta,normal);
        delta *= inversesqrt(max(1.e-14,dot(delta,delta)));
        normal = normalize(normal + delta * (.62*bevel));
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(clearcoatNormal + delta * (.62*bevel));
        #endif`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= 1. - .88*recess;\n#include <opaque_fragment>');
    // Continuous dark canopy, feathered into the upper edge of the pillars.
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float canopy = smoothstep(1.315,1.333,vCar.y + .105 * smoothstep(.2,1.4,-vCar.z));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.012,.016,.023),canopy);`);
  }
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; varying vec3 vCar; uniform float uBrk, uNt, uRev, uHl; uniform vec2 uInd;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (inside ? 'totalEmissiveRadiance *= diffuseColor.rgb * (.1 + 1.25 * pow(vAo, .62)) * (1. - metalnessFactor * .75);\n' : '') + emi)
    .replace('#include <aomap_fragment>', `float ao1 = pow(vAo, ${inside ? '.75' : '1.25'}), nv1 = saturate(dot(geometryNormal, geometryViewDir)); reflectedLight.indirectDiffuse *= ao1; reflectedLight.indirectSpecular *= saturate(pow(nv1 + ao1, exp2(-16. * material.roughness - 1.)) - 1. + ao1);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= mix(1., ao1, .85);
#endif
${inside ? 'float sun1 = smoothstep(.05, .3, vAo); reflectedLight.directDiffuse *= sun1; reflectedLight.directSpecular *= sun1;' : ''}`).replace('#include <opaque_fragment>', more + '\n#include <opaque_fragment>'); sheen(s, key === 'paint'); }; q.customProgramCacheKey = () => 'grand' + (q.userData.fastback ? 'fast' : '') + key + (inside ? 'i' : ''); return q; };
const LIM = 'outgoingLight = min(outgoingLight, vec3(3.2));', RED = 'vec3(2.6, .035, .02) * (uNt * .5 + uBrk * 1.7)', TURN = 'vec3(3.8, 1.25, .05) * (vCar.x > 0. ? uInd.x : uInd.y)';
const GLASS = 'vec3 gs = totalSpecular; float gm = max(gs.r, max(gs.g, gs.b)); gs /= 1. + max(0., gm - 1.6) * .42; float gf = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.), ga = mix(diffuseColor.a, 1., gf * .8); gl_FragColor = vec4(totalDiffuse * ga + gs + totalEmissiveRadiance, ga);';
// The grand sedan shares one glass material. Mask in car metres so
// the windscreen stays clear. Auto.place sets opacity to .1 in cockpit.
const PRIVACY = `
  float rear = (1. - smoothstep(-1.04, -.94, vCar.z)) * smoothstep(.93, 1.01, vCar.y);
  float roof = smoothstep(1.355, 1.385, vCar.y) * (1. - smoothstep(.21, .27, vCar.z));
  // Tinted laminate, including the rear quarter windows. Keep the driver's
  // view and forward windscreen unfiltered. Specular light stays outside.
  float quarter = smoothstep(.54, .73, abs(vCar.x)) * (1. - smoothstep(-.22, -.1, vCar.z));
  float tint = smoothstep(.1, .3, opacity) * max(max(rear, roof), quarter);
  diffuseColor.a = mix(diffuseColor.a, .955, tint);
  totalDiffuse *= mix(vec3(1.), vec3(.28,.45,.56), tint);
  totalSpecular *= 1. + tint * .55;
`;
const pane = (c, o, key, r = .012) => { const q = new Ph({ color: c, metalness: 0, roughness: r, transparent: true, opacity: o, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', key === 'win' ? PRIVACY + GLASS : GLASS); }; return light(q, 'pane' + key, '', key === 'red' ? 'totalEmissiveRadiance += ' + RED + ' * .3;' : ''); };
export function cloth(A, m) {
  const n = m.name, T = o => ({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, ...o }), std = (o, key = 'std', emi) => light(new St(o), key, LIM, emi); let q;
  if (CABIN.test(n)) { q = new St(T({ color: {
    ...(A.id === 's90' ? {seatF:0xbb7547,seatR:0xa2603c,wheelhub:0x373a41,shell:0x807069} : {}),
    trim: 0x1b1c1f, trimS: 0x0b0c0e, trimW: 0xc9c5bd, clothW: 0xa9a7a1, clothG: 0x5f6165, roofc: 0xc4c1ba, belt: 0xffffff }[n] ?? 0xffffff, metalness: m.metalnessMap ? 1 : 0, roughness: m.roughnessMap ? 1 : { trimS: .22, trim: .8, wood: .55 }[n] ?? .9 })); if (n === 'buttons') { q.alphaTest = .5; q.polygonOffset = true; q.polygonOffsetFactor = q.polygonOffsetUnits = -2; } q.emissive = new THREE.Color(0, 0, 0); if (q.normalScale) q.normalScale.set(1, -1).multiplyScalar(.9); light(q, 'cab' + [m.map, m.normalMap, m.roughnessMap].map(v => v ? 1 : 0).join(''), LIM, '', true); (A.cabM ||= []).push(q); return q; }
  switch (n) {
    case 'body': q = A.paintM = light(new Ph({ color: 0xffffff, metalness: .5, roughness: .42, clearcoat: 1, clearcoatRoughness: .025 }), 'paint', LIM, ''); q.userData.fastback = A.id === 's90'; break;
    case 'gloss': q = light(new Ph({ color: 0x060607, roughness: .4, clearcoat: 1, clearcoatRoughness: .04 }), 'gloss', LIM); break;
    case 'plastic': q = std({ color: 0x101113, roughness: .74 }); break; case 'rubber': q = std({ color: 0x08080a, roughness: .82 }); break; case 'black': q = std({ color: 0x050506, roughness: .55 }); break; case 'pedal': q = std({ color: 0x24262a, roughness: .45, metalness: .3 }); break;
    case 'chrome': q = std({ color: 0xdfe2e4, metalness: 1, roughness: .07 }); break; case 'mir0': case 'mir1': case 'mir2': q = std({ color: 0xc9cfd3, metalness: 1, roughness: .02 }, 'mir'); break; case 'steel': q = std({ color: 0xa4a8ab, metalness: 1, roughness: .34 }); break; case 'caliper': q = std({ color: 0x3c3f44, metalness: .55, roughness: .42 }); break;
    case 'rims': q = std(T(A.id === 's90'
      ? { color: 0xf4f8ff, metalness: .78, roughness: .68, envMapIntensity: 1.35 }
      : { color: 0xffffff, metalness: 1, roughness: 1 })); break; case 'tires': q = std(T({ color: 0xd8d8d8, metalness: 0, roughness: 1 })); break; case 'disc': q = std({ map: m.map, color: 0xffffff, metalness: .85, roughness: .32 }); break;
    case 'glass': q = A.glassM = pane(0x07100e, .34, 'win'); break; case 'lampglass': q = pane(0x0a0c0d, .1, 'lamp'); break; case 'tailglass': q = pane(0x3a0302, .42, 'red', .03); break; case 'crystal': q = pane(0x8a8f92, .35, 'cry', .1); break;
    case 'tail': q = std(T({ color: 0xffffff, metalness: 1, roughness: 1 })); break;
    case 'tailglow': q = std({ color: 0x4a0604, metalness: .3, roughness: .25 }, 'red', 'totalEmissiveRadiance += ' + RED + ';'); break;
    case 'taildiff': q = std({ color: 0x7c0c08, roughness: .3 }, 'red', 'totalEmissiveRadiance += ' + RED + ';'); break;
    case 'turnR': case 'turnM': case 'turnF': q = std({ color: n === 'turnF' ? 0x8a4210 : 0x9c5a22, roughness: .28, normalMap: m.normalMap, metalness: .1 }, 'turn' + (m.normalMap ? 'n' : ''), 'totalEmissiveRadiance += ' + TURN + ';'); break;
    case 'head': q = std(T({ color: 0xffffff, metalness: 1, roughness: 1 }), 'head', 'totalEmissiveRadiance += vec3(1.6, 1.56, 1.46) * uHl * smoothstep(.35, .7, diffuseColor.b) * step(1.9, vCar.z);'); break;
    case 'drl': q = std({ color: 0xd9dde0, roughness: .35, normalMap: m.normalMap }, 'drl', 'totalEmissiveRadiance += vec3(1.75, 1.78, 1.8) * step(.1, uHl);'); break;
    case 'cluster': case 'screen': { const px = A.S.px, [W, H] = px ? px[n] : n === 'screen' ? [512, 604] : [1024, 372], c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (n !== 'screen' && !px) { t.repeat.set(1 / .937, 1 / .34); t.offset.set(-.04 / .937, -.284 / .34); } q = new THREE.MeshBasicMaterial({ map: t, color: 0xffffff }); const s = { c, g: c.getContext('2d'), t, W, H }; A[n === 'screen' ? 'scr' : 'dial'] = s; s.g.fillStyle = '#04070a'; s.g.fillRect(0, 0, W, H); A.free.push(t); break; }
    default: console.warn('car: no material for', n); q = std({ color: 0x777777, roughness: .6 });
  }
  return q;
}
// ——— the instruments: speed, power, gear, the next turn and what the car wants to say
const F = (w, s) => w + ' ' + s + 'px "DM Sans",Arial,sans-serif';
export function dial(A, o) {
  const s = A.dial, k = [o.kmh, o.gear, o.txt, o.on, o.warn, round((o.pw || 0) * 24), o.turn, o.dist].join(); if (!s || s.k === k) return; s.k = k; const { g, W, H } = s, my = H / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#020405'; g.fillRect(0, 0, W, H); if (!o.on) { s.t.needsUpdate = true; return; }
  let q = g.createRadialGradient(W / 2, my, 30, W / 2, my, W * .55); q.addColorStop(0, A.trimLights ? '#123d51' : '#0d2a22'); q.addColorStop(.6, '#07140f'); q.addColorStop(1, '#030706'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.lineCap = 'round';
  // left: the speed in a ring, right: the power of the engine
  const ring = (x, v, c, neg) => { g.lineWidth = 15; g.strokeStyle = '#17352a'; g.beginPath(); g.arc(x, my + 6, 138, PI * .75, PI * 2.25); g.stroke(); g.strokeStyle = c; g.beginPath(); if (neg !== undefined) { const z = PI * 1.05, a = z + (v > 0 ? v * PI * 1.2 : v * PI * .3); g.arc(x, my + 6, 138, min(z, a), max(z, a)); } else g.arc(x, my + 6, 138, PI * .75, PI * (.75 + 1.5 * max(.004, min(1, v)))); g.stroke(); for (let i = 0; i <= 12; i++) { const a = PI * (.75 + i * .125); g.strokeStyle = i % 2 ? '#3c5a4d' : '#8fa79a'; g.lineWidth = i % 2 ? 2 : 3; g.beginPath(); g.moveTo(x + cos(a) * 119, my + 6 + sin(a) * 119); g.lineTo(x + cos(a) * (i % 2 ? 112 : 106), my + 6 + sin(a) * (i % 2 ? 112 : 106)); g.stroke(); } };
  ring(196, o.kmh / 240, o.kmh > 60 ? '#e9c878' : A.trimLights ? '#74ebff' : '#8fe0b4'); g.textAlign = 'center'; g.fillStyle = '#f7f5ec'; g.font = F(600, A.trimLights ? 112 : 92); g.fillText(o.kmh, 196, my - 2); g.font = F(500, 23); g.fillStyle = '#9fb7aa'; g.fillText(o.unit || 'km/h', 196, my + 60);
  ring(W - 196, o.pw || 0, (o.pw || 0) < 0 ? '#62d8c4' : '#e9c878', 1); g.font = F(600, 60); g.fillStyle = '#f7f5ec'; g.fillText(o.gear, W - 196, my - 6); g.font = F(500, 22); g.fillStyle = '#9fb7aa'; g.fillText(['P', 'R', 'N', 'D'].join('  '), W - 196, my + 52);
  // the middle: the next turn, or the clock
  if (o.turn) { g.save(); g.translate(W / 2, my - 26); g.strokeStyle = '#8fe0b4'; g.fillStyle = '#8fe0b4'; g.lineWidth = 17; g.lineJoin = 'round'; const t = o.turn; g.scale(t === 'left' || t === 'back' ? -1 : 1, 1); g.beginPath(); if (t === 'on') { g.moveTo(0, 62); g.lineTo(0, -40); } else if (t === 'back') { g.moveTo(-32, 62); g.lineTo(-32, -14); g.arc(0, -14, 32, PI, 0); g.lineTo(32, 26); } else { g.moveTo(-26, 62); g.lineTo(-26, 4); g.quadraticCurveTo(-26, -26, 4, -26); g.lineTo(34, -26); } g.stroke(); g.beginPath(); if (t === 'on') { g.moveTo(-32, -34); g.lineTo(0, -78); g.lineTo(32, -34); } else if (t === 'back') { g.moveTo(6, 22); g.lineTo(32, 60); g.lineTo(58, 22); } else { g.moveTo(30, -58); g.lineTo(72, -26); g.lineTo(30, 6); } g.fill(); g.restore(); g.fillStyle = '#f7f5ec'; g.font = F(600, 40); g.fillText(o.dist || '', W / 2, my + 78); }
  else { g.fillStyle = '#f7f5ec'; g.font = F(500, 66); g.fillText(o.clock || '', W / 2, my - 14); g.fillStyle = '#9fb7aa'; g.font = F(500, 24); g.fillText(o.out || '', W / 2, my + 40); }
  if (o.warn) { g.fillStyle = '#ff7a5c'; g.font = F(700, 34); g.fillText(o.warn, W / 2, 46); } if (o.txt) { g.fillStyle = '#5fe08e'; g.font = F(700, 46); if (/◄/.test(o.txt)) g.fillText('◄', W / 2 - 120, 48); if (/►/.test(o.txt)) g.fillText('►', W / 2 + 120, 48); }
  // the way of the battery
  g.fillStyle = '#17352a'; g.beginPath(); g.roundRect(W / 2 - 80, H - 38, 160, 9, 5); g.fill(); g.fillStyle = '#8fe0b4'; g.beginPath(); g.roundRect(W / 2 - 80, H - 38, 160 * max(.06, min(1, o.fuel ?? .8)), 9, 5); g.fill(); s.t.needsUpdate = true;
}
