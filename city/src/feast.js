// Eating together: everybody at a table has a cup before the right hand; grown-ups and the hero really drink, the others nibble.
import * as THREE from 'three';
import { Kit } from './furniture.js';
import { TABLES, lay, vessel, saucerH } from './table.js';
import { Sipper, VESSELS } from './hands.js';
const { sin, cos, max, min, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// L: the places that are taken { x, z, a, name of the person or null for the hero }; top: height of the table
export async function feast(R, K, key, T, top, L, big) {
  const C = L.map(s => { const q = big ? .15 : .1, m = .092; return { x: max(T.x - T.w / 2 + m, min(T.x + T.w / 2 - m, s.x - cos(s.a) * q)), z: max(T.z - T.d / 2 + m, min(T.z + T.d / 2 - m, s.z + sin(s.a) * q)), a: s.a, who: s.name || null }; });
  for (let i = 0; i < 3; i++) for (const [k, a] of C.entries()) for (const b of C.slice(0, k)) { const d = hypot(a.x - b.x, a.z - b.z) || .01, u = (.17 - d) / 2; if (u > 0) { const e = (a.x - b.x) / d * u; a.x += e; b.x -= e; } }
  await lay(K, T, key, C.map(c => [c.x, c.z, c.a, 1]), top, big); R.feast = { key, top, C };
}
// the cups come into the hands; call it when the guests sit
export async function drink(R, guests) {
  const { key, top, C } = R.feast, t = TABLES[key], kit = new Kit(2); vessel(kit, t); const cup = async c => { const at = V(c.x, top + saucerH(t), c.z), g = await R.thing(kit, [c.x, top + .1, c.z], 1); g.position.copy(at); g.rotation.y = c.a; return [g, at]; };
  for (const [i, c] of C.entries()) { const [g, at] = await cup(c), b = c.who && guests.find(b => b.who === c.who); if (b?.hands) b.cupper = new Sipper(b, t.v, g, at, { wait: i * 3.1 - 1, slow: 1 + i * .3 }); if (!c.who) R.mine = { v: t.v, g, at }; }
  R.tick.push(() => { const me = R.me, m = R.mine; if (me?.hands && m && R.on?.ph === 'on' && !me.cupper && !me.job) me.cupper = new Sipper(me, m.v, m.g, m.at, { wait: -1.2 }); if (me?.cupper && me.cupper.cup === m?.g && R.on?.ph !== 'on') { me.cupper = null; m.g.position.copy(m.at); m.g.rotation.set(0, me.a, 0); me.lean = me.fwd = me.face = 0; me.eyes = null; } });
}
export { VESSELS };
