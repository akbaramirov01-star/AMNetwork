const test = require('node:test'), assert = require('node:assert'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), imp = f => import(pathToFileURL(path.join(root, 'city/src', f)).href);
const LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'];
const base = S => { const s = S.create(42); s.money = 9000; s.mats = 400; for (let i = 3; i < 13; i++) assert.equal(S.place(s, 'road', i, 12), ''); return s; };
test('a settlement grows into a village, asks for help and pays Zakat', async () => {
  const S = await imp('sim.js'), s = S.create(42); assert.equal(S.can(s, 'home', 5, 5), 'road', 'nothing stands without a road'); assert.equal(S.can(s, 'embassy', 5, 5), 'lock', 'later buildings are locked');
  const c = base(S); for (const [t, i, j] of [['home', 4, 11], ['home', 5, 11], ['home', 6, 11], ['home', 10, 11], ['well', 7, 11], ['farm', 8, 11], ['work', 9, 13]]) assert.equal(S.place(c, t, i, j), '', t);
  let up = 0; for (let m = 0; m < 14 && !up; m++) { S.tick(c); c.ev = null; up = S.levelUp(c); } assert.equal(up, 2, 'village'); assert.equal(S.place(c, 'zakat', 4, 13), '');
  let year = 0; for (let m = 0; m < 14; m++) { for (const e of S.tick(c)) if (e[0] === 'year') year = e[2]; c.ev = null; } assert.ok(year > 0, 'Zakat reached the fund after a lunar year');
  const r = c.reqs.find(x => x.ok); assert.ok(r, 'a family asked for help'); c.fund = 500; const tr = c.trust; assert.equal(S.answer(c, r.id, true), 'ok'); assert.equal(c.fund, 500 - r.n); assert.ok(c.trust > tr);
  c.reqs = [{ id: 99, k: 'f1', ok: 0, n: 50, age: 0 }]; assert.equal(S.answer(c, 99, true), 'bad'); c.reqs = [{ id: 98, k: 'f1', ok: 0, n: 50, age: 0 }]; assert.equal(S.answer(c, 98, false), 'right');
});
test('kept promises win elections, broken ones cost votes', async () => {
  const S = await imp('sim.js'), mk = fee => { const s = base(S); s.lvl = 4; s.trust = 62; s.vote = { at: 1, prom: ['fee', 'wait'], base: 0, nat: 0 }; s.fee = fee; s.late = fee ? 1 : 0; return s; };
  const a = S.election(mk(0), () => .5), b = S.election(mk(2), () => .5); assert.ok(a.you > b.you + 25, a.you + ' ' + b.you); assert.equal(a.win, true); assert.equal(b.win, false);
});
test('regions and countries: road first, friendship is earned, nothing for free', async () => {
  const S = await imp('sim.js'), s = base(S); s.lvl = 6; s.money = 5e4; s.reg = S.REG.map(r => ({ id: r.id, need: r.need, p: {} })); s.nat = S.NAT.map(n => ({ id: n.id, rel: n.rel, talk: 0 }));
  assert.equal(S.project(s, 1, 'school'), 'first'); assert.equal(S.project(s, 1, 'road'), ''); const n = s.reg[0].need; assert.equal(S.project(s, 1, 'school'), ''); assert.ok(s.reg[0].need < n);
  assert.equal(S.treaty(s, 1), 'rel'); assert.equal(S.give(s), 'rel'); const m = s.money; assert.equal(S.aid(s, 1), ''); assert.ok(s.money < m); assert.equal(S.aid(s, 1), 'wait'); s.nat[0].rel = 85; assert.equal(S.treaty(s, 1), '');
});
test('the loan is returned without any interest', async () => { const S = await imp('sim.js'), a = S.create(1), b = S.create(1); S.borrow(a); for (let i = 0; i < 40; i++) { S.tick(a); S.tick(b); a.ev = b.ev = null; } assert.equal(a.loan, 0); assert.equal(Math.round(a.money), Math.round(b.money)); });
test('a city from the first version opens in the new one', async () => { const S = await imp('sim.js'), o = { v: 1, seed: 5, tiles: { '5_12': { t: 'road', r: 0, s: 1 }, '5_11': { t: 'school', r: 0, s: 1 } }, money: 700, fund: 90, trust: 66, pop: 40, needy: 1, month: 20, goal: 6, loan: 0, reqs: [], rid: 4, helped: 2, lvl: 1, rain: 0, tick: 20 }; const s = S.load(JSON.stringify(o)); assert.equal(s.v, 3); assert.equal(s.lvl, 3); assert.equal(s.level, 11); assert.equal(s.money, 700); S.tick(s); assert.ok(isFinite(s.money) && isFinite(s.mats)); });
test('a broken save does not break the game', async () => { const S = await imp('sim.js'); assert.equal(S.load('{'), null); assert.equal(S.load('null'), null); assert.equal(S.load('{"v":1,"tiles":{},"money":"x"}'), null); const s = S.create(3); s.tiles['99_99'] = { t: 'home' }; s.tiles['2_2'] = { t: 'casino' }; assert.deepEqual(S.load(JSON.stringify(s)).tiles, {}); });
test('game texts exist in all languages with the same placeholders', () => { for (const g of ['city', 'games']) { const en = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n/en.json'), 'utf8')); for (const l of LANGS) { const d = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n', l + '.json'), 'utf8')); assert.deepEqual(Object.keys(d).sort(), Object.keys(en).sort(), g + l); for (const k in en) assert.deepEqual((d[k].match(/\{\w\}/g) || []).sort(), (en[k].match(/\{\w\}/g) || []).sort(), g + l + k); } } });

