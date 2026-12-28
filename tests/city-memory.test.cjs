// The world remembers: growing trees, the album, people, five generations without a broken save or a runaway fortune.
const test = require('node:test'), assert = require('node:assert'), path = require('path');
const C = path.join(__dirname, '..', 'city', 'src'), get = async () => [await import(path.join(C, 'life.js')), await import(path.join(C, 'memory.js'))];
const hop = (L, s, y) => { s.m += y * 12; return s; };

test('a tree planted at eight is young at eleven and tall at thirty', async () => {
  const [L, M] = await get(), s = L.create({ at: 8, seed: 5 }); assert.strictEqual(M.plant(s, 'spruce', 10, 10), ''); assert.strictEqual(M.plant(s, 'spruce', 11, 10), 'close'); assert.strictEqual(M.plant(s, 'oak1', 50, 50), 'bad');
  const t = s.mem.t[0], a = M.size(s, t), b = M.size(hop(L, s, 3), t), c = M.size(hop(L, s, 19), t); assert.ok(a < .2 && b > a && b < .45 && c > .8 && c <= 1, [a, b, c].join());
});
test('people remember what the hero did, the freshest first', async () => {
  const [L, M] = await get(), s = L.create({ at: 20, seed: 5 }); M.note(s, 'help', 'rustam'); s.m++; M.note(s, 'talk', 'rustam'); M.note(s, 'talk', 'rustam'); M.note(s, 'talk', 'zuhra'); s.m += 2;
  assert.deepStrictEqual(M.recall(s, 'rustam'), [[2, 'talk', 2], [3, 'help', 1]]); assert.strictEqual(M.known(s, 'rustam'), 6); M.note(s, '<b>', 'x'); assert.strictEqual(s.mem.f.length, 3);
});
test('the album keeps every moment once in a life', async () => {
  const [L, M] = await get(), s = L.create({ at: 6, seed: 5 }); assert.strictEqual(M.moment(s, 'bike'), 1); assert.strictEqual(M.moment(s, 'bike'), 0); assert.strictEqual(M.moment(s, 'nothing'), 0); assert.strictEqual(M.moment(s, 'snow'), 2);
});
test('the grandchild finds the tree of the grandfather, still growing', async () => {
  const [L, M] = await get(), s = L.create({ at: 8, seed: 9 }); M.plant(s, 'chinar', 3, 4); hop(L, s, 20); s.kids = [s.m]; hop(L, s, 50); M.note(s, 'help', 'rustam'); for (let i = 0; i < 9; i++) M.note(s, 'help', 'rustam'); s.money = 1e6; s.biz = { k: 'shop', cap: 9e5, lvl: 5, last: 0 };
  const before = M.now(s), h = M.heirs(s); assert.strictEqual(h[0].own, false); const n = M.next(s, 0); assert.strictEqual(M.now(n), before, 'time of the family goes on'); assert.strictEqual(L.age(n), h[0].start); assert.strictEqual(n.gen, 1); assert.strictEqual(n.line.length, 1); assert.ok(M.size(n, n.mem.t[0]) > .95); assert.ok(M.known(n, 'rustam') > 0 && M.known(n, 'rustam') < M.known(s, 'rustam'));
  assert.ok(n.keep <= M.PART); n.m = 18 * 12; const g = M.grown(n); assert.deepStrictEqual(g.map(x => x[0]), ['keep', 'shop']); assert.ok(n.biz.cap <= L.BIZ.shop * 3); assert.deepStrictEqual(M.grown(n), []);
});
test('ten generations: no runaway fortune, numbers stay numbers, the save comes back the same', async () => {
  const [L, M] = await get(); let s = L.create({ at: 7, seed: 77 }); for (let g = 0; g < 10; g++) { for (let i = 0; i < 9; i++) M.plant(s, M.KINDS[i % 5], g * 40 + i * 4, i * 9); while (L.age(s) < 79) { L.tick(s); if (s.ev) L.decide(s, L.EV[s.ev.k].length - 1); M.grown(s); if (L.age(s) === 26 && !s.kids.length) s.kids.push(s.m); } s.money += 5e5;
    const c = M.load(JSON.parse(JSON.stringify(s)), {}); for (const k of ['w0', 'gen', 'keep', 'shot', 'line', 'mem']) assert.deepStrictEqual(c[k], s[k], k + ' of generation ' + g); s = M.next(s, 0); assert.ok(s.money + s.keep < 2e4, 'start of generation ' + (g + 1)); assert.ok(Number.isFinite(M.now(s))); }
  assert.strictEqual(s.line.length, 8); assert.ok(s.mem.t.length <= M.TREES);
});
test('a foreign save brings nothing bad in', async () => {
  const [, M] = await get(), s = M.load({ w0: 'x', gen: -5, line: [['f', 1, 2, '<img>', 1e99, 1], 7], shop: { k: 'casino', cap: 9 }, mem: { t: [['chinar', 1e9, NaN, -4, 99], ['bomb', 0, 0, 0]], f: [[1, 'a b', 'c', 1]], a: 'no', p: { '<x>': [1, 1], ok: [1e9, 1] } } }, {});
  assert.deepStrictEqual(s.mem, { t: [['chinar', 3e4, -3e4, 0, 20]], f: [], a: [], p: { ok: [100, 1] } }); assert.strictEqual(s.shop, null); assert.strictEqual(s.line[0][3], ''); assert.strictEqual(s.gen, 0);
});
