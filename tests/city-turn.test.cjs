const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../city', f), 'utf8');
test('the card that asks to turn the phone speaks all ten languages', () => {
  const W = new Function('return ' + read('src/turn.js').match(/const W = (\{[\s\S]*?\n\});/)[1])();
  assert.deepEqual(Object.keys(W).sort(), ['ar', 'de', 'en', 'fr', 'id', 'ms', 'ru', 'tj', 'tr', 'zh']);
  for (const k in W) { assert.equal(W[k].length, 4, k); assert.ok(W[k].every(x => x.trim().length > 3), k); }
});
test('the card is shown only upright on a touch telephone and can be put away', () => {
  assert.match(read('city.css'), /@media \(orientation:portrait\) and \(pointer:coarse\) and \(max-width:560px\)\{#lhud:not\(\[hidden\]\)~#turn:not\(\[hidden\]\)\{display:grid\}\}/);
  assert.match(read('src/turn.js'), /skip\(\) \{ this\.el\.hidden = true/);
});
