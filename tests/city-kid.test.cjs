// The time of children in /city/: the card with the date of birth, the second question, the page of the parents, foreign data.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const C = path.join(__dirname, '..', 'city'), LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'];
const load = async () => { global.document ||= { getElementById: () => null, cookie: '' }; return (await import(pathToFileURL(path.join(C, 'src/kid.js')).href)).rules; }, at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
test('age on the day, before and after the birthday; the time follows from it', async () => {
  const R = await load(), now = at(2026, 12, 26); assert.equal(R.age([2014, 12, 26], now), 12); assert.equal(R.age([2014, 12, 27], now), 11); assert.equal(R.age([2008, 2, 29], now), 18);
  assert.equal(R.card([2016, 5, 1], now).lim, 30); assert.equal(R.card([2016, 5, 1], now).rest, 2); assert.equal(R.card([2018, 5, 1], now).rest, 3); assert.equal(R.card([2010, 5, 1], now).lim, 60); assert.equal(R.card([1990, 5, 1], now).lim, 0); assert.equal(R.card([1990, 5, 1], now).chk, 0); assert.equal(R.card([2010, 5, 1], now).chk, 1);
});
test('who made the date up answers the second question wrongly and gets the time of a young person', async () => {
  const R = await load(), now = at(2026, 12, 26); let d = R.card([1990, 5, 1], now); assert.equal(R.check(d, 36, now), true); assert.equal(d.lim, 0); d = R.card([1990, 5, 1], now); assert.equal(R.check(d, 37, now), true, 'one year of difference is forgiven'); d = R.card([1990, 5, 1], now); assert.equal(R.check(d, 11, now), false); assert.equal(d.lim, 30); d = R.card([1990, 5, 1], now); R.check(d, 25, now); assert.equal(d.lim, 60); assert.equal(d.chk, 1);
});
test('parents: with the code at once, without it from the next day', async () => {
  const R = await load(), now = at(2026, 12, 26, 20); let d = R.card([2016, 5, 1], now); R.plan(d, 0, 2, now, false); assert.equal(d.lim, 30); assert.equal(R.due(d, now + 36e5), false); assert.equal(d.lim, 30); assert.equal(R.due(d, at(2026, 12, 27, 0)), true); assert.equal(d.lim, 0); d = R.card([2016, 5, 1], now); d.lock = now + 5e6; R.plan(d, 0, 2, now, true); assert.equal(d.lim, 0); assert.equal(R.locked(d, now), 0);
});
test('two notices, then the end and the rest', async () => {
  const R = await load(); let now = at(2026, 12, 26, 9), d = R.card([2016, 5, 1], now), S = []; for (let i = 0; i < 1900; i++) { now += 1000; const r = R.add(d, 1, now); if (r) S.push([r, i + 1]); if (r === 'end') break; } assert.deepEqual(S.map(s => s[0]), ['one', 'two', 'end']); assert.equal(S[2][1], 1800); assert.ok(R.locked(d, now) > 7.1e6); assert.equal(R.locked(d, now + 2.01 * 36e5), 0);
});
test('foreign and old data', async () => {
  const R = await load(), now = at(2026, 12, 26); for (const t of ['', 'null', '[]', '{', '{"v":9}', '5', '"x"']) assert.equal(R.read(t, now), null); assert.equal(R.read('{"v":1,"who":"adult","lim":0,"rest":2,"used":0,"told":0,"last":0,"lock":0}', now), null, 'the old answer "grown-up" is asked anew'); const c = R.read('{"v":1,"who":"child","lim":30,"rest":3,"used":100,"told":0,"last":5,"lock":0}', now); assert.equal(c.lim, 30); assert.equal(c.rest, 3); assert.equal(c.used, 100);
  const x = R.read('{"v":2,"lim":"7","rest":9,"used":"a","lock":9e99,"b":["<b>",1,1],"code":"<img>","next":{"lim":5}}', now); assert.equal(x.lim, 30); assert.equal(x.used, 0); assert.ok(x.lock <= now + 3 * 36e5); assert.equal(x.b, undefined); assert.equal(x.code, undefined); assert.equal(x.next, undefined);
});
test('texts: every key of the code in ten languages; the player is not told what the date is for', () => {
  const src = fs.readFileSync(path.join(C, 'src/kid.js'), 'utf8'), K = [...new Set(src.match(/kd_\w+/g))]; for (const l of LANGS) { const T = JSON.parse(fs.readFileSync(path.join(C, 'i18n', l + '.json'), 'utf8')); for (const k of K) assert.ok(T[k]?.trim(), l + ' ' + k); for (const k of ['kd_card', 'kd_born', 'kd_here', 'kd_howold', 'kd_end', 'kd_end_d']) assert.doesNotMatch(T[k], /13|18|30|60/, l + ' ' + k); }
});
