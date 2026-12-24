// Rules of the city: plain data in, plain data out (tested by tests/city-sim.test.cjs).
import { N, inside, isWater, rng } from './land.js';
export const COST = { road: 10, home: 60, farm: 120, well: 150, solar: 180, market: 200, work: 260, school: 400, clinic: 450, mosque: 500, park: 80, waqf: 600, zakat: 250 };
export const JOBS = { farm: 8, market: 14, work: 24, school: 8, clinic: 10, mosque: 2, zakat: 4, waqf: 3 };
export const CAP = [0, 6, 18, 48];
const UPKEEP = { school: 30, clinic: 34, park: 3, well: 6, solar: 5, mosque: 6, zakat: 6 };
const TRUE = [['r1', 'poor'], ['r2', 'poor'], ['r3', 'debt'], ['r4', 'road'], ['r5', 'heart'], ['r6', 'poor'], ['r7', 'poor']], FALSE = ['f1', 'f2', 'f3', 'f4'];
export const key = (i, j) => i + '_' + j;
// the bigger the city, the dearer the land and the work
export const price = (s, t, water) => Math.round(COST[t] * (1 + Math.max(0, s.pop - 60) / 380) * (water ? 6 : 1) / 10) * 10;
export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const START = 2600;
export function create(seed = Date.now() % 1e9) { return { v: 1, seed, tiles: {}, money: START, fund: 0, trust: 60, pop: 0, needy: 0, month: 0, goal: 0, loan: 0, reqs: [], rid: 1, helped: 0, lvl: 1, rain: 0, tick: 0 }; }
export const count = s => { const c = {}; for (const k in s.tiles) { const t = s.tiles[k].t; c[t] = (c[t] || 0) + 1; } return c; };
export function can(s, t, i, j) {
  if (!inside(i, j)) return 'far';
  const at = s.tiles[key(i, j)];
  if (t === 'del') return at ? '' : 'busy';
  if (at) return 'busy';
  const w = isWater(i, j);
  if (w && t !== 'road') return 'water';
  if (t !== 'road' && facing(s, i, j) < 0) return 'road';
  return s.money < price(s, t, w) ? 'money' : '';
}
export function facing(s, i, j) { for (let d = 0; d < 4; d++) { const n = s.tiles[key(i + DIRS[d][0], j + DIRS[d][1])]; if (n && n.t === 'road') return d; } return -1; }
export function place(s, t, i, j) {
  const e = can(s, t, i, j); if (e) return e;
  s.money -= price(s, t, isWater(i, j));
  s.tiles[key(i, j)] = { t, r: Math.max(0, facing(s, i, j)), s: (s.seed + i * 7919 + j * 104729) % 9973, ...(t === 'home' ? { l: 1, p: 0, h: 0 } : {}) };
  if (t === 'zakat' && !s.zk) { s.zk = 1; s.fund += 220; }
  return '';
}
export function remove(s, i, j) { const k = key(i, j), t = s.tiles[k]; if (!t) return false; s.money += Math.round(COST[t.t] * (isWater(i, j) ? 6 : 1) / 2); s.pop -= t.p || 0; delete s.tiles[k]; return true; }
const near = (s, i, j, t, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const n = s.tiles[key(i + a, j + b)]; if (n && n.t === t) return true; } return false; };
const riverSide = (i, j) => DIRS.some(d => inside(i + d[0], j + d[1]) && isWater(i + d[0], j + d[1]));
export function stats(s) {
  const c = count(s); let food = 24, jobs = 6, cap = 0;
  for (const k in s.tiles) { const t = s.tiles[k], [i, j] = k.split('_').map(Number); if (t.t === 'farm') food += Math.round(60 * (riverSide(i, j) ? 1.5 : 1) * (1 + s.rain * .3)); if (t.t === 'home') cap += CAP[t.l]; jobs += JOBS[t.t] || 0; }
  const water = 24 + 120 * (c.well || 0), power = 30 + 150 * (c.solar || 0), pop = Math.round(s.pop), workers = Math.round(pop * .5), employed = Math.min(workers, jobs);
  let up = 0; for (const t in UPKEEP) up += UPKEEP[t] * (c[t] || 0);
  const waqf = Math.min((c.waqf || 0) * 70, 30 * (c.school || 0) + 34 * (c.clinic || 0));
  const income = Math.round(30 + employed * 2.3 + 26 * (c.market || 0) + 14 * (c.work || 0) - up - .6 * (c.road || 0) + waqf);
  return { c, food, water, power, jobs, cap, pop, workers, employed, income, waqf, families: Math.round(pop / 5), unemp: workers ? 1 - employed / workers : 0, okSchool: (c.school || 0) * 260 >= pop, okClinic: (c.clinic || 0) * 300 >= pop };
}
// one short sentence for the player: what the city needs most
export function advice(s, q = stats(s)) {
  if (s.reqs.length && s.zk) return 'req';
  if (!q.c.home) return 'home';
  const p = Math.max(q.pop, 1);
  if (q.water < p * 1.08) return 'water'; if (q.food < p * 1.08) return 'food'; if (q.power < p * 1.05) return 'power';
  if (q.unemp > .12 && q.pop > 10) return 'jobs';
  if (q.pop > 80 && !q.okSchool) return 'school'; if (q.pop > 80 && !q.okClinic) return 'clinic';
  if (q.pop > q.cap * .9) return 'home';
  return 'good';
}
const GOALS = [
  (s, q) => (q.c.road || 0) > 0 && (q.c.home || 0) >= 3, (s, q) => (q.c.well || 0) > 0 && (q.c.farm || 0) > 0, (s, q) => (q.c.market || 0) + (q.c.work || 0) > 0,
  (s, q) => (q.c.zakat || 0) > 0, s => s.helped > 0, (s, q) => (q.c.school || 0) > 0 && (q.c.clinic || 0) > 0, (s, q) => (q.c.waqf || 0) > 0, (s, q) => q.pop >= 300 && s.needy === 0,
];
const PRIZE = [200, 250, 300, 200, 300, 500, 400, 1000];
export const GOAL_N = GOALS.length;
export function goals(s) { if (s.goal >= GOALS.length || !GOALS[s.goal](s, stats(s))) return 0; const p = PRIZE[s.goal++]; s.money += p; return p; }
// one lunar month. Returns events for the screen: ['year', n], ['dry'], ['rain'], ['ramadan'], ['eid'], ['left'], ['lvl', n], ['up', key, level]
export function tick(s) {
  const R = rng(s.seed + s.tick * 7877 + 13); s.tick++; const ev = [], q = stats(s), P = Math.max(1, q.pop);
  // people
  const supply = Math.min(1, q.water / P, q.food / P), work = q.workers < 4 ? 1 : Math.min(1, .4 + .6 * q.jobs / (q.workers * 1.02)), mood = .8 + .2 * Math.min(1, s.trust / 70), light = Math.min(1, .7 + .3 * q.power / P);
  const live = supply < 1 ? supply * .96 : Math.min(1, work * mood * light);
  let pop = 0;
  for (const k in s.tiles) {
    const t = s.tiles[k]; if (t.t !== 'home') continue;
    const [i, j] = k.split('_').map(Number), want = CAP[t.l] * live; t.p += (want - t.p) * (want > t.p ? .4 : .22); if (Math.abs(want - t.p) < .4) t.p = want;
    pop += t.p;
    const nice = (near(s, i, j, 'park', 2) ? 1 : 0) + (near(s, i, j, 'mosque', 5) ? 1 : 0) + (near(s, i, j, 'school', 6) ? 1 : 0) + (near(s, i, j, 'clinic', 6) ? 1 : 0) + (near(s, i, j, 'market', 4) ? 1 : 0) - (near(s, i, j, 'work', 1) ? 1 : 0);
    const next = t.l + 1, fit = t.l < 3 && t.p > CAP[t.l] * .8 && nice >= (t.l === 1 ? 1 : 3) && (t.l === 1 ? q.pop >= 24 : q.pop >= 120) && q.water > P * 1.1 && q.food > P * 1.1;
    t.h = fit ? t.h + 1 : 0; if (t.h >= 3 && R() < .55) { t.l = next; t.h = 0; ev.push(['up', k, next]); }
  }
  s.pop = pop;
  // money
  s.money += q.income; if (s.loan > 0) { const b = Math.min(s.loan, 40, Math.max(0, s.money)); s.loan -= b; s.money -= b; }
  // need: born from joblessness and illness, eased by school and clinic
  const fam = pop / 5, rate = fam * .007 * (1 + 2.5 * q.unemp) * (q.okSchool ? .75 : 1.15) * (q.okClinic ? .75 : 1.25) * (supply < 1 ? 2 : 1);
  s.acc = (s.acc || 0) + rate; while (s.acc >= 1) { s.acc--; if (s.needy < Math.max(1, fam * .4)) s.needy++; }
  // when there is work, some families get back on their feet by themselves
  s.heal = (s.heal || 0) + s.needy * .035 * Math.max(0, 1 - 4 * q.unemp); while (s.heal >= 1) { s.heal--; if (s.needy > s.reqs.filter(r => r.ok).length) s.needy--; }
  if (s.zk && q.c.zakat && fam >= 3 && s.reqs.length < 5) {
    const open = s.reqs.filter(r => r.ok).length;
    const many = s.needy > 12 ? 2 : 1;
    for (let k = 0; k < many; k++) if (s.needy > open + k && s.reqs.length < 5 && R() < .8) { const a = TRUE[Math.floor(R() * TRUE.length)]; s.reqs.push({ id: s.rid++, k: a[0], c: a[1], ok: 1, n: 40 + Math.round(R() * 6) * 10, age: 0 }); }
    else if (s.helped > 0 && R() < .07) s.reqs.push({ id: s.rid++, k: FALSE[Math.floor(R() * FALSE.length)], ok: 0, n: 90 + Math.round(R() * 8) * 10, age: 0 });
  }
  // the first request always comes soon after the Zakat house opens
  if (s.zk && q.c.zakat && fam >= 3 && !s.helped && !s.reqs.length) { s.needy = Math.max(1, s.needy); s.reqs.push({ id: s.rid++, k: 'r1', c: 'poor', ok: 1, n: 60, age: 0 }); }
  for (const r of s.reqs) r.age++;
  const late = s.reqs.filter(r => r.age > 9); if (late.length) { s.reqs = s.reqs.filter(r => r.age <= 9); if (late.some(r => r.ok)) { s.trust -= 2; ev.push(['left']); } }
  // trust drifts to what the city deserves
  const aim = Math.min(96, 52 + Math.min(24, (q.c.mosque || 0) * 12) + Math.min(9, (q.c.park || 0) * 3) + (s.needy === 0 ? 10 : -Math.min(20, s.needy * 1.5))); s.trust += (aim - s.trust) * .05;
  // calendar
  s.month++; const m = s.month % 12; s.rain = 0;
  if (m === 8) { s.trust += 3; ev.push(['ramadan']); } else if (m === 9) { s.trust += 2; ev.push(['eid']); }
  else if (s.month > 5 && R() < .09) { s.rain = R() < .5 ? -1 : 1; ev.push([s.rain < 0 ? 'dry' : 'rain']); }
  if (m === 0) { let z = 0; if (s.zk && q.c.zakat) { z = Math.round(fam * (.3 + (q.okSchool ? .25 : 0)) * (1 - q.unemp) * 11 * (.55 + .65 * s.trust / 100)); s.fund += z; } ev.push(['year', s.month / 12, z, s.zk && q.c.zakat ? 1 : 0]); }
  s.trust = Math.max(5, Math.min(100, s.trust));
  const lv = pop >= 600 ? 4 : pop >= 240 ? 3 : pop >= 70 ? 2 : 1; if (lv > s.lvl) { s.lvl = lv; ev.push(['lvl', lv]); }
  return ev;
}
export function answer(s, id, help) {
  const r = s.reqs.find(x => x.id === id); if (!r) return '';
  if (help && s.fund < r.n) return 'empty';
  s.reqs = s.reqs.filter(x => x !== r);
  if (help) { s.fund -= r.n; if (r.ok) { s.needy = Math.max(0, s.needy - 1 - Math.floor(s.needy / 10)); s.helped++; s.trust = Math.min(100, s.trust + 3); return 'ok'; } s.trust = Math.max(5, s.trust - 7); return 'bad'; }
  if (r.ok) { s.trust = Math.max(5, s.trust - 6); return 'wrong'; } s.trust = Math.min(100, s.trust + 1); return 'right';
}
export const LOAN = 600;
export function borrow(s) { if (s.loan > 0) return false; s.loan = LOAN; s.money += LOAN; return true; }
export function load(txt) { try { const s = JSON.parse(txt); if (!s || s.v !== 1 || typeof s.tiles !== 'object' || !isFinite(s.money) || !isFinite(s.pop)) return null; for (const k in s.tiles) { const [i, j] = k.split('_').map(Number); if (!inside(i, j) || !(s.tiles[k].t in COST)) delete s.tiles[k]; } return s; } catch (e) { return null; } }
