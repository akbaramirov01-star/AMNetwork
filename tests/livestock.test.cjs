const test = require('node:test'), a = require('node:assert'), L = require('../zakat/livestock.js');
const s = o => o.map(m => m.map(p => p.join('')).join('+')).join('|');
test('camels follow al-Bukhari 1454', () => {
  const T = { 4: '', 5: '1sheep', 9: '1sheep', 10: '2sheep', 24: '4sheep', 25: '1bm', 35: '1bm', 36: '1bl', 45: '1bl', 46: '1hq', 60: '1hq', 61: '1jd', 75: '1jd', 76: '2bl', 90: '2bl', 91: '2hq', 120: '2hq', 121: '3bl', 130: '2bl+1hq', 140: '1bl+2hq', 150: '3hq', 160: '4bl', 200: '4hq|5bl' };
  for (const n in T) a.equal(s(L.camels(+n)), T[n], n);
});
test('cattle follow at-Tirmidhi 622', () => {
  const T = { 29: '', 30: '1tb', 39: '1tb', 40: '1ms', 59: '1ms', 60: '2tb', 70: '1tb+1ms', 80: '2ms', 90: '3tb', 100: '2tb+1ms', 110: '1tb+2ms', 120: '3ms|4tb' };
  for (const n in T) a.equal(s(L.cows(+n)), T[n], n);
});
test('sheep follow al-Bukhari 1454', () => {
  const T = { 39: '', 40: '1sheep', 120: '1sheep', 121: '2sheep', 200: '2sheep', 201: '3sheep', 300: '3sheep', 399: '3sheep', 400: '4sheep', 500: '5sheep' };
  for (const n in T) a.equal(s(L.sheep(+n)), T[n], n);
});
test('every herd from the nisab up gets an answer, in ten languages', () => {
  a.equal(Object.keys(L.W).length, 10);
  for (const l in L.W) a.deepEqual(Object.keys(L.W[l]).sort(), Object.keys(L.W.en).sort(), l);
  for (let n = 5; n < 900; n++) { a.ok(L.camels(n).length, 'camels ' + n); if (n > 29) a.ok(L.cows(n).length, 'cows ' + n); }
});
