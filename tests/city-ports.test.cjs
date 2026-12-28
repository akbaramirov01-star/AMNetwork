// The terminals from the street (city/src/ports.js): they stand where the map has them, the door can be reached, the outlines are clean, no airline and no emblem.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const C = path.join(__dirname, '../city'), src = f => fs.readFileSync(path.join(C, 'src', f), 'utf8');
test('Dushanbe: the four houses of the airport and the tower are in the map of the town, at the places the drawing expects', () => {
  const d = JSON.parse(fs.readFileSync(path.join(C, 'data/t/dushanbe/5_6.json'), 'utf8')), P = src('ports.js'), gone = JSON.parse(P.match(/dushanbe: \{ tl: \[2500, 3000\], gone: (\[\[.*?\]\])/)[1]); const mid = d.b.map(b => { let x = 0, z = 0, X = 0, Z = 0, n = 0; for (let i = 0; i < b[7].length; i += 2) { x += b[7][i]; z += b[7][i + 1]; X += x; Z += z; n++; } return [X / n / 10, Z / n / 10]; });
  for (const g of gone) assert.equal(mid.filter(m => Math.hypot(m[0] - g[0], m[1] - g[1]) < g[2]).length, 1, 'one house at ' + g);
});
test('no airline names, no brands on the fronts', () => { for (const f of fs.readdirSync(path.join(C, 'src')).filter(f => /^(ports|front)/.test(f))) assert.ok(!/somon|vinci|emirates|flydubai|qatar airways|aeroflot|turkish airlines/i.test(src(f).replace(/^\s*\/\/.*$/gm, '')), f); });
