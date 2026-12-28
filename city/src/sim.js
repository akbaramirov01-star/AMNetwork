// Rules of the game: plain data in, plain data out (tested by tests/city-sim.test.cjs).
// Six eras: settlement, village, town, city (elections), country (regions), world (diplomacy).
import { N, inside as central, isWater, rng } from './land.js';
export const COST = { road: 10, home: 70, farm: 130, well: 160, solar: 210, market: 220, work: 260, school: 480, clinic: 520, mosque: 520, park: 90, waqf: 750, zakat: 260, wind: 460, factory: 640, uni: 1100, hall: 900, station: 420, port: 820, embassy: 1500 };
export const MATS = { home: 4, farm: 3, well: 8, solar: 10, market: 8, work: 5, school: 16, clinic: 18, mosque: 18, park: 2, waqf: 24, zakat: 10, wind: 16, factory: 22, uni: 36, hall: 32, station: 14, port: 28, embassy: 40 };
export const JOBS = { farm: 8, market: 14, work: 24, school: 8, clinic: 10, mosque: 2, zakat: 4, waqf: 3, wind: 2, factory: 40, uni: 20, hall: 12, station: 10, port: 26, embassy: 10 };
export const OPEN = { road: 1, home: 1, well: 1, farm: 1, work: 1, market: 2, solar: 2, mosque: 2, zakat: 2, park: 2, school: 3, clinic: 3, station: 3, waqf: 4, wind: 4, factory: 4, hall: 4, uni: 4, port: 5, embassy: 6 };
export const ONE = ['hall', 'embassy', 'uni'];
export const CAP = [0, 6, 18, 48];
const UPKEEP = { school: 32, clinic: 36, park: 3, well: 7, solar: 6, mosque: 6, zakat: 6, wind: 9, factory: 30, uni: 60, hall: 24, station: 20, port: 26, embassy: 40, market: 4, work: 5 };
const USE = { factory: 90, uni: 30, hall: 12, station: 10, port: 20, embassy: 15, school: 10, clinic: 14 };
export const TRUE = [['r1', 'poor'], ['r2', 'poor'], ['r3', 'debt'], ['r4', 'road'], ['r5', 'heart'], ['r6', 'poor'], ['r7', 'poor']]; export const FALSE = ['f1', 'f2', 'f3', 'f4'];
export const REG = [{ id: 1, pop: 38, need: 42, gives: 'mats' }, { id: 2, pop: 54, need: 36, gives: 'food' }, { id: 3, pop: 71, need: 30, gives: 'power' }, { id: 4, pop: 45, need: 34, gives: 'goods' }, { id: 5, pop: 29, need: 46, gives: 'money' }];
export const PROJ = { road: [560, 20], water: [420, 8], school: [520, 14], clinic: [560, 14], jobs: [480, 10] };
export const NAT = [{ id: 1, rel: 48, want: 'food' }, { id: 2, rel: 55, want: 'goods' }, { id: 3, rel: 40, want: 'power' }, { id: 4, rel: 52, want: 'mats' }, { id: 5, rel: 36, want: 'goods' }, { id: 6, rel: 44, want: 'food' }];
export const AID = 520, TALK = 110, FUND = 12000, SHARE = 1500, LOAN = 600, STOCK = 400;
const { min, max, round, floor, abs } = Math, cl = (x, a, b) => min(b, max(a, x));
// Global tile IDs belong to the 64×64 map. Terrain, picking and construction
// use the original local origin at 16 m per tile, including negative indices.
export const GRID = 64, OFFSET = (GRID - N) / 2;
export const key = (i, j) => (i + OFFSET) + '_' + (j + OFFSET);
export const coords = k => k.split('_').map(n => Number(n) - OFFSET);
// Row-major, north at the top. Existing saves acquire access from their
// current milestone. No second set of unlock flags can drift out of sync.
const edges = [-OFFSET, 0, N, GRID - OFFSET];
export const districts = [11, 5, 14, 3, 1, 7, 17, 9, 20].map((level, id) => {
  const x = id % 3, z = floor(id / 3);
  return { id, level, x: edges[x], z: edges[z], endX: edges[x + 1], endZ: edges[z + 1] };
});
const band = n => n < 0 ? 0 : n < N ? 1 : 2;
const inGrid = n => Number.isInteger(n) && n >= -OFFSET && n < GRID - OFFSET;
export const district = (i, j) => inGrid(i) && inGrid(j) ? districts[band(i) + 3 * band(j)] : null;
export const unlocked = (s, i, j) => district(i, j)?.level <= s.level;
export const zones = ['home', 'market', 'work'];
export const zoneLimit = 16;
export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const START = 2600, PER_ERA = 5, LEVELS = 6 * PER_ERA;
export const firstLevel = era => 1 + (era - 1) * PER_ERA;
const eraDefaults = () => ({ lvl: 1, mats: 60, goods: 0, food: 60, fee: 1, prog: { edu: 0, health: 0, roads: 0 }, hist: [], vote: null, won: 0, locked: 0, reg: null, nat: null, fundw: 0, ev: null, lastEv: 0, late: 0, done: 0, dirty: 0 });
export function create(seed = Date.now() % 1e9) { return { v: 3, grid: GRID, level: 1, seed, tiles: {}, money: START, fund: 0, trust: 60, pop: 0, needy: 0, month: 0, loan: 0, reqs: [], rid: 1, helped: 0, rain: 0, tick: 0, ...eraDefaults() }; }
export const count = s => { const c = {}; for (const k in s.tiles) { const t = s.tiles[k].t; c[t] = (c[t] || 0) + 1; } return c; };
// the bigger the city, the dearer the land and the work
export const price = (s, t, water) => round(COST[t] * (1 + max(0, s.pop - 60) / 420) * (water ? 6 : 1) / 10) * 10;
export const riverSide = (i, j) => DIRS.some(d => district(i + d[0], j + d[1]) && isWater(i + d[0], j + d[1]));
export function can(s, t, i, j) {
  const area = district(i, j);
  if (!area) return 'far';
  if (s.level < area.level) return 'district';
  const id = key(i, j), at = s.tiles[id] || s.zones?.[id];
  if (t === 'del') return at ? '' : 'busy';
  if (!own(OPEN, t) || OPEN[t] > s.lvl) return 'lock';
  if (at) return 'busy';
  const w = isWater(i, j);
  if (w && t !== 'road') return 'water';
  if (t !== 'road' && facing(s, i, j) < 0) return 'road';
  if (t === 'port' && !riverSide(i, j)) return 'river';
  if (ONE.includes(t) && Object.values(s.tiles).some(x => x.t === t)) return 'one';
  if (s.money < price(s, t, w)) return 'money';
  return (MATS[t] || 0) > s.mats ? 'mats' : '';
}
export function facing(s, i, j) { for (let d = 0; d < 4; d++) { const n = s.tiles[key(i + DIRS[d][0], j + DIRS[d][1])]; if (n && n.t === 'road') return d; } return -1; }
export function place(s, t, i, j) {
  const e = can(s, t, i, j); if (e) return e;
  s.money -= price(s, t, isWater(i, j)); s.mats -= MATS[t] || 0;
  construct(s, t, i, j);
  if (t === 'zakat' && !s.zk) { s.zk = 1; s.fund += 220; }
  if (t === 'hall' && !s.vote) s.vote = { at: s.month + 6, prom: [], base: 0, nat: 0 };
  return '';
}
function construct(s, t, i, j) {
  s.tiles[key(i, j)] = { t, r: max(0, facing(s, i, j)), s: ((s.seed + i * 7919 + j * 104729) % 9973 + 9973) % 9973, ...(t === 'home' ? { l: 1, p: 0, h: 0 } : {}) };
}