// Historical shapes from 5be73c1 and 4661fea. Both builds used amn_city_v1.
const storage = data => ({ getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } });
const legacy = {
  v: 1, seed: 42, tiles: { '3_12': { t: 'road', r: 0, s: 1320 }, '3_11': { t: 'home', r: 0, s: 6294, l: 2, p: 13.5, h: 0 } },
  money: 2895, fund: 220, trust: 62.12, pop: 13.5, needy: 1, month: 9, goal: 4, loan: 120,
  reqs: [{ id: 1, k: 'r1', c: 'poor', ok: 1, n: 60, age: 7 }], rid: 2, helped: 0, lvl: 1, rain: 0, tick: 9, zk: 1, acc: .34, heal: .21
};
test('Continue copies v1 once, keeping people, requests, loan and the original bytes', async () => {
  const S = await imp('sim.js'), text = JSON.stringify(legacy);
  const data = { amn_city_v1: text, amn_life_v1: 'separate' }, db = storage(data);
  const slot = S.citySlot(db), s = slot.state;
  assert.deepEqual(data, { amn_city_v1: text, amn_life_v1: 'separate' });
  assert.equal(s.v, 3); assert.equal(s.level, 6); assert.equal(s.lvl, 2);
  assert.deepEqual(s.tiles, { '22_31': legacy.tiles['3_12'], '22_30': legacy.tiles['3_11'] }); assert.deepEqual(s.reqs, legacy.reqs);
  assert.equal(s.fund, 220); assert.equal(s.money, 2895); assert.equal(s.loan, 120);
  assert.ok(slot.save(s)); S.tick(s); assert.ok(slot.save(s));
  assert.deepEqual(S.citySlot(db).state, s); assert.equal(data.amn_city_v1, text); assert.equal(data.amn_life_v1, 'separate');
});
test('v2 campaign resumes in its era, retaining elections, regional work, treaties and decisions', async () => {
  const S = await imp('sim.js');
  const old = { ...legacy, v: 2, lvl: 6, mats: 32.5, goods: 13, food: 80.75, fee: 1,
    prog: { edu: 1, health: 0, roads: 2 }, hist: [[1698, 18]], vote: { at: 24, base: 15, prom: ['fee', 'work'], nat: 1 },
    won: 2, locked: 0, reg: S.REG.map(r => ({ id: r.id, need: 4, p: { road: 1 } })),
    nat: S.NAT.map(n => ({ id: n.id, rel: 83, talk: 5, treaty: 1, deal: 1 })),
    fundw: 3000, ev: { k: 'E10', c: 1, a: 1, b: 2 }, lastEv: 3, late: 0, done: 0, dirty: 0 };
  delete old.goal;
  const db = storage({ amn_city_v1: JSON.stringify(old) }), slot = S.citySlot(db);
  assert.deepEqual(slot.state, { ...old, v: 3, grid: 64, level: 26, tiles: { '22_31': old.tiles['3_12'], '22_30': old.tiles['3_11'] } }); assert.ok(slot.save(slot.state));
  const restored = S.citySlot(db).state;
  S.decide(restored, 1); S.tick(restored); assert.ok(Number.isFinite(restored.money));
  const done = S.load(JSON.stringify({ ...old, done: 1 }));
  assert.equal(done.level, 30); assert.equal(S.levelUp(done), 0); assert.equal(done.money, old.money);
});
test('a failed read, quota error, stale tab or invalid current slot cannot silently replace a city', async () => {
  const S = await imp('sim.js'), s = S.create(2), original = JSON.stringify(legacy);
  for (const bad of ['{', '', ...[{ v: 4 }, { grid: 26 }, { grid: undefined }, { level: undefined }, { level: 0 }, { lvl: 6 }, { reqs: [null] }, { acc: 1e30 }, { prog: [] }, { ev: { k: 'E9' } },
    { tiles: { '2_2': { t: 'constructor' } } }, { tiles: { '1_1': { t: 'home', r: 0, s: 2, p: 1, l: 99 } } }].map(x => JSON.stringify({ ...s, ...x }))]) {
    const data = { amn_city_v1: original, amn_city_v3: bad }, slot = S.citySlot(storage(data));
    assert.ok(slot.occupied); assert.equal(slot.state, null); assert.equal(slot.save(s), false);
    assert.deepEqual(data, { amn_city_v1: original, amn_city_v3: bad });
    assert.ok(slot.save(s, true)); assert.equal(data.amn_city_v1, original);
  }
  const data = { amn_city_v1: original }, db = storage(data), first = S.citySlot(db), stale = S.citySlot(db);
  const fail = () => { throw new Error('storage unavailable'); };
  assert.equal(S.citySlot({ getItem: fail }).save(s), false);
  assert.equal(S.citySlot({ ...db, setItem: fail }).save(s), false); assert.deepEqual(data, { amn_city_v1: original });
  data.amn_city_v1 = JSON.stringify({ ...legacy, month: 10 });
  assert.equal(first.save(first.state), false); assert.equal(data.amn_city_v3, undefined);
  data.amn_city_v1 = original;
  assert.ok(first.save(s)); assert.equal(stale.save(stale.state), false); assert.deepEqual(S.citySlot(db).state, s);
});

