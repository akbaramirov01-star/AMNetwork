// What a hero really does with his hands, instead of a button in a window: here stands which deed belongs to which place, how it begins and what it gives at its very end.
// Whoever leaves in the middle gets nothing. The films themselves: reading.js (a book at home), plant.js (a tree in the park).
import * as THREE from 'three';
import * as L from './life.js';
import { SITE } from './books.js';
import { shelf, reader } from './reader.js';
import { Reading } from './reading.js';
import { plantTree } from './plant.js';
const { PI, max, min, round } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const WHY = { act: 'act_none', money: 't_money', know: 'j_know' };
export const deedUI = {
  // may the hero do this now? If not, one line says why
  may(k) { const s = this.s, c = L.can(s, k); if (!c) return true; this.toast(this.t(WHY[c] || 'act_none', { n: L.ACT[k].know }), 'bad'); return false; },
  // the end of a deed: only here it counts. part: how much of it was done, 0 … 1
  did(k, part = 1) { const s = this.s; if (!(part > 0) || L.act(s, k, part)) return false; const x = L.ACT[k]; this.buzz([10, 30, 10]); this.toast('✓ ' + this.t('x_' + k), 'good'); if (x.h) this.spend(x.h, x.sport ? 'sport' : ''); this.watch(k === 'tree' ? { tree: 1 } : {}); this.save(); this.hud(); return true; },
  // deeds of the open air: opened from the card of a place on the street
  yard(k) { return k === 'tree' ? () => { if (this.may('tree')) plantTree(this); } : null; },
  // a page of the site in the phone of the hero
  site(u) { const p = this.phone; if (!p) return; p.open('am'); setTimeout(() => { if (p.on) p.x_page(u); }, 420); },
};
// ——— at home. Gives the buttons of this moment and the taps on things; v: the visit
export function homeDeeds(v) {
  const { life, s, ui, room: R, P } = v, t = (k, q) => v.t(k, q), known = k => !['age', 'old'].includes(L.can(s, k)), lib = R.lib, C = P.case, box = new THREE.Box3(V(C.x - .72, 0, C.z - .2), V(C.x + .72, 2.08, C.z + .2)), ray = new THREE.Raycaster();
  const read = () => { if (!lib || !life.may('read')) return; return v.act(() => readFilm(v)); };
  const D = { read }; life.deeds = known('read') ? { read } : {}; if (known('read')) ui.sign('book', 'book', t('x_read'), [C.x, 2.16, C.z - .12], read);
  R.touch = (x, y) => { if (!known('read')) return false; ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), R.cam); const p = ray.ray.intersectBox(box, V()); if (!p || R.floor.clear(R.cam.position.x, R.cam.position.z, p.x, p.z, 1.5) < .9) return false; read(); return true; };
  return { ...D, near: () => known('read') && !R.on && v.near(C.at, 1.35) ? [['book', t('x_read'), read]] : [], acts: () => known('read') && (R.on || !v.near(C.at, 1.35)) ? [['book', t('x_read'), read]] : [], end: () => { life.deeds = null; R.touch = null; } };
}
// the shelf on the screen, then the film: out of the bookcase, into the armchair, the book opens; its pages are read on the screen; the book goes back
async function readFilm(v) {
  const { life, s, ui, room: R } = v, lib = R.lib; ui.skip(false); ui.hide0 = true; const id = await shelf(v, lib); if (!id) return; if (SITE[id]) { life.site(SITE[id]); return; } if (R.on) { ui.skip(true); await v.stand(); } ui.skip(true); ui.title('book', '');
  const r = v.reading = new Reading(v, id); let share = 0; try {
    await r.take(); await r.sit(); await r.openUp(); r.eyes(); await v.wait(.7); await r.sheet(1); await v.wait(.9); ui.fast = false; ui.skip(false);
    share = await reader(v, r); ui.skip(true); await r.shut(); await r.back();
  } finally { v.reading = null; if (!ui.dead) r.drop(); } if (share > 0) { const m = s.books ||= {}; m[id] = max(m[id] || 0, round(share * r.S.length)); life.did('read', share); } ui.title('home', t0(v)); const T = v.P.table, x = v.P.case.at.x + .75, z = v.P.case.at.z - .85; v.shot(null); v.over(PI, undefined, 2.4); await v.walk({ x, z }); v.over(Math.atan2(T.x - x, T.z - z));
}
const t0 = v => v.t('H' + v.s.home);
export { min };
