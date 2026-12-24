const test = require('node:test'), assert = require('node:assert'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), imp = f => import(pathToFileURL(path.join(root, 'city/src', f)).href);
const LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'];
test('a small city grows, asks for help and pays Zakat', async () => {
  const S = await imp('sim.js'), s = S.create(42);
  assert.equal(S.place(s, 'home', 5, 5), 'road', 'nothing stands without a road');
  for (let i = 3; i < 11; i++) assert.equal(S.place(s, 'road', i, 12), '');
  for (const [t, i, j] of [['home', 4, 11], ['home', 5, 11], ['home', 6, 11], ['well', 7, 11], ['farm', 8, 11], ['market', 9, 11]]) assert.equal(S.place(s, t, i, j), '', t);
  while (S.goals(s)); assert.equal(s.goal, 3); s.money += 900; assert.equal(S.place(s, 'zakat', 4, 13), '');
  let year = 0; for (let m = 0; m < 14; m++) for (const e of S.tick(s)) if (e[0] === 'year') year = e[2];
  assert.ok(s.pop > 14, 'people moved in'); assert.ok(year > 0, 'Zakat reached the fund after a lunar year');
  const r = s.reqs.find(x => x.ok); assert.ok(r, 'a family asked for help'); const f = s.fund, tr = s.trust; assert.equal(S.answer(s, r.id, true), 'ok'); assert.equal(s.fund, f - r.n); assert.ok(s.trust > tr);
  s.reqs = [{ id: 99, k: 'f1', ok: 0, n: 50, age: 0 }]; assert.equal(S.answer(s, 99, true), 'bad'); s.reqs = [{ id: 98, k: 'f1', ok: 0, n: 50, age: 0 }]; assert.equal(S.answer(s, 98, false), 'right');
});
test('the loan is returned without any interest', async () => { const S = await imp('sim.js'), a = S.create(1), b = S.create(1); S.borrow(a); for (let i = 0; i < 40; i++) { S.tick(a); S.tick(b); } assert.equal(a.loan, 0); assert.equal(Math.round(a.money), Math.round(b.money)); });
test('a broken save does not break the game', async () => { const S = await imp('sim.js'); assert.equal(S.load('{'), null); assert.equal(S.load('null'), null); assert.equal(S.load('{"v":1,"tiles":{},"money":"x"}'), null); const s = S.create(3); s.tiles['99_99'] = { t: 'home' }; s.tiles['2_2'] = { t: 'casino' }; assert.deepEqual(S.load(JSON.stringify(s)).tiles, {}); });
test('game texts exist in all languages with the same placeholders', () => { for (const g of ['city', 'games']) { const en = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n/en.json'), 'utf8')); for (const l of LANGS) { const d = JSON.parse(fs.readFileSync(path.join(root, g, 'i18n', l + '.json'), 'utf8')); assert.deepEqual(Object.keys(d).sort(), Object.keys(en).sort(), g + l); for (const k in en) assert.deepEqual((d[k].match(/\{\w\}/g) || []).sort(), (en[k].match(/\{\w\}/g) || []).sort(), g + l + k); } } });