test('30 milestones in six eras use reachable goals with labels in all ten languages', async () => {
  const S = await imp('sim.js'), locales = LANGS.map(l => JSON.parse(fs.readFileSync(path.join(root, 'city/i18n', l + '.json'))));
  assert.equal(S.LEVELS, 30); assert.equal(S.PER_ERA, 5);
  const lists = new Set();
  for (let level = 1; level <= S.LEVELS; level++) {
    const s = S.create(42); s.level = level; s.lvl = Math.ceil(level / 5);
    const tasks = S.tasks(s);
    assert.ok(tasks.length >= 3 && tasks.length <= 5);
    lists.add(JSON.stringify(tasks.map(t => [t.k, t.n])));
    for (const t of tasks) {
      const building = t.k.startsWith('b_');
      if (building) assert.ok(S.OPEN[t.k.slice(2)] <= s.lvl);
      for (const d of locales) assert.ok(d[building ? t.k : 'q_' + t.k], t.k);
    }
    S.levelUp(s); assert.equal(s.level, level);
  }
  assert.equal(lists.size, 30);
});
test('growth checks nearby services and city capacity, then upgrades without a random delay', async () => {
  const S = await imp('sim.js'), s = base(S);
  s.lvl = 4; s.level = 16;
  for (const [t, i, j] of [['home', 6, 11], ['well', 4, 11], ['solar', 5, 11], ['market', 7, 11], ['park', 8, 11],
    ['farm', 9, 11], ['school', 5, 13], ['clinic', 6, 13], ['station', 7, 13]]) assert.equal(S.place(s, t, i, j), '');
  const flat = s.tiles[S.key(6, 11)];
  for (const [local, why, tier] of [['4_11', 'well', 1], ['5_11', 'solar', 1], ['7_11', 'work', 1], ['8_11', 'park', 1],
    ['5_13', 'school', 2], ['6_13', 'clinic', 2]]) {
    const k = S.key(...local.split('_').map(Number));
    flat.l = tier; flat.p = s.pop = S.CAP[tier];
    s.tiles[S.key(23, 1)] = s.tiles[k]; delete s.tiles[k];
    assert.equal(S.growthNeed(s, 6, 11), why);
    S.tick(s); assert.equal(flat.l, tier);
    s.tiles[k] = s.tiles[S.key(23, 1)]; delete s.tiles[S.key(23, 1)];
  }
  flat.l = 1; flat.p = s.pop = S.CAP[1];
  for (const deficit of [{ spare: 0 }, { food: 0 }, { water: 0 }, { jobs: 0 }]) {
    assert.ok(S.growthNeed(s, 6, 11, { ...S.stats(s), ...deficit }));
  }
  assert.deepEqual(S.tick(s).find(e => e[0] === 'up'), ['up', S.key(6, 11), 2]);
  assert.equal(S.growthNeed(s, 6, 11), 'pop');
  assert.equal(s.fund, 0);
});

