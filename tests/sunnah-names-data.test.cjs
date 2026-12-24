const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const j = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'];
const SECT = /(хариджит|шиит|суфи[йиз]|ханафи|шафии|маликит|ханбали|мазхаб|khariji|khawarij|shi'?ite|sufi|hanafi|shafi'?i|hanbali|madhhab)/i;
test('40 sunnahs are complete in every language', () => {
  const ids = j('sunnah/data/labels.json').ids; assert.equal(new Set(ids).size, 40);
  for (const l of LANGS) {
    const d = j(`sunnah/data/${l}.json`); assert.deepEqual(d.map(x => x.id), ids, l);
    for (const x of d) { assert.ok(x.label && x.ar && x.expl && x.src && x.grade && (l === 'ar' || x.text), l + ' ' + x.id); assert.ok(!SECT.test(JSON.stringify(x)), l + ' ' + x.id); if (!['en', 'ar'].includes(l)) assert.ok(!/\b(reported|the Messenger of Allah)\b/.test(x.text), 'English left: ' + l + ' ' + x.id); }
  }
});
test('every Name has verses or a hadith, and an explanation in every language', () => {
  const p = j('names/data/plus.json'); assert.equal(Object.keys(p.n).length, 99); assert.equal(p.x.length, 30);
  for (const l of LANGS) { const e = j(`names/data/enc-${l}.json`), h = j(`names/data/hadith-${l}.json`);
    for (const x of [...Object.values(p.n), ...p.x]) { if (x.t) assert.ok(e[x.t] && e[x.t].e.length > 5, l + ' ' + x.t); if (x.h) assert.ok(h[x.h], l + ' ' + x.h); (x.q || []).concat(x.d || []).forEach(k => assert.match(k, /^\d{1,3}:\d{1,3}$/)); } }
});