// Reserve a rectangle atomically. Nothing occupied, wet or locked is
// overwritten. Charge once, before building, so a plan cannot cause debt.
export function quoteZone(s, t, a, b) {
  if (!zones.includes(t) || OPEN[t] > s.lvl) return { error: 'lock' };
  if (!district(...a) || !district(...b)) return { error: 'far' };
  const w = abs(a[0] - b[0]) + 1, h = abs(a[1] - b[1]) + 1;
  if (w * h > zoneLimit) return { error: 'limit' };
  const plots = [];
  let ready = 0;
  for (let j = min(a[1], b[1]); j <= max(a[1], b[1]); j++) {
    for (let i = min(a[0], b[0]); i <= max(a[0], b[0]); i++) {
      const id = key(i, j);
      if (!unlocked(s, i, j)) return { error: 'district', level: district(i, j).level };
      if (s.tiles[id] || s.zones?.[id]) return { error: 'busy' };
      if (isWater(i, j)) return { error: 'water' };
      if (facing(s, i, j) >= 0) ready++;
      plots.push([i, j]);
    }
  }
  const unit = price(s, t), money = unit * plots.length, mats = MATS[t] * plots.length;
  const error = money > s.money ? 'money' : mats > s.mats ? 'mats' : '';
  return { error, plots, ready, unit, money, mats };
}
export function zone(s, t, a, b) {
  const q = quoteZone(s, t, a, b);
  if (q.error) return q.error;
  s.money -= q.money; s.mats -= q.mats;
  s.zones ||= {};
  for (const [i, j] of q.plots) s.zones[key(i, j)] = { t, cost: q.unit };
  return '';
}
function develop(s, ev) {
  if (!s.zones) return;
  for (const id in s.zones) {
    const [i, j] = coords(id);
    if (facing(s, i, j) < 0) continue;
    construct(s, s.zones[id].t, i, j);
    s.tiles[id].zone = true;
    delete s.zones[id];
    ev.push(['built', id]);
  }
  if (!Object.keys(s.zones).length) delete s.zones;
}
export function remove(s, i, j) {
  const k = key(i, j), pending = s.zones?.[k];
  if (pending) {
    s.money += pending.cost; s.mats = min(STOCK, s.mats + MATS[pending.t]);
    delete s.zones[k];
    if (!Object.keys(s.zones).length) delete s.zones;
    return true;
  }
  const t = s.tiles[k]; if (!t) return false; s.money += round(COST[t.t] * (isWater(i, j) ? 6 : 1) / 2); s.mats = min(STOCK, s.mats + floor((MATS[t.t] || 0) / 2)); s.pop -= t.p || 0; delete s.tiles[k]; return true; }