// Build on the west bank entirely through player actions. No grants, unlocking,
// forced outcomes or clearing requests behind the simulation's back.
function carefulCity(S, seed) {
  let s = S.create(seed);
  const seen = new Set([1]);
  function advance() {
    const before = s.level, budget = s.money, era = s.lvl;
    const change = S.levelUp(s);
    assert.ok(s.level === before || s.level === before + 1);
    assert.equal(s.lvl, Math.ceil(s.level / 5));
    assert.equal(s.money, budget + (change ? S.prize(era) : 0));
    seen.add(s.level);
  }
  function month() {
    assert.ok(s.month < 400, 'stuck at level ' + s.level + ' for seed ' + seed);
    if (s.vote && !s.vote.prom.length) S.promise(s, ['fee', 'wait']);
    const events = S.tick(s);
    if (s.ev) S.decide(s, s.ev.k === 'E1' ? 1 : 0);
    if (events.some(e => e[0] === 'vote')) S.election(s);
    for (const r of s.reqs.slice()) {
      if (r.ok && r.n > s.fund && s.money > 550) S.gift(s);
      S.answer(s, r.id, !!r.ok);
    }
    advance();
    if (s.month % 12 === 0) {
      const copy = S.load(JSON.stringify(s), true);
      assert.deepEqual(copy, s);
      s = copy;
    }
  }
  function afford(action) {
    for (;;) {
      const result = action();
      if (!result) break;
      assert.ok(['money', 'mats'].includes(result), result);
      month();
    }
    advance();
  }
  const row = (x, y, types) => types.split(' ').forEach((t, i) => afford(() => S.place(s, t, x + i, y)));
  const road = y => row(2, y, Array(12).fill('road').join(' '));
  const era = n => { while (s.lvl < n) month(); };
  road(12); row(3, 11, 'home home home home well farm work work farm');
  era(2);
  row(3, 13, 'solar market park zakat mosque market farm work farm market');
  road(9); row(3, 10, 'home home home home market well farm work farm market');
  era(3);
  row(3, 8, 'market park school clinic station well work market farm farm');
  row(2, 11, 'home'); row(2, 10, 'home');
  road(15); row(2, 14, 'market work solar home home market work well school clinic farm market');
  era(4);
  row(2, 16, 'wind factory hall waqf uni factory wind well market farm farm farm');
  row(2, 13, 'park'); row(2, 8, 'market'); row(13, 11, 'market');
  era(5);
  row(14, 12, 'road road'); row(14, 11, 'port');
  for (const k of Object.keys(S.PROJ)) for (const r of s.reg) afford(() => S.project(s, r.id, k));
  era(6); row(13, 13, 'embassy');
  while (!s.done) {
    for (const n of s.nat) {
      if (!n.treaty) { S.talk(s, n.id); S.aid(s, n.id); S.treaty(s, n.id); }
      if (!n.deal) S.deal(s, n.id);
    }
    S.give(s); month();
  }
  assert.equal(seen.size, 30);
  assert.ok(Object.values(s.tiles).some(t => t.l === 3));
  const done = S.load(JSON.stringify(s), true), money = done.money;
  assert.equal(S.levelUp(done), 0); assert.equal(done.money, money);
  S.tick(done); assert.equal(done.level, 30); assert.equal(done.done, 1);
}
test('careful play reaches free play across all 30 milestones and yearly reloads', async () => {
  const S = await imp('sim.js');
  for (const seed of [42, 1, 991]) carefulCity(S, seed);
});

