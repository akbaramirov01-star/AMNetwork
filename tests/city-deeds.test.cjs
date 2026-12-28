// Deeds done with the hands: the books of the home shelf in ten languages, their pages, the grip of the fingers, the trees a hero plants and how they grow.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../city'), LANG = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'], src = f => import('../city/src/' + f), read = f => fs.readFileSync(path.join(D, f), 'utf8');
const books = Object.fromEntries(LANG.map(l => [l, JSON.parse(read('data/books/' + l + '.json'))]));

test('every book stands in all ten languages with the same pages', async () => {
  const { BOOKS } = await src('books.js'), ids = Object.keys(BOOKS).sort(); assert.equal(ids.length, 10);
  for (const l of LANG) { assert.deepEqual(Object.keys(books[l]).sort(), ids, l); for (const id of ids) { const b = books[l][id]; assert.ok(b.t && b.s, l + id); assert.equal(b.p.length, books.en[id].p.length, l + id); assert.ok(b.p.length >= 5 && b.p.length <= 7); for (const p of b.p) { assert.match(p, /^# [^\n]+\n/); const n = l === 'zh' ? p.length / 1.7 : p.split(/\s+/).length; assert.ok(n > 38 && n < 110, l + ' ' + id + ' ' + n + ' words'); } } }
});
test('no language is a copy of another one, and forbidden words are absent', () => {
  for (const l of LANG) for (const id in books[l]) { const t = books[l][id].p.join(' '); if (l !== 'en') assert.notEqual(t, books.en[id].p.join(' ')); assert.ok(!/president|президент|رئيس الجمهورية|总统|sunni|shia|шиит|суннит|hanafi|ханафи/i.test(t), l + id); assert.ok(!/[<>{}]/.test(t), l + id); if (/ru|tj/.test(l)) assert.ok(!/[a-z]{3}/i.test(t), l + id); if (l === 'ar') assert.ok(!/[a-z]/i.test(t), id); }
  for (const id in books.tj) assert.match(books.tj[id].p.join(' '), /[ҳқғӯҷӣ]/);
});
test('a page counts only after it has lain open; marks of a foreign save are cleaned', async () => {
  const { Meter, SECONDS, cleanMarks } = await src('books.js'), m = new Meter(6); for (let i = 0; i < 10; i++) m.look(.1, [0, 1]); assert.equal(m.share, 0); for (let i = 0; i < SECONDS * 10 + 1; i++) m.look(.1, [0, 1]); assert.equal(m.read, 1); assert.ok(m.share < .2); assert.deepEqual(cleanMarks({ biz1: 4, evil: 3, sci2: 'x', kid1: 99 }), { biz1: 4, kid1: 9 });
  const L = await src('life.js'), s = L.create({ sex: 'm', at: 30, city: 'dushanbe', dream: 'doctor', seed: 5 }); s.books = { sto1: 6, __proto__: null }; assert.deepEqual(L.load(JSON.stringify(s)).books, { sto1: 6 });
});
test('knowledge grows with the share of the pages, nothing for nothing', async () => {
  const L = await src('life.js'), mk = () => L.create({ sex: 'f', at: 20, city: 'dushanbe', dream: 'doctor', seed: 9 }), a = mk(), b = mk(), k = a.know; L.act(a, 'read', 1); L.act(b, 'read', .5); assert.ok(a.know > b.know && b.know > k);
  const d = read('src/deeds.js'); assert.match(d, /if \(!\(part > 0\) \|\| L\.act/); assert.match(d, /if \(share > 0\)[^\n]*did\('read', share\)/);
});
test('a tree counts only when it stands in the earth', () => { const p = read('src/plant.js'), f = p.slice(p.indexOf('export async function plantTree'), p.indexOf('// remembered in metres')); assert.ok(f.indexOf('await film.play()') < f.indexOf('done = [')); assert.match(f, /if \(done\) life\.did\('tree'\)/); assert.equal((p.match(/did\('tree'\)/g) || []).length, 1); });
test('trees grow with the months, never shrink and end at their full height', async () => {
  const { TREES, grown, trunk } = await src('trees.js'); for (const k in TREES) { const T = TREES[k]; assert.equal(grown(k, 0), T.young); let h = 0; for (let m = 0; m < 1000; m += 7) { const q = grown(k, m); assert.ok(q >= h && q <= T.full + 1e-9, k); h = q; } assert.ok(Math.abs(h - T.full) < 1e-9); assert.ok(trunk(k, T.full) >= trunk(k, T.young)); assert.ok(grown(k, 12) - T.young < 2.2, k + ' in a year'); }
});
test('only what grows in a city is offered there, and every tree has a name and a picture', async () => {
  const { TREES, treesOf, landOf } = await src('trees.js'), { CITIES } = await import('../city/src/trees.js').then(() => ({ CITIES: ['dushanbe', 'khujand', 'samarkand', 'tashkent', 'almaty', 'kazan', 'moscow', 'istanbul', 'cairo', 'dubai', 'doha', 'marrakesh', 'jakarta', 'kualalumpur', 'xian', 'shanghai', 'london', 'paris', 'berlin', 'newyork', 'sarajevo', 'lahore', 'tokyo'] }));
  for (const c of CITIES) { const L = treesOf(c); assert.ok(L.length >= 3, c); for (const k of L) assert.ok(TREES[k], k); if (/moscow|kazan|berlin/.test(c)) assert.ok(!L.includes('palm') && !L.includes('cypress')); if (/dubai|doha|jakarta/.test(c)) assert.ok(L.includes('palm') && !L.includes('spruce')); } assert.equal(landOf('my_1', 3), 'wet'); assert.equal(landOf('my_1', -60), 'cold'); assert.equal(treesOf('dushanbe').length, 9);
  for (const k in TREES) assert.ok(fs.existsSync(path.join(D, 'tex/f/t_' + k + '.webp')), k); for (const l of LANG) { const t = JSON.parse(read('i18n/' + l + '.json')); for (const k in TREES) assert.ok(t['dd_t_' + k], l + k); for (const f of ['deeds', 'plant', 'reader', 'reading', 'in_read', 'books']) for (const [, k] of read('src/' + f + '.js').matchAll(/'(dd_[a-z0-9_]*[a-z0-9])'(?! \+)/g)) assert.ok(t[k], l + ' ' + k); for (const k of ['road', 'wall', 'tree']) assert.ok(t['dd_no_' + k]); }
});
test('one digs in earth, not in a road, a wall, water or beside another tree', async () => {
  const { spot, nearest } = await src('trees.js'), g = { code: (x, z) => x < -20 ? 3 : 4, soft: x => x < 10, wall: (x, z, r) => z + r > 20, thing: () => false, house: () => false, built: () => false, trees: () => [[0, 0, 2]] };
  assert.equal(spot(g, 5, 5, 'linden'), ''); assert.equal(spot(g, 9.7, 5, 'linden'), 'road'); assert.equal(spot(g, 5, 19.5, 'linden'), 'wall'); assert.equal(spot(g, -25, 0, 'linden'), 'water'); assert.equal(spot(g, .5, .5, 'rose'), 'tree'); assert.equal(spot(g, 5, 5, 'oak'), 'kind'); const q = nearest(g, 30, 0, 'linden'); assert.ok(q && spot(g, q[0], q[1], 'linden') === '');
});
test('trees in a save are checked like foreign data', async () => { const { cleanStuff, standing } = await src('trees.js'), L = cleanStuff([['t', 1, 2, 'linden', 100], ['t', 3, 4], ['b', 5, 6, 'linden', 3], ['t', 1, 1, '__proto__', 5], ['x', 1, 2], 'no', ['t', 'a', 1], ['t', 7, 8, 'rose', 1e9]]); assert.deepEqual(L, [['t', 1, 2, 'linden', 100], ['t', 3, 4], ['b', 5, 6], ['t', 1, 1], ['t', 7, 8, 'rose', 1200]]); assert.equal(standing(L, 160).length, 2); assert.ok(standing(L, 160)[0][3] > 1.5); assert.deepEqual(cleanStuff(null), []); });
test('fingers close round a shaft without going into it', async () => { const { bar, fit, gap, place, axes, OPEN, FIST } = await src('grasp.js'), t = bar([-.3, 0, 0], [.3, 0, 0], .016), q = axes([0, 1, 0], [0, 0, 1]), h = { p: [0, .0295, -.08], ...q, k: 1 }, a = fit(h, t, OPEN, FIST), to = place(h); let near = 0; for (let i = 0; i < 5; i++) { const d = gap(i, a[i], to, t, 1, i ? 0 : 1); assert.ok(d > -.004, i + ' ' + d); if (d < .004) near++; } assert.ok(near >= 4); });
