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
test('a city from the first version opens in the new one', async () => { const S = await imp('sim.js'), o = { v: 1, seed: 5, tiles: { '5_12': { t: 'road', r: 0, s: 1 }, '5_11': { t: 'school', r: 0, s: 1 } }, money: 700, fund: 90, trust: 66, pop: 40, needy: 1, month: 20, goal: 6, loan: 0, reqs: [], rid: 4, helped: 2, lvl: 1, rain: 0, tick: 20 }; const s = S.load(JSON.stringify(o)); assert.equal(s.v, 2); assert.equal(s.lvl, 3); assert.equal(s.money, 700); S.tick(s); assert.ok(isFinite(s.money) && isFinite(s.mats)); });
test('a broken save does not break the game', async () => { const S = await imp('sim.js'); assert.equal(S.load('{'), null); assert.equal(S.load('null'), null); assert.equal(S.load('{"v":1,"tiles":{},"money":"x"}'), null); const s = S.create(3); s.tiles['99_99'] = { t: 'home' }; s.tiles['2_2'] = { t: 'casino' }; assert.deepEqual(S.load(JSON.stringify(s)).tiles, {}); });
test('game texts exist in all languages with the same placeholders', () => { for (const g of ['city', 'games']) { const en = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n/en.json'), 'utf8')); for (const l of LANGS) { const d = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n', l + '.json'), 'utf8')); assert.deepEqual(Object.keys(d).sort(), Object.keys(en).sort(), g + l); for (const k in en) assert.deepEqual((d[k].match(/\{\w\}/g) || []).sort(), (en[k].match(/\{\w\}/g) || []).sort(), g + l + k); } } });