test('v1 and v2 move every valley cell once, preserving terrain, neighbours and the original slot', async () => {
  const S = await imp('sim.js'), L = await imp('land.js');
  assert.equal(S.GRID, 64); assert.equal(S.OFFSET, 19); assert.equal(L.T, 16);
  const tiles = {};
  for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) {
    tiles[i + '_' + j] = { t: 'road', r: 0, s: i + 26 * j };
  }
  for (const v of [1, 2]) {
    const text = JSON.stringify({ ...legacy, v, tiles, pop: 0 });
    const data = { amn_city_v1: text }, db = storage(data), slot = S.citySlot(db);
    const s = slot.state;
    assert.equal(s.grid, 64); assert.equal(Object.keys(s.tiles).length, 676);
    assert.deepEqual(S.citySlot(db).state, s);
    for (const [k, t] of Object.entries(tiles)) {
      const [i, j] = k.split('_').map(Number), id = S.key(i, j);
      const [x, z] = id.split('_').map(Number);
      assert.equal((x + .5) * L.T - 512, L.cx(i));
      assert.equal((z + .5) * L.T - 512, L.cx(j));
      assert.deepEqual(s.tiles[id], t);
      const local = S.coords(id);
      assert.deepEqual(local, [i, j]);
      assert.equal(L.isWater(...local), L.isWater(i, j));
      assert.equal(S.riverSide(...local), S.riverSide(i, j));
      assert.equal(S.facing(s, ...local), j === 25 ? (i === 25 ? 2 : 1) : 0);
    }
    assert.ok(slot.save(s));
    const again = S.citySlot(db);
    assert.deepEqual(again.state, s); assert.ok(again.save(again.state));
    assert.equal(data.amn_city_v1, text);
    assert.deepEqual(JSON.parse(data.amn_city_v3), s);
    assert.equal(S.can(s, 'road', -20, 0), 'far');
  }
});

test('a riverside farm retains its bonus, bridge removal refunds the water price', async () => {
  const S = await imp('sim.js'), L = await imp('land.js');
  const i = Array.from({ length: 25 }, (_, x) => x).find(x => !L.isWater(x, 12) && L.isWater(x + 1, 12));
  assert.ok(i > 0);
  const tiles = {
    [i + '_12']: { t: 'farm', r: 1, s: 1 },
    [(i + 1) + '_12']: { t: 'road', r: 0, s: 2 }
  };
  const s = S.load(JSON.stringify({ ...legacy, v: 2, month: 0, pop: 0, tiles }), true);
  assert.equal(S.facing(s, i, 12), 1);
  assert.equal(S.stats(s).food, 24 + 90);
  assert.ok(S.remove(s, i + 1, 12));
  assert.equal(s.money, legacy.money + 3 * S.COST.road);
  assert.equal(S.facing(s, i, 12), -1);
});

