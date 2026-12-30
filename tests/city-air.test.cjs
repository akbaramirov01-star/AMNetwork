// The way through the airport (city/src/journey.js): texts in ten languages, every part can be left, the money and the promises of the way.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const C = path.join(__dirname, '../city'), src = f => fs.readFileSync(path.join(C, 'src', f), 'utf8'), LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'], T = Object.fromEntries(LANGS.map(l => [l, JSON.parse(fs.readFileSync(path.join(C, 'i18n', l + '.json'), 'utf8'))]));
const code = ['journey.js', 'in_hall.js', 'in_port.js', 'indoors.js', 'lifeui.js', 'luggage.js'].map(src).join('\n'), ph = s => (s.match(/\{\w\}/g) || []).sort().join();
test('texts of the airport: ten languages, the same places for names, nothing missing, nothing left over', () => {
  const keys = Object.keys(T.en).filter(k => k.startsWith('av_')); assert.ok(keys.length > 40);
  for (const k of keys) { assert.ok(new RegExp("['\"]" + k + "['\"]").test(code) || code.includes("T('" + k + "')"), 'not used: ' + k); for (const l of LANGS) { const v = T[l][k]; assert.ok(v && v.trim(), k + ' ' + l); assert.equal(ph(v), ph(T.en[k]), k + ' ' + l); assert.ok(!/president|президент|رئيس الجمهورية|cumhurbaşkan|总统|präsident/i.test(v), k + ' ' + l); } }
  for (const m of code.matchAll(/'(av_[a-z0-9]+)'/g)) assert.ok(T.en[m[1]], 'missing: ' + m[1]);
});
test('the dua of the journey stays until the traveller goes on, and comes from Quran.com', () => { const s = src('lifeui.js'); assert.match(s, /duaRead\(alive\)/); assert.match(s, /api\.quran\.com/); assert.ok(!/لِتَسْتَوُ|سُبْحَانَ الَّذِي سَخَّرَ|سُبْحَـٰنَ ٱلَّذِى/.test(code), 'no verse is written into the code'); });
test('one flight, one plane: the livery of the origin is taken to the landing', () => { const s = src('lifeui.js'); assert.match(s, /this\.field\(to, from, signal\)/); assert.match(s, /own: from, back: true/); });
