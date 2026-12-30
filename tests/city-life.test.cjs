// «Live a life» mode of /city/: rules, economy without interest, safe saves, texts in ten languages, real cities.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const C = path.join(__dirname, '..', 'city'), LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'], js = f => JSON.parse(fs.readFileSync(path.join(C, f), 'utf8'));
const load = async () => ({ L: await import(path.join(C, 'src/life.js')), S: await import(path.join(C, 'src/styles.js')), O: await import(path.join(C, 'src/osm.js')) });
const T = Object.fromEntries(LANGS.map(l => [l, js('i18n/' + l + '.json')]));

function live(L, o, good = true) {
  const s = L.create({ seed: 42, ...o }); let n = 0; const D = (...k) => { for (const x of k) if (!L.can(s, x)) { if (L.ACT[x].quiz) L.exam(s, 3, 4); else if (L.ACT[x].drive) { L.act(s, x); L.drove(s, x, 420, 0); } else if (L.ACT[x].check) L.judge(s, L.caseOf(s), true); else L.act(s, x); } };
  while (!s.end && L.age(s) < 80 && n++ < 1000) {
    const g = L.stage(s), j = L.JOB[s.dream] ? s.dream : 'lawyer'; if (g === 1) D('letters'); if (g === 2) s.m % 2 ? D('exam', 'extra') : D('clean'); if (g === 3) { if (!s.stu && !s.dip.includes(j) && !L.mayLearn(s, j)) L.learn(s, j); D('exam', 'day'); }
    if (g === 4) { if (!s.job && L.take(s, j)) L.take(s, 'seller'); if (!L.mayWed(s) && s.money > 700) L.wed(s); if (s.home < 2 && s.money > 1600) L.buy(s, 'H', 2, true); if (!L.mayRun(s)) L.run(s); D('day', 'rest'); } if (g === 5) D('teach'); if (s.zak && good) L.payZakat(s);
    L.tick(s); if (s.ev) { const i = good ? 0 : L.EV[s.ev.k].length - 1; L.decide(s, L.fits(s, i) ? i : L.EV[s.ev.k].length - 1); }
    for (const k of ['money', 'bank', 'know', 'health', 'fam', 'trust', 'deeds']) assert.ok(Number.isFinite(s[k]), k + ' at ' + L.age(s)); assert.ok(s.money >= 0, 'never below zero');
  }
  return s;
}