const near = (s, i, j, t, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const n = s.tiles[key(i + a, j + b)]; if (n && n.t === t) return true; } return false; };
export const winter = s => { const m = s.month % 12; return m >= 4 && m <= 6; };
// Existing schools and clinics keep serving residents while a wing is built.
// Stages live on the original lot. Removing the building removes the upgrade.
export const wings = {
  school: { capacity: 260, costs: [[140, 6], [260, 12], [180, 4]] },
  clinic: { capacity: 300, costs: [[200, 8], [420, 16], [280, 6]] }
};
export function districtServices(s) {
  const areas = districts.map(() => ({ residents: 0, school: 0, clinic: 0 }));
  for (const [id, b] of Object.entries(s.tiles)) {
    if (b.t !== 'home' && !own(wings, b.t)) continue;
    const area = areas[district(...coords(id)).id];
    if (b.t === 'home') area.residents += b.p;
    else area[b.t] += wings[b.t].capacity * (b.wing === 3 ? 2 : 1);
  }
  for (const area of areas) area.residents = round(area.residents);
  return areas;
}
// Planning snapshot only. Count the starting infrastructure once in the
// centre. Regional imports and city programmes do not create local buildings.
export function districtNeeds(s) {
  const areas = districtServices(s), cold = winter(s);
  const net = districts.map(d => d.id === 4 ? { water: 24, power: 110, jobs: 6 } : { water: 0, power: 0, jobs: 0 });
  const solar = cold ? 105 : 150;
  for (const id in s.tiles) {
    const k = s.tiles[id].t, p = net[district(...coords(id)).id];
    if (k === 'well') p.water += 130;
    if (k === 'solar') p.power += solar;
    if (k === 'wind') p.power += 320;
    p.power -= USE[k] || 0;
    p.jobs += JOBS[k] || 0;
  }
  return areas.map(({ residents, school, clinic }, id) => {
    if (districts[id].level > s.level) return [];
    const p = net[id], gaps = [];
    const add = (kind, missing, tool, supply) => {
      if (missing > 0) gaps.push({ kind, missing, tool, units: Math.ceil(missing / supply) });
    };
    add('water', residents - p.water, 'well', 130);
    add('power', round(residents * (cold ? 1.25 : 1)) - p.power, 'solar', solar);
    add('school', residents - school, 'school', wings.school.capacity);
    add('clinic', residents - clinic, 'clinic', wings.clinic.capacity);
    add('jobs', round(residents * .5) - p.jobs, 'work', JOBS.work);
    return gaps;
  });
}
export function wingPlan(s, id) {
  const b = s.tiles[id];
  if (!b || !own(wings, b.t) || !unlocked(s, ...coords(id))) return null;
  const spec = wings[b.t], stage = b.wing || 0;
  const [money, mats] = spec.costs[stage] || [0, 0];
  const area = district(...coords(id)).id, local = {};
  let university = false;
  for (const [k, tile] of Object.entries(s.tiles)) {
    if (tile.t === 'uni') university = true;
    if (district(...coords(k)).id === area) local[tile.t] = true;
  }
  const needs = [];
  if (stage < 3) {
    if (facing(s, ...coords(id)) < 0) needs.push('road');
    if (!local.home) needs.push('home');
    if (stage >= 1 && !local.well) needs.push('well');
    if (stage >= 1 && !(local.solar || local.wind)) needs.push('power');
    if (stage === 2 && b.t === 'school' && !local.park) needs.push('park');
    if (stage === 2 && b.t === 'clinic' && !university) needs.push('uni');
  }
  return { area, stage, money, mats, needs, capacity: spec.capacity,
    payable: stage < 3 && !needs.length && s.money >= money && s.mats >= mats };
}
export function advanceWing(s, id, expected) {
  const q = wingPlan(s, id);
  if (!q?.payable || q.stage !== expected) return false;
  s.money -= q.money;
  s.mats -= q.mats;
  s.tiles[id].wing = q.stage + 1;
  return true;
}
export function stats(s) {
  const c = count(s); let extraSchool = 0, extraClinic = 0, farm = 0, jobs = 6, cap = 0, use = 0, up = 0;
  for (const k in s.tiles) { const t = s.tiles[k], [i, j] = coords(k);
    if (t.wing === 3) {
      if (t.t === 'school') extraSchool += wings.school.capacity;
      if (t.t === 'clinic') extraClinic += wings.clinic.capacity;
    }
    if (t.t === 'farm') farm += round(60 * (riverSide(i, j) ? 1.5 : 1) * (1 + s.rain * .35) * (winter(s) ? .75 : 1)); if (t.t === 'home') cap += CAP[t.l]; jobs += JOBS[t.t] || 0; use += USE[t.t] || 0; up += UPKEEP[t.t] || 0; }
  const G = s.reg ? s.reg.reduce((o, r) => { if (r.p.road) { const n = Object.keys(r.p).length; o[REG[r.id - 1].gives] = (o[REG[r.id - 1].gives] || 0) + n; o.n += n; } return o; }, { n: 0 }) : { n: 0 };
  const food = 24 + farm + (G.food || 0) * 30, water = 24 + 130 * (c.well || 0), supply = 110 + 150 * (c.solar || 0) * (winter(s) ? .7 : 1) + 320 * (c.wind || 0) + (G.power || 0) * 60, pop = round(s.pop);
  const need = round(pop * (winter(s) ? 1.25 : 1) + use), workers = round(pop * .5), employed = min(workers, jobs), staff = workers ? min(1, workers / jobs) : 0, on = min(1, supply / max(1, need));
  const mats = round((1 + 5 * (c.work || 0) * staff + (G.mats || 0) * 3) * 10) / 10, made = (c.factory || 0) * 10 * staff * on + (G.goods || 0) * 3, want = pop / 24, sold = min(s.goods + made, want);
  const P = s.prog, feeR = [1.5, 2.3, 3.1][s.fee], prog = round((P.edu + P.health + P.roads) * max(12, pop * .11));
  const waqf = min((c.waqf || 0) * 80, 32 * (c.school || 0) + 36 * (c.clinic || 0) + 60 * (c.uni || 0));
  const jam = max(0, pop / 34 - (c.road || 0) * .55 - (c.station || 0) * 12 - P.roads * 4), skill = 1 + (c.uni ? .16 : 0) + P.edu * .05;
  const line = { rent: round(24 + 26 * (c.market || 0) + 30 * (c.port || 0) + 12 * (c.work || 0)), fee: round(employed * feeR * skill), goods: round(sold * 7), reg: round(G.n * 11 + (G.money || 0) * 20), trade: s.nat ? s.nat.reduce((o, n) => o + (n.deal && !n.low ? 85 : 0), 0) : 0, waqf, up: -round(up + .7 * (c.road || 0)), prog: -prog };
  let income = 0; for (const k in line) income += line[k]; if (s.locked) income -= round(abs(income) * .3);
  const seat = (c.school || 0) * wings.school.capacity + extraSchool + P.edu * 60, bed = (c.clinic || 0) * wings.clinic.capacity + extraClinic + P.health * 60;
  return { c, seat, bed, food, water, power: round(supply), use: need, spare: round(supply - need), jobs, cap, pop, workers, employed, income: round(income), line, waqf, mats, made, want, sold, jam, families: round(pop / 5), unemp: workers ? 1 - employed / workers : 0, okSchool: seat >= pop, okClinic: bed >= pop, okGoods: s.lvl < 4 || sold >= want * .8, on, need: s.reg ? round(s.reg.reduce((o, r) => o + r.need * REG[r.id - 1].pop, 0) / REG.reduce((o, r) => o + r.pop, 0)) : 0, proj: G.n, roads: s.reg ? s.reg.filter(r => r.p.road).length : 0 };
}
// one short sentence for the player: what is needed most
export function advice(s, q = stats(s)) {
  const o = k => OPEN[k] <= s.lvl;
  if (s.vote && !s.vote.prom.length || s.vote && s.vote.at - s.month <= 1) return 'vote';
  if (s.reqs.some(r => s.fund >= r.n) && s.zk && q.c.zakat) return 'req';
  if (!q.c.home) return 'home';
  const p = max(q.pop, 1);
  if (q.water < p * 1.08) return 'water'; if (q.food < p * 1.08) return 'food'; if (o('solar') && q.power < q.use * 1.04) return 'power';
  if (q.unemp > .12 && q.pop > 10) return 'jobs';
  if (s.mats < 12 && !q.c.work) return 'mats';
  if (q.income < 0 && s.money < 900) return 'money';
  if (o('school') && q.pop > 70 && !q.okSchool) return 'school'; if (o('clinic') && q.pop > 70 && !q.okClinic) return 'clinic';
  if (o('factory') && !q.okGoods) return 'goods';
  if (s.lvl === 5 && s.reg && s.reg.some(r => r.need > 15) && s.money > 900) return 'region';
  if (s.lvl === 6 && q.c.embassy && s.nat.some(n => !n.treaty) && s.money > 700) return 'world';
  if (q.pop > q.cap * .9) return 'home';
  return 'good';
}
// Five milestones per era. Reuse the translated building names and quest
// templates. Each goal reads the city as it stands, with no elapsed-time gate.
const building = k => ['b_' + k, 0, (s, q) => q.c[k]];
const pop = n => ['pop', n, (s, q) => q.pop], homes = n => ['homes', n, (s, q) => q.c.home || 0];
const income = n => ['inc', n, (s, q) => q.income], helped = n => ['help', n, s => s.helped];
const projects = n => ['proj', n, (s, q) => q.proj], deals = n => ['deal', n, s => s.nat?.filter(c => c.deal).length || 0];
const waterFood = ['wf', 0, (s, q) => q.c.well && q.c.farm], work = ['work', 0, (s, q) => q.c.market && q.c.work];
const services = ['sc', 0, (s, q) => q.c.school && q.c.clinic], jobs = ['jobs', 0, (s, q) => q.pop > 60 && q.unemp < .1];
const roads = ['roads', 0, (s, q) => q.roads === REG.length], electionWon = ['elect', 0, s => s.won >= (s.lvl >= 5 ? 2 : 1)];
const embassy = ['emb', 0, (s, q) => q.c.embassy], friends = ['friend', 0, s => s.nat?.every(n => n.treaty)];
const TASK = [null,
  [building('road'), homes(1), pop(2)],
  [building('well'), homes(2), pop(5)],
  [waterFood, homes(3), pop(10)],
  [building('work'), homes(4), pop(16)],
  [homes(4), waterFood, pop(22)],

  [work, building('solar'), pop(22)],
  [building('park'), homes(5), pop(36)],
  [building('zakat'), helped(1), pop(50)],
  [building('mosque'), income(85), pop(70)],
  [work, building('mosque'), helped(2), pop(90)],

  [building('school'), homes(6), pop(100)],
  [services, jobs, pop(120)],
  [building('station'), helped(3), pop(145)],
  [jobs, income(160), helped(4), pop(180)],
  [services, jobs, helped(6), income(200), pop(220)],

  [building('wind'), building('factory'), pop(240)],
  [building('hall'), building('waqf'), pop(280)],
  [electionWon, helped(8), pop(320)],
  [building('uni'), income(300), pop(400)],
  [electionWon, building('uni'), building('waqf'), pop(480)],

  [building('port'), projects(2), income(350)],
  [roads, projects(6), helped(10)],
  [roads, projects(10), income(450)],
  [projects(15), electionWon, helped(12)],
  [roads, projects(20), ['rneed', 0, (s, q) => s.reg && q.need < 10], electionWon],

  [embassy, deals(1), income(500)],
  [embassy, deals(2), projects(21)],
  [deals(3), projects(22), helped(15)],
  [deals(4), friends, income(600)],
  [embassy, deals(4), friends, ['fund', 0, s => s.fundw >= FUND]]
];
const PRIZE = [0, 500, 700, 1000, 1800, 3000, 5000];
export const tasks = (s, q = stats(s)) => TASK[s.level].map(([k, n, read]) => {
  const value = read(s, q);
  return { k, n, v: n ? cl(floor(value), 0, n) : 0, ok: !!s.done || (n ? value >= n : !!value) };
});
// Advance one milestone per action. Only an era change triggers the map,
// ceremony and budget grant. Return 7 on completion as in v2.
export function levelUp(s) {
  if (s.done || !tasks(s).every(t => t.ok)) return 0;
  if (s.level % PER_ERA) { s.level++; return 0; }
  s.money += PRIZE[s.lvl]; s.mats = min(STOCK, s.mats + 40);
  if (s.lvl === 6) { s.level = LEVELS; s.done = 1; return 7; }
  s.lvl++; s.level = firstLevel(s.lvl); if (s.lvl === 5 && !s.reg) s.reg = REG.map(r => ({ id: r.id, need: r.need, p: {} })); if (s.lvl === 6 && !s.nat) s.nat = NAT.map(n => ({ id: n.id, rel: n.rel, talk: 0 }));
  if (s.lvl === 5 && s.vote) { s.vote = { at: s.month + 24, prom: [], base: 0, nat: 1 }; }
  return s.lvl;
}
export const prize = l => PRIZE[l];
// ——— elections: a promise is worth something only when it is kept
export const PROM = ['wait', 'work', 'school', 'power', 'fee', 'grow'];
export function promise(s, list) { if (!s.vote || list.length !== 2) return false; s.vote.prom = list; s.vote.base = round(s.pop); s.vote.high = 0; s.late = 0; return true; }
export function kept(s, p, q = stats(s)) { return p === 'wait' ? s.late === 0 : p === 'work' ? q.unemp < .08 : p === 'school' ? q.okSchool : p === 'power' ? q.power >= q.use : p === 'fee' ? s.fee < 2 && !s.vote.high : q.pop >= s.vote.base + 100; }
export function election(s, R = rng(s.seed + s.tick * 31 + 7)) {
  const q = stats(s), v = s.vote, res = v.prom.map(p => [p, kept(s, p, q)]); let you = 22 + s.trust * .42 + res.reduce((a, x) => a + (x[1] ? 9 : -9), 0) - min(14, s.needy * .6) + (R() - .5) * 6; if (!v.prom.length) you -= 8;
  const by = v.nat && s.reg ? s.reg.map(r => cl(round(34 + Object.keys(r.p).length * 7 + s.trust * .16 - r.need * .45 + (R() - .5) * 8), 5, 92)) : null; if (by) you = you * .4 + by.reduce((a, x) => a + x, 0) / 5 * .6;
  you = cl(round(you), 8, 91); const win = you >= 50; if (win) { s.won++; s.trust = min(100, s.trust + 5); s.money += 300 + 200 * s.lvl; s.locked = 0; } else { s.locked = 6; s.trust = max(20, s.trust - 3); }
  s.vote = { at: s.month + (win ? 24 : 8), prom: [], base: 0, nat: s.lvl >= 5 ? 1 : 0 }; return { you, win, res, by };
}
// ——— regions of the country
// every next project is a little dearer: the near villages were easy
export const cost = (s, k) => { const n = s.reg.reduce((o, r) => o + Object.keys(r.p).length, 0); return [round(PROJ[k][0] * (1 + n * .05) / 10) * 10, PROJ[k][1]]; };
export function project(s, id, k) { const r = s.reg && s.reg[id - 1], c = r && k in PROJ ? cost(s, k) : [0, 0]; if (!r || r.p[k]) return 'busy'; if (k !== 'road' && !r.p.road) return 'first'; if (s.money < c[0]) return 'money'; if (s.mats < c[1]) return 'mats'; s.money -= c[0]; s.mats -= c[1]; r.p[k] = 1; r.need = max(0, r.need - 7); s.trust = min(100, s.trust + 1); return ''; }
// Zakat of the capital can reach the needy of the regions
export const RAID = 300;
export function help(s, id) { const r = s.reg[id - 1]; if (s.fund < RAID) return 'empty'; if (r.need < 3) return 'busy'; s.fund -= RAID; r.need = max(0, r.need - 4); s.trust = min(100, s.trust + 1); return ''; }
// ——— other countries
export const FRIEND = 80, TRADE = 45;
export const has = (s, want, q = stats(s)) => want === 'power' ? q.spare >= 60 : want === 'food' ? s.food >= 12 : want === 'goods' ? s.goods >= 6 : s.mats >= 14;
export function talk(s, id) { const n = s.nat[id - 1]; if (n.talk > s.month) return 'wait'; if (s.money < TALK) return 'money'; s.money -= TALK; n.talk = s.month + 4; n.rel = min(100, n.rel + 4); return ''; }
export function deal(s, id) { const n = s.nat[id - 1]; if (n.deal) return 'busy'; if (n.rel < 45) return 'rel'; if (!has(s, NAT[id - 1].want)) return 'low'; n.deal = 1; n.rel = min(100, n.rel + 4); return ''; }
export function aid(s, id) { const n = s.nat[id - 1]; if ((n.aid || 0) > s.month) return 'wait'; if (s.money < AID) return 'money'; s.money -= AID; n.aid = s.month + 5; n.rel = min(100, n.rel + 8); return ''; }
export function treaty(s, id) { const n = s.nat[id - 1]; if (n.treaty) return 'busy'; if (n.rel < 80) return 'rel'; n.treaty = 1; s.trust = min(100, s.trust + 2); for (const o of s.nat) if (o !== n) o.rel = min(100, o.rel + 2); return ''; }
export function give(s) { if (s.nat.filter(n => n.treaty).length < 4) return 'rel'; if (s.fundw >= FUND) return 'busy'; if (s.money < SHARE) return 'money'; s.money -= SHARE; s.fundw += SHARE; for (const n of s.nat) n.rel = min(100, n.rel + 1); return ''; }
// ——— decisions. Each choice returns good / mid / bad
const EV = {
  E1: { l: 2, n: 3, f: (s, a, R) => a === 0 ? (s.money -= 260, 'good') : a === 1 ? (s.money -= 90, s.trust += 1, 'mid') : R() < .6 ? (s.money -= 420, s.needy += 2, 'bad') : 'mid' },
  E2: { l: 2, n: 2, ok: s => s.mats >= 40, f: (s, a) => a === 0 ? (s.mats -= 25, s.money += 380, 'mid') : 'mid' },
  E3: { l: 3, n: 3, f: (s, a) => a === 0 ? (s.needy += 4, s.trust += 4, 'good') : a === 1 ? (s.money -= 240, s.needy += 1, s.trust += 1, 'good') : 'bad' },
  E4: { l: 2, n: 2, ok: s => s.zk, f: (s, a) => a === 0 ? 'good' : (s.trust -= 5, 'bad') },
  E5: { l: 3, n: 3, ok: s => s.month % 12 === 7, always: 1, f: (s, a, R) => a === 0 ? (s.money -= 160, s.food = max(0, s.food - 30), 'good') : a === 1 ? (R() < .55 ? 'good' : 'mid') : 'bad' },
  E6: { l: 4, n: 2, ok: (s, q) => q.c.factory && !s.clean, f: (s, a) => a === 0 ? (s.money -= 420, s.clean = 1, 'good') : 'bad' },
  E7: { l: 5, n: 3, f: (s, a) => a === 0 ? 'good' : a === 1 ? (s.money -= 620, s.reg.forEach(r => { r.need = max(0, r.need - 2); }), s.trust += 2, 'good') : (s.reg[4].need += 6, 'bad') },
  E8: { l: 5, n: 3, f: (s, a) => a === 0 ? (s.money -= 520, s.reg.forEach(r => { r.need = max(0, r.need - 3); }), 'good') : a === 1 ? (s.money -= 300, s.reg.forEach(r => { r.need = max(0, r.need - 1.5); }), 'good') : (s.reg.forEach(r => { r.need += 3; }), 'bad') },
  E9: { l: 6, n: 3, c: 1, f: (s, a) => { const n = s.nat[s.ev.c - 1]; if (a === 0) { s.money -= 600; n.rel = min(100, n.rel + 18); return 'good'; } if (a === 1) { s.money -= 110; n.rel = min(100, n.rel + 4); return 'mid'; } n.rel -= 8; return 'bad'; } },
  E10: { l: 6, n: 3, c: 2, f: (s, a, R) => { const x = s.nat[s.ev.a - 1], y = s.nat[s.ev.b - 1]; if (a === 0) { if (R() < .45 + s.trust / 200) { x.rel = min(100, x.rel + 11); y.rel = min(100, y.rel + 11); return 'good'; } return 'mid'; } if (a === 1) { x.rel = min(100, x.rel + 12); y.rel = max(0, y.rel - 18); return 'bad'; } return 'mid'; } },
  E11: { l: 6, n: 3, c: 1, ok: s => s.nat.some(n => n.deal), f: (s, a) => { const n = s.nat[s.ev.c - 1]; if (a === 0) { if (n.rel >= 50) { n.rel += 3; return 'good'; } s.money -= 200; return 'mid'; } if (a === 1) { n.rel = max(0, n.rel - 12); s.money -= 150; return 'bad'; } s.money -= 120; return 'mid'; } },
  E12: { l: 6, n: 2, c: 1, ok: (s, q) => q.c.uni, f: (s, a) => { const n = s.nat[s.ev.c - 1]; if (a === 0) { s.money -= 220; n.rel = min(100, n.rel + 10); return 'good'; } n.rel -= 3; return 'mid'; } },
};
export const choices = k => EV[k].n;
export function decide(s, a, R = rng(s.seed + s.tick * 97 + a)) { if (!s.ev) return ''; const r = EV[s.ev.k].f(s, a, R); s.trust = cl(s.trust + (r === 'good' ? 3 : r === 'bad' ? -6 : 0), 5, 100); s.ev = null; s.lastEv = s.month; return r; }
// one lunar month. Events for the screen: ['year', n, zakat, open], ['dry'], ['rain'], ['ramadan'], ['eid'], ['left'], ['up', key, level], ['vote'], ['ev'], ['winter'], ['spring'], ['soon']
// Return the first missing service for both the home inspector and the
// simulation. An upgrade requires spare capacity AND access in this district.
export function growthNeed(s, i, j, q = stats(s)) {
  const t = s.tiles[key(i, j)];
  if (t?.t !== 'home' || t.l >= CAP.length - 1) return null;
  if (s.lvl <= t.l) return 'level';
  if (q.water <= q.pop || !near(s, i, j, 'well', 5)) return 'well';
  if (q.food <= q.pop) return 'farm';
  if (q.spare <= 0 || !(near(s, i, j, 'solar', 6) || near(s, i, j, 'wind', 6))) return 'solar';
  if (q.jobs < q.workers || !(near(s, i, j, 'market', 4) || near(s, i, j, 'work', 4) || near(s, i, j, 'factory', 4))) return 'work';
  if (!near(s, i, j, 'park', 3)) return 'park';
  if (t.l >= 2) {
    if (!q.okSchool || !near(s, i, j, 'school', 6)) return 'school';
    if (!q.okClinic || !near(s, i, j, 'clinic', 6)) return 'clinic';
  }
  if (t.p < CAP[t.l] * .8) return 'pop';
  return '';
}
export function tick(s) {
  const R = rng(s.seed + s.tick * 7877 + 13); s.tick++; const ev = []; develop(s, ev);
  const q = stats(s), P = max(1, q.pop);
  // people
  const stock = min(1, (q.food + s.food * .5) / P), supply = min(1, q.water / P, stock), work = q.workers < 4 ? 1 : min(1, .4 + .6 * q.jobs / (q.workers * 1.02)), mood = .8 + .2 * min(1, s.trust / 70), light = min(1, .6 + .4 * q.on), way = max(.82, 1 - q.jam * .012);
  const live = supply < 1 ? supply * .96 : min(1, work * mood * light * way * (q.okGoods ? 1 : .95));
  let pop = 0;
  for (const k in s.tiles) {
    const t = s.tiles[k]; if (t.t !== 'home') continue;
    const [i, j] = coords(k), want = CAP[t.l] * live; t.p += (want - t.p) * (want > t.p ? .4 : .2); if (abs(want - t.p) < .4) t.p = want;
    pop += t.p;
    if (growthNeed(s, i, j, q) === '') { t.l++; t.h = 0; ev.push(['up', k, t.l]); }
  }
  s.pop = pop;
  // stores and money
  s.food = cl(s.food + (q.food - P) * .25, 0, STOCK); s.mats = cl(s.mats + q.mats, 0, STOCK); s.goods = cl(s.goods + q.made - q.sold, 0, STOCK);
  s.money += q.income; if (s.loan > 0) { const b = min(s.loan, 40, max(0, s.money)); s.loan -= b; s.money -= b; } if (s.locked) s.locked--;
  s.hist.push([round(s.money), q.income]); if (s.hist.length > 24) s.hist.shift();
  // need: born from joblessness and illness, eased by schools, clinics and programmes
  const fam = pop / 5, rate = fam * .0075 * (1 + 2.5 * q.unemp) * (q.okSchool ? .75 : 1.15) * (q.okClinic ? .75 : 1.25) * (supply < 1 ? 2 : 1) * (s.fee === 2 ? 1.2 : 1) * (1 - s.prog.health * .08) * (winter(s) ? 1.2 : 1);
  s.acc = (s.acc || 0) + rate; while (s.acc >= 1) { s.acc--; if (s.needy < max(1, fam * .4)) s.needy++; }
  s.heal = (s.heal || 0) + s.needy * .035 * max(0, 1 - 4 * q.unemp); while (s.heal >= 1) { s.heal--; if (s.needy > s.reqs.filter(r => r.ok).length) s.needy--; }
  if (s.zk && q.c.zakat && fam >= 3 && s.reqs.length < 5) {
    const open = s.reqs.filter(r => r.ok).length, many = 1 + min(2, floor(s.needy / 10));
    for (let k = 0; k < many; k++) if (s.needy > open + k && s.reqs.length < 5 && R() < .8) { const a = TRUE[floor(R() * TRUE.length)]; s.reqs.push({ id: s.rid++, k: a[0], c: a[1], ok: 1, n: 40 + round(R() * 6) * 10 + 5 * s.lvl, age: 0 }); }
    if (s.helped > 0 && s.reqs.length < 5 && R() < .06 + .015 * s.lvl) s.reqs.push({ id: s.rid++, k: FALSE[floor(R() * FALSE.length)], ok: 0, n: 90 + round(R() * 8) * 10, age: 0 });
  }
  // the first request always comes soon after the Zakat house opens
  if (s.zk && q.c.zakat && fam >= 3 && !s.helped && !s.reqs.length) { s.needy = max(1, s.needy); s.reqs.push({ id: s.rid++, k: 'r1', c: 'poor', ok: 1, n: 60, age: 0 }); }
  for (const r of s.reqs) r.age++; if (s.reqs.some(r => r.ok && r.age > 6)) s.late = 1;
  const late = s.reqs.filter(r => r.age > 9); if (late.length) { s.reqs = s.reqs.filter(r => r.age <= 9); if (late.some(r => r.ok)) { s.trust -= 2; ev.push(['left']); } }
  // trust drifts to what the city deserves
  const aim = min(96, 50 + min(20, (q.c.mosque || 0) * 10) + min(9, (q.c.park || 0) * 3) + [6, 0, -11][s.fee] + (s.prog.edu + s.prog.health + s.prog.roads) * 2 + (s.needy === 0 ? 9 : -min(20, s.needy * 1.4)) - (q.on < 1 ? 7 : 0) - (q.okGoods ? 0 : 4) - min(8, q.jam)); s.trust += (aim - s.trust) * .05;
  if (s.vote && s.fee === 2) s.vote.high = 1;
  // country and world
  if (s.reg) for (const r of s.reg) { const n = Object.keys(r.p).length, goal = max(2, REG[r.id - 1].need - n * 8.5); r.need += (goal - r.need) * .12; }
  if (s.nat) for (const n of s.nat) { const w = NAT[n.id - 1].want; if (n.deal) { n.low = !has(s, w); if (n.low) n.rel = max(0, n.rel - 1); else { if (w === 'food') s.food -= 12; if (w === 'goods') s.goods -= 6; if (w === 'mats') s.mats -= 8; n.rel = min(100, n.rel + .25); } } else if (!n.treaty) n.rel += (42 - n.rel) * .01; }
  // calendar
  s.month++; const m = s.month % 12; s.rain = 0;
  if (m === 8) { s.trust += 3; ev.push(['ramadan']); } else if (m === 9) { s.trust += 2; ev.push(['eid']); } else if (m === 4 && s.lvl > 1) ev.push(['winter']); else if (m === 7 && s.lvl > 1) ev.push(['spring']);
  else if (s.month > 5 && R() < .09) { s.rain = R() < .5 ? -1 : 1; ev.push([s.rain < 0 ? 'dry' : 'rain']); }
  if (m === 0) { let z = 0; if (s.zk && q.c.zakat) { z = round(fam * (.3 + (q.okSchool ? .25 : 0)) * (1 - q.unemp) * 11 * (.55 + .65 * s.trust / 100)); s.fund += z; } ev.push(['year', s.month / 12, z, s.zk && q.c.zakat ? 1 : 0]); }
  s.trust = cl(s.trust, 5, 100);
  if (s.vote && s.month >= s.vote.at) ev.push(['vote']); else if (s.vote && s.vote.at - s.month === 1) ev.push(['soon']);
  // a decision for the player, about twice a year
  if (!s.ev && !ev.some(e => e[0] === 'vote')) { const ks = Object.keys(EV).filter(k => EV[k].l <= s.lvl && (!EV[k].ok || EV[k].ok(s, q)) && k !== s.prevEv && (EV[k].l >= s.lvl - 2 || R() < .5)), must = ks.find(k => EV[k].always); if (ks.length && s.pop > 20 && (must && s.month - s.lastEv > 2 || s.month - s.lastEv > 4 + R() * 6)) { const k = must || ks[floor(R() * ks.length)], a = 1 + floor(R() * 6), b = 1 + (a + floor(R() * 5)) % 6; s.ev = { k, c: a, a, b }; s.prevEv = k; ev.push(['ev']); } }
  return ev;
}
export function answer(s, id, help) {
  const r = s.reqs.find(x => x.id === id); if (!r) return '';
  if (help && s.fund < r.n) return 'empty';
  s.reqs = s.reqs.filter(x => x !== r);
  if (help) { s.fund -= r.n; if (r.ok) { s.needy = max(0, s.needy - 1 - floor(s.needy / 10)); s.helped++; s.trust = min(100, s.trust + 3); return 'ok'; } s.trust = max(5, s.trust - 7); return 'bad'; }
  if (r.ok) { s.trust = max(5, s.trust - 6); return 'wrong'; } s.trust = min(100, s.trust + 1); return 'right';
}
// the city adds its own charity to the fund when Zakat is not enough
export const GIFT = 250;
export function gift(s) { if (s.money < GIFT) return 'money'; s.money -= GIFT; s.fund += GIFT; return ''; }
export function borrow(s) { if (s.loan > 0) return false; s.loan = LOAN; s.money += LOAN; return true; }
// Both historical versions wrote amn_city_v1. Keep lvl as the era used by
// buildings, the economy and the maps. Never replay an era bonus on import.
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const between = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const finite = Number.isFinite;
function validCampaign(s) {
  if (!between(s.done, 0, 1) || !between(s.lvl, 1, 6) || !between(s.level, 1, LEVELS) || Math.ceil(s.level / PER_ERA) !== s.lvl || (s.done && s.level !== LEVELS)) return false;
  if (!between(s.fee, 0, 2) || !record(s.prog) || !['edu', 'health', 'roads'].every(k => between(s.prog[k], 0, 2))) return false;
  if (!Array.isArray(s.hist) || !s.hist.every(h => Array.isArray(h) && h.length === 2 && h.every(finite))) return false;
  if (!Array.isArray(s.reqs) || !s.reqs.every(r => record(r) && Number.isSafeInteger(r.id) && finite(r.age) && finite(r.n) && r.n > 0 && (r.ok ? TRUE.some(([k]) => k === r.k) : FALSE.includes(r.k)))) return false;
  if (s.vote !== null && (!record(s.vote) || !finite(s.vote.at) || !finite(s.vote.base) || !Array.isArray(s.vote.prom) || !s.vote.prom.every(p => PROM.includes(p)))) return false;
  if (s.ev !== null && (!record(s.ev) || typeof s.ev.k !== 'string' || !own(EV, s.ev.k) || EV[s.ev.k].l > s.lvl || (EV[s.ev.k].c && !['a', 'b', 'c'].every(k => between(s.ev[k], 1, NAT.length))))) return false;
  if (s.reg !== null || s.lvl >= 5) {
    if (!Array.isArray(s.reg) || s.reg.length !== REG.length || !s.reg.every((r, i) => r.id === i + 1 && finite(r.need) && record(r.p) && Object.keys(r.p).every(k => own(PROJ, k)))) return false;
  }
  if (s.nat !== null || s.lvl === 6) {
    if (!Array.isArray(s.nat) || s.nat.length !== NAT.length || !s.nat.every((n, i) => n.id === i + 1 && finite(n.rel) && finite(n.talk))) return false;
  }
  return true;
}
export function load(txt, strict = false) {
  try {
    const raw = JSON.parse(txt);
    if (!record(raw) || ![1, 2, 3].includes(raw.v) || !record(raw.tiles) || !finite(raw.money) || !finite(raw.pop) || !Number.isSafeInteger(raw.seed)) return null;
    const defaults = create(raw.seed), s = { ...defaults, ...raw };
    if (raw.v === 3 && Object.keys(defaults).some(k => !own(raw, k))) return null;
    for (const k of Object.keys(defaults)) if (typeof defaults[k] === 'number' && !finite(s[k])) return null;
    for (const k of ['acc', 'heal']) if (k in s && (!finite(s[k]) || s[k] < 0 || s[k] >= 1)) return null;
    if (!between(s.needy, 0, GRID * GRID * CAP[CAP.length - 1]) || s.pop < 0 || s.pop > GRID * GRID * CAP[CAP.length - 1]) return null;
    // Copy into a fresh dictionary. In-place +19 would overwrite legacy
    // cells in the 19..25 overlap before they were read.
    if (raw.v === 3 && raw.grid !== GRID) return null;
    s.grid = GRID;
    s.tiles = {};
    for (const [k, t] of Object.entries(raw.tiles)) {
      const [i, j] = raw.v === 3 ? coords(k) : k.split('_').map(Number);
      const expected = raw.v === 3 ? key(i, j) : i + '_' + j;
      if (!Number.isInteger(i) || !Number.isInteger(j) || k !== expected || !(raw.v === 3 ? unlocked(s, i, j) : central(i, j)) || !record(t) || typeof t.t !== 'string' || !own(COST, t.t)) {
        if (strict) return null;
        continue;
      }
      if (own(t, 'wing') && (raw.v !== 3 || !own(wings, t.t) || !between(t.wing, 1, 3))) return null;
      s.tiles[key(i, j)] = t;
      if (!between(t.r, 0, 3) || !between(t.s, 0, 9972)) return null;
      if (t.t === 'home' && (!between(t.l, 1, CAP.length - 1) || !finite(t.p) || t.p < 0 || t.p > CAP[t.l])) return null;
    }
    if (own(raw, 'zones')) {
      if (raw.v !== 3 || !record(raw.zones)) return null;
      for (const [id, z] of Object.entries(raw.zones)) {
        const [i, j] = coords(id);
        if (id !== key(i, j) || !unlocked(s, i, j) || isWater(i, j) || s.tiles[id]) return null;
        if (!record(z) || !zones.includes(z.t) || OPEN[z.t] > s.lvl ||
            !between(z.cost, COST[z.t], price({ pop: GRID * GRID * CAP.at(-1) }, z.t)) || z.cost % 10) return null;
      }
    }
    if (raw.v === 1) {
      // v1 also records permanent achievements after the building is removed.
      const goal = raw.goal || 0;
      s.lvl = max(s.lvl, goal >= 7 ? 4 : goal >= 6 ? 3 : goal >= 4 ? 2 : 1, ...Object.values(s.tiles).map(t => OPEN[t.t]));
      s.mats = 120;
    }
    if (raw.v < 3) { s.level = s.done ? LEVELS : firstLevel(s.lvl); s.v = 3; }
    return validCampaign(s) ? s : null;
  } catch { return null; }
}

// Take a snapshot at the title. A corrupt/future slot requires an explicit
// restart. Never replace a different tab's newer city or write a legacy slot.
export function citySlot(storage) {
  const key = 'amn_city_v3';
  let last, txt;
  try {
    last = storage.getItem(key);
    txt = last ?? storage.getItem('amn_city_v1');
  } catch { return { state: null, occupied: false, save: () => false }; }
  const state = load(txt, true), occupied = txt !== null;
  let blocked = occupied && !state;
  return {
    state, occupied,
    save(s, replace = false) {
      if (blocked && !replace) return false;
      try {
        if (storage.getItem(key) !== last) return false;
        // A still-open old build can save between the title and Continue.
        if (last === null && storage.getItem('amn_city_v1') !== txt) return false;
        const data = JSON.stringify(s);
        storage.setItem(key, data);
        last = data; blocked = false;
        return true;
      } catch { return false; }
    }
  };
}
