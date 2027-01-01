const test = require('node:test'), a = require('node:assert'), S = require('../dua/sources.js');
test('one source line per dua, every book has a name in ten languages', () => {
  for (const c in S.LEN) a.equal(S.SRC[c].length, S.LEN[c], c);
  a.equal(Object.keys(S.N).length, 10);
  for (const l in S.N) a.equal(S.N[l].length, S.K.length, l);
  for (const c in S.SRC) S.SRC[c].forEach((s, i) => { for (const l in S.N) { const h = S.html(c, i, S.LEN[c], l); a.ok(!/undefined/.test(h), c + i + l); if (s) a.ok(h); } });
});
test('corrected numbers and a guard against a changed dataset', () => {
  a.match(S.html('daily-dua', 1, 38, 'ru'), /sunnah\.com\/bukhari:6324/);
  a.match(S.html('daily-dua', 29, 38, 'en'), /tirmidhi:3563/);
  a.match(S.html('daily-dua', 17, 38, 'en'), /abudawud:2600/);
  a.equal(S.html('daily-dua', 1, 39, 'ru'), '');
});