test('the nine districts cover all 4096 cells exactly once and open at their own milestones', async () => {
  const S = await imp('sim.js'), L = await imp('land.js'), D = await imp('districts.js');
  const s = S.create(0), seen = new Set();
  assert.equal(S.districts.length, 9);
  for (const d of S.districts) {
    for (let i = d.x; i < d.endX; i++) for (let j = d.z; j < d.endZ; j++) {
      assert.equal(S.district(i, j), d);
      const id = S.key(i, j), x = L.cx(i), z = L.cx(j);
      assert.ok(!seen.has(id)); seen.add(id);
      assert.ok(id.split('_').every(v => +v >= 0 && +v < 64));
      assert.deepEqual(S.coords(id), [i, j]);
      if (L.inside(i, j)) assert.equal(D.valley(x, z), L.height(x, z));
      if (!L.isWater(i, j)) assert.equal(D.valley(x, z), 0);
      s.level = d.level - 1;
      assert.equal(S.can(s, 'road', i, j), 'district');
      s.level++;
      assert.equal(S.can(s, 'road', i, j), '');
    }
  }
  assert.equal(seen.size, 4096);
  for (const x of [-20, 45, 1.5, NaN]) assert.equal(S.can(s, 'road', x, 0), 'far');
  assert.equal(S.district(0, 0).level, 1);
  assert.equal(S.district(-1, 0).level, 3);
});

test('old v3 resumes without a new migration and builds across the former west boundary', async () => {
  const S = await imp('sim.js');
  const s = S.create(0);
  assert.equal(S.place(s, 'road', 0, 0), '');
  const json = JSON.stringify(s), old = S.load(json, true);
  assert.deepEqual(old, s);
  assert.equal(S.place(old, 'home', -1, 0), 'district');
  old.level = 3;
  assert.equal(S.place(old, 'home', -1, 0), '');
  assert.equal(old.tiles['18_19'].r, 1);
  assert.ok(old.tiles['18_19'].s >= 0);
  assert.deepEqual(S.load(JSON.stringify(old), true), old);
  assert.equal(S.load(JSON.stringify({ ...old, level: 2 }), true), null);
});

test('prepaid residential, trade and industrial zones grow only by roads across reloads', async () => {
  const S = await imp('sim.js'), s = S.create(7);
  Object.assign(s, { level: 6, lvl: 2, mats: 200, money: 6000 });
  const db = storage({ amn_life_v1: 'other' }), slot = S.citySlot(db);
  let budget = s.money, stock = s.mats;
  for (const [i, t] of S.zones.entries()) {
    const x = -11 + i * 2;
    assert.equal(S.place(s, 'road', x, 12), '');
    budget -= S.price(s, 'road');
    const a = [x, 11], b = [x, 10], q = S.quoteZone(s, t, a, b);
    assert.equal(q.ready, 1);
    assert.equal(S.zone(s, t, a, b), '');
    budget -= 2 * S.price(s, t); stock -= 2 * S.MATS[t];
    assert.equal(S.place(s, 'road', x, 11), 'busy');
    assert.equal(S.count(s)[t], undefined);
  }
  assert.equal(s.money, budget); assert.equal(s.mats, stock);
  assert.ok(slot.save(s));
  const copy = S.citySlot(db).state;
  assert.deepEqual(copy, s);
  const events = S.tick(copy);
  assert.equal(events.filter(e => e[0] === 'built').length, 3);
  assert.equal(Object.keys(copy.zones).length, 3);
  for (const [i, t] of S.zones.entries()) {
    assert.equal(S.count(copy)[t], 1);
    assert.ok(copy.tiles[S.key(-11 + i * 2, 11)].zone);
    assert.equal(S.place(copy, 'road', -11 + i * 2, 9), '');
  }
  assert.equal(S.tick(copy).filter(e => e[0] === 'built').length, 3);
  assert.equal(copy.zones, undefined);
  assert.equal(S.tick(copy).filter(e => e[0] === 'built').length, 0);
  for (const t of S.zones) assert.equal(S.count(copy)[t], 2);
  assert.deepEqual(S.load(JSON.stringify(copy), true), copy);
});

