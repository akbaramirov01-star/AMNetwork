// Floor plans of the public rooms (mosque, clinic, market, gym, pool, school, places of work): pure numbers like plan.js, tested by tests/city-inside.test.cjs.
import { Floor } from './plan.js';
const { PI, min, floor } = Math, Q = PI / 2;
// ——— the mosque. The qibla wall is at -z. Rows of the carpet are 1.28 m apart, two people stand .62 m apart, shoulder to shoulder
export const ROWS2 = 1.28, NEXT = .62;
export const MOSQUE = id => /^(dushanbe|khujand|samarkand|tashkent|almaty)$/.test(id) ? 'tj' : /istanbul|sarajevo/.test(id) ? 'tr' : /cairo|dubai|doha|marrakesh/.test(id) ? 'ar' : id === 'lahore' ? 'pk' : /jakarta|kualalumpur/.test(id) ? 'se' : /xian|shanghai/.test(id) ? 'cn' : 'eu';
export function mosquePlan(look = 'dushanbe', sex = 'm') {
  const f = sex === 'f', kind = MOSQUE(look), W = f ? 10.75 : 15.05, D = f ? 12.9 : 17.2, X = W / 2, Z = D / 2, H = f ? 4.4 : 5.3, F = new Floor(-X, -Z, X, Z, .14), edge = Z - 2.15, first = -Z + (f ? 1.75 : 4.1), rows = [], n = f ? 11 : 13;
  for (let z = first; z < edge - .3; z += ROWS2) rows.push(Array.from({ length: n }, (_, j) => ({ x: (j - (n - 1) / 2) * NEXT, z, a: PI })));
  const cols = f ? [] : [[-4.3, -3.225], [4.3, -3.225], [-4.3, 3.225], [4.3, 3.225]]; for (const [x, z] of cols) F.round(x, z, .27, 9, 'column');
  const door = { x: X - 1.75, z: Z, w: 1.3, h: 2.35 }, shoes = { x: X - 4.35, z: Z - .2, w: 2.5, a: PI }, shelf = { x: -X + .2, z: f ? .9 : .02, w: 2.05, a: Q }, minbar = f ? null : { x: 2.85, z: -Z + 1.55, w: 1.02, d: 2.9 };
  F.solid(shoes.x, shoes.z, shoes.w, .4, 0, 1.1, 'shoes'); F.solid(shelf.x, shelf.z, .42, shelf.w, 0, 2.1, 'shelf'); if (minbar) F.solid(minbar.x, minbar.z, minbar.w, minbar.d, 0, 3, 'minbar'); F.solid(door.x - door.w / 2 - .62, Z - .1, .1, .1, 0, .1, 'post');
  // places to sit and read: by the shelf and along the wall; the first one is for the hero
  const seats = [[-X + 1.75, shelf.z + .05], [-X + 1.2, shelf.z + 2.1], [-X + 1.25, shelf.z - 2.2], [X - 1.3, -.7], [X - 1.35, 1.6]].map(([x, z]) => ({ x, z, a: PI, k: 'cross', y: .03, at: [x, z] }));
  return { kind: 'mosque', style: kind, sex, W, D, H, floor: F, edge, rows, cols, door, shoes, shelf, minbar, seats, me: 0, win: (f ? [-4.1, -.55, 4.05] : [-5.6, -2.05, 2.15, 5.55]).map(z => ({ z, w: 1.25, y0: 1.5, y1: f ? 3.5 : 4.15 })), imam: { x: 0, z: -Z + 1.55, a: PI }, start: { x: door.x, z: Z + 1, a: PI }, inn: { x: door.x, z: Z - 1.05 }, off: { x: shoes.x, z: Z - .98, a: 0 }, take: { x: -X + .98, z: shelf.z, a: -Q }, out: { x: door.x - .05, z: Z - 1.55 } };
}
// the rows that wait for the prayer: the first ones are full, the last one has a free place for the hero in the middle of its open side
export function congregation(P, count) { const L = [], full = P.rows[0].length, k = floor(count / full); for (let r = 0; r <= k && r < P.rows.length; r++) { const row = P.rows[r], left = min(full, count - r * full); if (r < k) { row.forEach(s => L.push({ ...s, row: r })); continue; } const mid = (full - 1) / 2, order = row.map((s, i) => i).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b).slice(0, left + 1), me = order[order.length - 1]; for (const i of order.slice(0, left)) L.push({ ...row[i], row: r }); return { L, me: { ...row[me], row: r } }; } return { L, me: null }; }