test('a whole life can be lived: every dream, man and woman, careful and careless', async () => { const { L } = await load(); for (const d of L.DREAMS) for (const sex of ['m', 'f']) for (const good of [true, false]) { const s = live(L, { at: 4, dream: d, sex }, good); assert.ok(L.age(s) >= 79 || s.end, d); assert.ok(s.log.length > 3); } });
test('any age can be chosen at the start and has something to do', async () => { const { L } = await load(); for (let a = 4; a <= 60; a++) { const s = L.create({ at: a, dream: 'teacher', sex: 'f', seed: a }); assert.equal(L.age(s), a); assert.ok(L.tasks(s).length >= 2, 'tasks at ' + a); assert.ok(['home', 'park'].some(p => L.at(s, p).some(k => !L.can(s, k))), 'an action at ' + a); } });
test('no interest: savings do not grow, a loan returns exactly, the instalment price is fixed', async () => {
  const { L } = await load(), s = L.create({ at: 30, dream: 'teacher', seed: 5 }); s.money = 5000; assert.ok(!L.bank(s, 'put', 500)); const b = s.bank; for (let i = 0; i < 24; i++) { L.tick(s); if (s.ev) L.decide(s, 0); } assert.equal(s.bank, b, 'the account never pays interest');
  const q = L.create({ at: 30, dream: 'teacher', seed: 6 }); const m0 = q.money; L.bank(q, 'qard', L.QARD); assert.equal(q.money - m0, L.QARD); assert.equal(q.qard.left, L.QARD, 'exactly the borrowed sum'); let paid = 0, n = 0; q.money = 1e5; while (q.qard && n++ < 200) { const l = q.qard.left; L.tick(q); if (q.ev) L.decide(q, 0); paid += l - (q.qard ? q.qard.left : 0); } assert.equal(Math.round(paid), L.QARD);
  for (const [k, i] of [['H', 2], ['H', 3], ['V', 3]]) { const x = L.instal(k, i), y = L.instal(k, i); assert.deepEqual(x, y); assert.ok(x.left > 0 && x.pay > 0); }
});
test('Zakat: 2.5 % after a year above the nisab, nothing below it', async () => { const { L } = await load(); const s = L.create({ at: 40, dream: 'farmer', seed: 9 }); s.job = ''; s.money = 100; for (let i = 0; i < 26; i++) { L.tick(s); if (s.ev) L.decide(s, 0); s.money = 100; s.bank = 0; s.share = 0; } assert.equal(s.zak, 0); const r = L.create({ at: 40, dream: 'farmer', seed: 9 }); let due = 0; for (let i = 0; i < 26 && !due; i++) { r.money = 20000; L.tick(r); if (r.ev) L.decide(r, 0); due = r.zak; } assert.ok(due > 0 && due <= L.wealth(r) * .027, 'about 2.5 %: ' + due); });
test('a save changed by hand cannot break the game or bring code into the page', async () => {
  const { L } = await load(), s = L.create({ at: 25, dream: 'coder', seed: 3 }), bad = JSON.parse(JSON.stringify(s)), X = '<img src=x onerror=alert(1)>';
  Object.assign(bad, { money: 1e99, know: 'abc', trust: -50, job: X, dream: X, city: '../../x', stu: { k: X, left: 1e9 }, biz: { k: '__proto__' }, kids: [X, 5, 1e9], evs: [X], ev: { k: X, a: X }, log: [[1, X, X], [300, 'ms_18', ''], X], inst: [{ k: X, left: 1, pay: 1 }], plan: { work: 99, study: 99 }, cnt: { [X]: 5 }, seen: { [X]: [1], dushanbe: [1, X, 1, -5, 2] }, dip: [X, 'coder'], home: 44, extra: X });
  const r = L.load(JSON.stringify(bad)); assert.ok(r); assert.ok(!JSON.stringify(r).includes('<')); assert.ok(r.money <= 1e7 && r.know >= 0 && r.trust >= 5 && r.home <= 3); assert.equal(r.job, ''); assert.deepEqual(r.dip, ['coder']); assert.deepEqual(r.seen, { dushanbe: [1, 2] }); assert.ok(L.free(r) >= 0); for (let i = 0; i < 40; i++) { L.tick(r); if (r.ev) L.decide(r, 0); }
  for (const t of ['', 'null', '[]', '{', '{"v":1}', '{"v":1,"m":-5}', '7']) assert.equal(L.load(t), null, t); const ok = L.load(JSON.stringify(s)); assert.equal(ok.money, s.money); assert.equal(ok.m, s.m); assert.equal(ok.dream, s.dream);
});
test('texts: every key in ten languages, the same placeholders, no brands or airlines', async () => {
  const { L } = await load(), K = Object.keys(T.en), ph = x => (x.match(/\{\w\}/g) || []).sort().join(); for (const l of LANGS) { assert.deepEqual(Object.keys(T[l]).sort(), [...K].sort(), l); for (const k of K) { assert.ok(String(T[l][k]).trim(), l + ' ' + k); assert.equal(ph(T[l][k]), ph(T.en[k]), l + ' ' + k); } }
  const need = [...L.DREAMS.map(d => 'J_' + d), ...Object.keys(L.JOB).map(k => 'J_' + k), ...Object.keys(L.ACT).map(k => 'x_' + k), ...Object.keys(L.BIZ).map(k => 'B_' + k), ...Object.keys(L.EV).flatMap(k => [k, ...L.EV[k].map((_, i) => k + 'abc'[i])]), ...['H1', 'H2', 'H3', 'V1', 'V2', 'V3', 'V4', 'V5', 'of1', 'of2', 'of3', 'S1', 'S2', 'S3', 'S4', 'S5'], ...['home', 'kinder', 'school', 'uni', 'work', 'market', 'bank', 'mosque', 'zakat', 'clinic', 'park', 'hall', 'air'].map(k => 'pl_' + k)]; for (const k of need) assert.ok(T.en[k], 'text ' + k);
  const src = fs.readFileSync(path.join(C, 'src/lifeui.js'), 'utf8'); for (const m of src.matchAll(/this\.[tT]\('(\w+)'[,)]/g)) assert.ok(T.en[m[1]], 'used in the screens: ' + m[1]);
  const brand = /\b(BYD|Toyota|Mercedes|Opel|Hyundai|Tesla|Lada|Chevrolet|Volkswagen|Audi|BMW|Jura|Yandex|Uber|Somon Air|Aeroflot|Emirates|Lufthansa)\b/i; for (const l of LANGS) for (const k of K) if (!/^C_/.test(k)) assert.ok(!brand.test(T[l][k]), l + ' ' + k + ' ' + T[l][k]);
});
test('23 real cities: map, look, card and a real airport nearby', async () => {
  const { S, O } = await load(), src = fs.readFileSync(path.join(C, 'src/lifeui.js'), 'utf8'), ids = eval(/export const CITIES = (\[[^\]]+\])/.exec(src)[1]), air = js('data/airports.json'), M = fs.readdirSync(path.join(C, 'm')), tex = js('tex/f/info.json'), seen = new Set(); assert.ok(ids.length >= 23);
  for (const id of ids) {
    const d = js('data/' + id + '.json'), st = S.style(id), a = air[id]; assert.ok(d.b.length > 200 && d.w.length > 100, id + ' map'); assert.ok(fs.existsSync(path.join(C, 'data/map', id + '.webp')), id + ' card'); assert.ok(a && /^[A-Z]{3}$/.test(a.iata) && !seen.has(a.iata), id); seen.add(a.iata); for (const l of LANGS) { assert.ok(a.n[l === 'tj' ? 'tg' : l], id + ' ' + l); assert.ok(T[l]['C_' + id], id + ' name ' + l); }
    const f = js('data/air/' + id + '.json'); assert.ok(f.rw.length && f.tw.length && f.tm.length, id + ' airport layout'); assert.ok(f.rw.some(r => /^\d\d[LRC]?\/\d\d[LRC]?$/.test(r[1])), id + ' runway numbers'); const km = Math.hypot((a.g[0] - d.lat) * 111, (a.g[1] - d.lon) * 111 * Math.cos(d.lat * Math.PI / 180)); assert.ok(km < 60, id + ' airport is ' + km.toFixed() + ' km away'); for (const f of [...st.a, ...st.o, ...st.p, ...[].concat(st.h), ...st.t, st.s, st.m]) assert.ok(tex[f], id + ' facade ' + f); for (const c of [...st.cars, ...st.taxi.m, ...(st.taxi.alt?.m || []), st.bus.m]) assert.ok(M.includes(c + '.glb') && M.includes(c + '.lod.glb'), id + ' ' + c); for (const p of st.ppl) assert.ok(M.includes('p_' + p + '.glb'), id + ' ' + p);
    for (const b of d.b.slice(0, 400)) { assert.ok(b[0] >= 0 && b[0] <= 9 && b[1] >= 0 && b[1] < 9000); const r = O.undm(b[7]); assert.ok(r.length >= 3 && r.every(p => Math.abs(p[0]) < d.r * 3 && Math.abs(p[1]) < d.r * 3), id); }
  }
});
test('a city found by the player is only numbers and names', async () => { const { O, S } = await load(), X = '<b>x</b>', el = [{ type: 'way', id: 1, tags: { building: 'yes', name: X, height: '9e9', 'building:levels': X, 'building:colour': 'javascript:1' }, geometry: [[0, 0], [0, .0003], [.0003, .0003], [.0003, 0], [0, 0]].map(p => ({ lat: 51 + p[0], lon: 7 + p[1] })) }, { type: 'way', id: 2, tags: { highway: 'residential', name: X, width: '-5' }, geometry: [[0, 0], [.002, .002]].map(p => ({ lat: 51 + p[0], lon: 7 + p[1] })) }]; const d = O.parse({ elements: el }, 51, 7, 560); assert.ok(d.b.length === 1 && d.w.length === 1); assert.ok(d.b[0].every(v => typeof v === 'number' || Array.isArray(v))); assert.ok(d.b[0][1] <= 9000, 'height ' + d.b[0][1]); for (const [a, b] of [[38.5, 68.8], [51, 7], [-6, 106], [35, 139], [64, -21], [-33, 151], [0, 0], [90, 180]]) assert.ok(S.CITY[S.region(a, b)]); });
test('sacred places are never a playground, and a found city never flies a wrong flag', async () => { const { S } = await load(); for (const [a, b] of [[21.4225, 39.8262], [21.39, 39.86], [24.4672, 39.6111], [24.52, 39.57], [31.778, 35.2354], [NaN, 39]]) assert.ok(S.holy(a, b), a + ',' + b); for (const [a, b] of [[21.5433, 39.1728], [39.7675, 64.4231], [38.57, 68.78], [32.08, 34.78]]) assert.ok(!S.holy(a, b), a + ',' + b); assert.equal(S.region(39.77, 64.42, 'uz'), 'samarkand'); assert.equal(S.region(38.57, 68.78, 'tj'), 'dushanbe'); assert.ok(S.CITY[S.region(48.2, 16.37, 'at')]); for (const f of S.FLAGS) assert.ok(fs.existsSync(path.join(C, 'tex/f/flag_' + f + '.webp')), f); for (const id in S.CITY) { const s = S.style(id); assert.ok(S.FLAGS.includes(s.fl), id + ' flag'); } });

test('v1 reload keeps the owned model, paint and outstanding instalments across cities', async () => {
  const { L } = await load();
  for (let i = 1; i < L.CAR.length; i++) {
    const s = L.create({ at: 26, city: 'dushanbe', seed: 137 });
    s.money = 90000;
    assert.equal(L.buy(s, 'H', 2, true), '');
    assert.equal(L.buy(s, 'V', i, true), '');
    s.paint = i;
    const r = L.load(JSON.stringify(s));
    assert.equal(r.car, i);
    assert.deepEqual(r.inst, s.inst);
    r.city = 'dubai';
    const back = L.load(JSON.stringify(r));
    assert.equal(back.home, 2);
    assert.equal(back.car, i);
    assert.equal(back.paint, i);
    assert.equal(back.money, s.money);
    assert.deepEqual(back.inst, s.inst);
  }
});