test('a rejected rectangle never charges or partially paints, cancelling returns the quoted cost', async () => {
  const S = await imp('sim.js'), L = await imp('land.js'), s = S.create(12);
  const wet = Array.from({ length: 26 }, (_, i) => i).find(i => L.isWater(i, 12));
  function reject(t, a, b, reason) {
    const before = JSON.stringify(s);
    assert.equal(S.zone(s, t, a, b), reason); assert.equal(JSON.stringify(s), before);
  }
  reject('market', [3, 3], [3, 4], 'lock');
  reject('road', [3, 3], [3, 4], 'lock');
  reject('home', [0, 2], [-1, 2], 'district');
  reject('home', [wet - 1, 12], [wet, 12], 'water');
  reject('home', [0, 0], [4, 4], 'limit');
  reject('home', [1, 4], [1, 45], 'far');
  reject('work', [3, 3], [6, 6], 'money');
  s.mats = 0; reject('home', [1, 1], [1, 1], 'mats');
  s.mats = 30;
  assert.equal(S.zone(s, 'home', [2, 2], [2, 2]), '');
  reject('home', [1, 2], [2, 2], 'busy');
  const id = S.key(2, 2);
  for (const bad of [{ t: 'home', cost: -70 }, { t: 'port', cost: 820 }, { t: 'home', cost: 99 }]) {
    assert.equal(S.load(JSON.stringify({ ...s, zones: { [id]: bad } }), true), null);
  }
  s.pop = 200;
  assert.ok(S.remove(s, 2, 2)); assert.equal(s.money, S.START); assert.equal(s.mats, 30);
  assert.equal(S.remove(s, 2, 2), false);
});

test('all ten planner locales cover the same instructions and zoning types', async () => {
  const { planning } = await imp('planning-text.js');
  assert.deepEqual(Object.keys(planning).sort(), [...LANGS].sort());
  for (const l of LANGS) for (const k of Object.keys(planning.en)) assert.ok(planning[l][k]?.trim(), l + ' ' + k);
});

test('school and university hospital keep the base service until opening, across saves', async () => {
  const S = await imp('sim.js');
  for (const type of ['school', 'clinic']) {
    let s = base(S);
    Object.assign(s, { lvl: 4, level: 16 });
    const id = S.key(5, 11);
    for (const [x, kind] of [type, 'home', 'well', 'solar'].entries())
      assert.equal(S.place(s, kind, 5 + x, 11), '');
    const field = type === 'school' ? 'seat' : 'bed', cap = S.wings[type].capacity;
    const db = storage({ amn_life_v1: 'unchanged' });
    let money = s.money, mats = s.mats;
    for (let stage = 0; stage < 3; stage++) {
      assert.equal(S.stats(s)[field], cap);
      if (stage === 2) {
        const required = type === 'school' ? 'park' : 'uni';
        assert.deepEqual(S.wingPlan(s, id).needs, [required]);
        assert.equal(S.advanceWing(s, id, stage), false);
        assert.equal(S.place(s, required, 9, 11), '');
        money -= S.price(s, required); mats -= S.MATS[required];
      }
      const q = S.wingPlan(s, id);
      assert.ok(S.advanceWing(s, id, stage));
      assert.equal(S.advanceWing(s, id, stage), false);
      assert.equal(s.money, money -= q.money);
      assert.equal(s.mats, mats -= q.mats);
      assert.ok(S.citySlot(db).save(s));
      s = S.citySlot(db).state;
      assert.equal(s.tiles[id].wing, stage + 1);
    }
    assert.equal(S.advanceWing(s, id, 3), false);
    assert.equal(S.stats(s)[field], 2 * cap);
    assert.equal(S.districtServices(s)[4][type], 2 * cap);
    assert.equal(S.count(s)[type], 1);
    assert.ok(S.remove(s, 5, 11));
    assert.equal(S.stats(s)[field], 0);
    assert.equal(S.wingPlan(s, id), null);
  }
});

