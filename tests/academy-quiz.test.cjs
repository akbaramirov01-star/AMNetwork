const test = require('node:test'), a = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../academy/index.html'), 'utf8');
test('options are mixed: always pressing the same place does not pass an exam', () => {
  const src = html.match(/function mixed\(n\)\{[\s\S]*?\n\}/)[0];
  const mixed = new Function(src + ';return mixed')();
  const C = new Function(fs.readFileSync(path.join(__dirname, '../academy/curriculum.js'), 'utf8') + ';return CURRICULUM')();
  let passes = 0, tries = 0;
  for (const m of C.filter(m => m.exam)) for (let place = 0; place < 3; place++) for (let n = 0; n < 2000; n++) {
    const right = m.exam.filter(q => { const o = mixed(q.options.length); a.equal(new Set(o).size, q.options.length); return o[place] === q.correct; }).length;
    tries++; if (right / m.exam.length >= .85) passes++;
  }
  a.ok(passes / tries < .01, passes + ' of ' + tries);
  a.match(html, /mixed\(q\.options\.length\)\.map/);
});