test('project checks district utilities, access and budget again before charging', async () => {
  const S = await imp('sim.js'), s = base(S);
  Object.assign(s, { lvl: 3, level: 11 });
  const id = S.key(5, 11);
  for (const [t, i, j] of [['school',5,11], ['road',-1,12], ['well',-1,11], ['home',-1,13]])
    assert.equal(S.place(s, t, i, j), '');
  assert.deepEqual(S.wingPlan(s, id).needs, ['home']);
  assert.equal(S.place(s, 'home', 6, 11), '');
  assert.ok(S.advanceWing(s, id, 0));
  assert.deepEqual(S.wingPlan(s, id).needs, ['well', 'power']);
  assert.equal(S.place(s, 'well', 7, 11), '');
  assert.equal(S.place(s, 'solar', 8, 11), '');
  S.remove(s, 5, 12);
  assert.deepEqual(S.wingPlan(s, id).needs, ['road']);
  assert.equal(S.place(s, 'road', 5, 12), '');
  for (const k of ['money', 'mats']) {
    const prev = s[k]; s[k] = 0;
    const before = JSON.stringify(s);
    assert.equal(S.advanceWing(s, id, 1), false);
    assert.equal(JSON.stringify(s), before);
    s[k] = prev;
  }
  for (const bad of [0, 1.5, 4, '3', null]) {
    s.tiles[id].wing = bad;
    assert.equal(S.load(JSON.stringify(s), true), null);
  }
  delete s.tiles[id].wing;
  s.tiles[S.key(6, 11)].wing = 3;
  assert.equal(S.load(JSON.stringify(s), true), null);
});

test('each project has three named stages in every planner language', async () => {
  const { projects } = await imp('planning-text.js');
  assert.deepEqual(Object.keys(projects).sort(), [...LANGS].sort());
  for (const l of LANGS) {
    assert.equal(projects[l].stages.length, 3);
    for (const text of Object.values(projects[l]).flat()) assert.ok(text.trim());
  }
});

test('district figures keep neighbouring homes and expanded school places separate', async () => {
  const S = await imp('sim.js'), s = base(S);
  Object.assign(s, { lvl: 3, level: 11 });
  for (const x of [-1, 0]) {
    S.place(s, 'road', x, 12);
    S.place(s, 'home', x, 11);
    s.tiles[S.key(x, 11)].p = x === -1 ? 5 : 3;
  }
  assert.equal(S.place(s, 'school', 0, 13), '');
  s.tiles[S.key(0, 13)].wing = 3;
  const areas = S.districtServices(s);
  assert.deepEqual(areas[3], { residents: 5, school: 0, clinic: 0 });
  assert.deepEqual(areas[4], { residents: 3, school: 520, clinic: 0 });
});

test('local gaps track winter, completed sites and jobs without changing the save', async () => {
  const S = await imp('sim.js'), s = base(S);
  Object.assign(s, { lvl: 3, level: 11, month: 0 });
  for (let i = -4; i < 0; i++) {
    S.place(s, 'road', i, 12);
    S.place(s, 'home', i, 11);
    Object.assign(s.tiles[S.key(i, 11)], { l: 3, p: 35 });
  }
  const before = JSON.stringify(s);
  const gaps = () => Object.fromEntries(S.districtNeeds(s)[3].map(g => [g.kind, g.missing]));
  assert.deepEqual(gaps(), { water: 140, power: 140, jobs: 70, school: 140, clinic: 140 });
  assert.equal(S.districtNeeds(s)[3][0].units, 2);
  assert.equal(JSON.stringify(s), before);
  assert.equal(S.place(s, 'solar', -1, 13), '');
  assert.equal(gaps().power, undefined);
  s.month = 4;
  assert.equal(gaps().power, 70);
  S.place(s, 'well', -2, 13);
  S.place(s, 'work', -3, 13);
  S.place(s, 'school', -4, 13);
  assert.deepEqual(gaps(), { water: 10, power: 80, jobs: 38, clinic: 140 });
  assert.deepEqual(S.districtNeeds(s)[4], []);
  assert.equal(S.districtNeeds({ ...s, level: 1 })[3].length, 0);
  const { needs } = await imp('planning-text.js');
  assert.deepEqual(Object.keys(needs).sort(), [...LANGS].sort());
  for (const l of LANGS) for (const k of Object.keys(needs.en)) assert.ok(needs[l][k]?.trim());
});
