// The phone of the hero in /city/ ("Live a life"): templates in ten languages, small steps, no repeats, money, prayer marks as on the site.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, '..'), C = path.join(ROOT, 'city'), LANGS = ['en', 'ru', 'tj', 'ar', 'id', 'tr', 'zh', 'ms', 'fr', 'de'], src = f => import(pathToFileURL(path.join(C, 'src', f)).href), T = (() => { const o = {}; for (const l of LANGS) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(C, 'i18n', l + '.json'), 'utf8')))) if (/^ph_(?!ai$)/.test(k)) (o[k] ||= {})[l] = v; return o; })(), CL = JSON.parse(fs.readFileSync(path.join(C, 'data', 'climate.json'), 'utf8')).c.dushanbe;
const life = async (o = {}) => { const [R, L, D] = await Promise.all(['phone-rules.js', 'life.js', 'day.js'].map(src)), s = D.begin(L.create({ at: 30, seed: 11, dream: 'engineer', ...o })); s.ph = R.fresh(s); return { R, L, D, s }; };
const ctx = (D, s, k = 0) => { const q = { ...s, days: s.days + k }, w = D.weather(q, CL), l = D.leaves(q, CL); return { temp: w.temp, today: w.today, snow: w.snow, cover: D.cover(q, CL), bloom: l.bloom, off: D.off(q, 'tj'), duty: !!s.job && !D.off(s, 'tj') && !s.did.work }; };

test('every template has a text, two or three answers and a reaction in ten languages', async () => {
  const { R } = await life(), has = k => { assert.ok(T[k], 'no text ' + k); for (const l of LANGS) assert.ok((T[k][l] || '').trim(), k + ' ' + l); }; const M = Object.entries(R.MSG); assert.ok(M.length >= 40, 'messages ' + M.length); assert.ok(Object.keys(R.FEED).length >= 36, 'posts ' + Object.keys(R.FEED).length);
  for (const [k, m] of M) { has('ph_m_' + k); assert.ok(m[5].length >= 2 && m[5].length <= 3, k); m[5].forEach((a, i) => { has('ph_m_' + k + '_' + 'abc'[i]); assert.ok(Math.abs(a[0]) + Math.abs(a[1]) <= 1.5, k); if (a[3]) assert.ok(a[3] === 'learn' || R.PLACES.includes(a[3]), k + a[3]); }); } for (const r of R.REPLY) has('ph_r_' + r); for (const k in R.FEED) has('ph_f_' + k);
  for (const k in R.KIND) { has('ph_k_' + k); for (const v of 'abc') has('ph_p_' + k + '_' + v); if (k !== 'ask') for (const v of ['', '_a', '_b']) has('ph_q_' + k + v); } for (const f of R.FAULT) has('ph_c_no_' + f); for (let i = 1; i <= 8; i++) has('ph_c_ok' + i); for (let i = 1; i <= R.NAMES; i++) { has('ph_nm' + i); has('ph_nf' + i); } for (const g of R.GOALS) has('ph_g_' + g); for (const l of Object.values(T)) assert.deepStrictEqual(Object.keys(l), LANGS);
});
test('no text is left without its value, and only allowed words are used', async () => {
  const OK = { ph_m_born: 'n', ph_m_lend: 'n', ph_m_back: 'n', ph_m_dream: 'j', ph_m_cuz: 'c', ph_m_cuz_a: 't' }; for (const [k, o] of Object.entries(T)) for (const l of LANGS) { const v = [...new Set((o[l].match(/\{(\w+)\}/g) || []).map(x => x[1]))].sort().join(); if (/^ph_[mrcq]_/.test(k)) assert.strictEqual(v, OK[k] || '', k + ' ' + l); if (/^ph_p_/.test(k)) assert.strictEqual(v, /_place_/.test(k) ? 'p' : '', k); if (/^ph_f_/.test(k)) assert.strictEqual(v, '', k); assert.ok(!/undefined|null|NaN|TODO/.test(o[l]), k + l); }
  const all = LANGS.map(l => Object.values(T).map(o => o[l]).join('\n')).join('\n'); assert.ok(!/presiden|президент|رئيس|başkan|cumhurbaşkan|总统|主席|präsident|président/i.test(all)); assert.ok(!/sunni|shia|шиит|суннит|ҳанаф|ханаф|hanafi|shafi|maliki|hanbal|salaf|سني|شيعي|حنفي|شافعي|逊尼|什叶/i.test(all)); assert.ok(!/instagram|facebook|telegram|whatsapp|tiktok|youtube|iphone|android|samsung|google|yandex|\buber\b/i.test(all)); assert.ok(!/\p{Extended_Pictographic}/u.test(all), 'no emoji');
});
test('a message a morning and one in the evening at most, none at night, none twice in thirty days', async () => {
  for (const o of [{}, { at: 9, sex: 'f' }, { at: 45, sex: 'f', dream: 'teacher' }, { at: 62 }, { at: 7 }]) { const { R, D, s } = await life(o); if (o.at === 45) { s.wed = s.m - 200; s.kids = [s.m - 96, s.m - 150]; } const at = {}; let n = 0, last = -1, day = 0; for (let h = 0; h < 24 * 150; h++) { D.pass(s, 1, s.t > 22 || s.t < 6 ? 'sleep' : ''); s.food = 70; s.rest = 70; const m = R.mail(s, ctx(D, s)); if (s.days !== last) { last = s.days; day = 0; } if (!m) continue; assert.ok(s.t >= 7 && s.t < 22, 'at night ' + s.t); if (R.MSG[m.k][3]) { day++; assert.ok(day <= R.PER_DAY); assert.ok(at[m.k] === undefined || s.days - at[m.k] >= 30, m.k + ' again'); at[m.k] = s.days; } n++; R.answer(s, m, n % 2); assert.ok(s.ph.box.length <= R.KEEP); } assert.ok(n > 25, 'too quiet: ' + n); assert.ok(JSON.stringify(s.ph).length < 9000); } const { R, D, s } = await life({ at: 5 }); for (let h = 0; h < 200; h++) { D.pass(s, 1); assert.strictEqual(R.mail(s, ctx(D, s)), null, 'small children have no phone'); }
});
test('answers change family and trust a little: never more than 1.5 a day, and worship is never paid', async () => {
  const { R, s } = await life(); s.fam = s.trust = 40; for (const k in R.MSG) { const m = { k, w: 'mom', d: s.days, t: 9, a: -1, r: 0, v: 0 }; R.answer(s, m, 0); assert.strictEqual(R.answer(s, m, 1), null, 'only one answer'); } assert.ok(s.fam + s.trust - 80 <= 1.5 + 1e-9, 'gain ' + (s.fam + s.trust - 80)); for (let i = 0; i < 40; i++) R.give(s, -.5, -.5); assert.ok(s.fam + s.trust >= 80 - 1e-9); assert.deepStrictEqual(R.MSG.jumua[5].map(a => a[0] + a[1]), [0, 0]); const f = s.fam; s.days++; R.newDay(s); R.answer(s, { k: 'jumua', w: 'dad', a: -1 }, 0); assert.strictEqual(s.fam, f);
});
test('everybody in the phone book has an own name, children keep theirs', async () => {
  const { R } = await life(); for (let k = 0; k < 40; k++) { const { s } = await life({ at: 24 + k, sex: k % 2 ? 'm' : 'f', seed: 1000 + k * 97 }); s.wed = s.m - 200; s.taught = 1; s.kids = [s.m - 170, s.m - 120, s.m - 80, s.m - 10]; const P = R.people(s), N = ['pal1', 'pal2', 'mate', 'neigh', 'cuz', 'pupil', 'c0', 'c1', 'c2', 'c3'].filter(w => P[w]).map(w => (P[w].m === false ? 'f' : 'm') + P[w].n); assert.strictEqual(new Set(N).size, N.length, N.join()); assert.ok(P.kid && P.big); const b = [P.c0.m, P.c0.n]; s.m += 60; const Q = R.people(s); assert.deepStrictEqual([Q.c0.m, Q.c0.n], b); }
});
test('a life that is continued: the calendar goes back, the past of the phone goes with it', async () => {
  const { R, D, L, s } = await life({ at: 30 }); D.pass(s, 24 * 12 + 5); R.newDay(s); const day = s.days; s.ph.steps = 4870; s.ph.box = [{ k: 'rain', w: 'mom', d: day - 5, t: 8, a: 0, r: 1, v: 0 }, { k: 'ball', w: 'pal1', d: day, t: 13, a: -1, r: 1, v: 0 }]; s.ph.last = { rain: day - 5, ball: day }; s.ph.lend = { n: 40, d: day + 10, w: 'pal1' }; s.ph.pr = { k: 'home', d: day, w: 'mom' }; s.ph.nb.ok = 1; s.ph.nb.posts = [{ i: 1, k: 'recipe', v: 0, d: day, t: 12, g: 5, l: 3, f: '', s: 0, a: -1, p: '', w: 'sun' }]; s.ph.nb.help = day;
  const txt = JSON.stringify(s), b = R.restore(L.load(txt), txt); D.begin(b); R.newDay(b); const p = b.ph, now = b.days, ago = [p.box[0].d, p.box[1].d, p.nb.posts[0].d, p.last.rain, p.last.ball, p.nb.help].map(d => now - d); if (now === day) return; // the day is kept by the save itself: nothing to move
  assert.deepStrictEqual(ago, [6, 1, 1, 6, 1, 1]); assert.strictEqual(p.lend.d - now, 9); assert.strictEqual(p.pr, null); assert.strictEqual(p.steps, 0); assert.strictEqual(p.week.at(-1), 4870); assert.strictEqual(R.newDay(b), false, 'only once'); const c = R.mail(b, ctx(D, b)); assert.ok(!c || !['broke', 'asleep'].includes(c.k), 'no reproach');
});
test('a word is kept or forgotten, a loan comes back in time, a swindler gets nothing twice', async () => {
  const { R, D, s } = await life(); s.t = 12; const c = ctx(D, s); let o = R.answer(s, { k: 'far', w: 'mom', d: s.days, t: 12, a: -1 }, 0); assert.strictEqual(o.go, 'home'); assert.ok(s.ph.pr); assert.strictEqual(R.near(s, 'market'), null); assert.strictEqual(R.near(s, 'home').k, 'kept'); assert.strictEqual(s.ph.pr, null); R.answer(s, { k: 'tower', w: 'c0', d: s.days, t: 12, a: -1 }, 0); s.days++; assert.strictEqual(R.mail(s, c).k, 'asleep');
  o = R.answer(s, { k: 'lend', w: 'pal2', d: s.days, t: 12, a: -1, v: 50 }, 0); assert.strictEqual(o.pay, -50); s.days += 9; assert.notStrictEqual(R.mail(s, c)?.k, 'back'); s.days += 1; const b = R.mail(s, c); assert.strictEqual(b.k, 'back'); assert.strictEqual(b.v, 50); s.money = 20; assert.strictEqual(R.answer(s, { k: 'scam', w: 'unk', a: -1 }, 2).pay, -20);
});
test('the end of every month is remembered, 24 numbers at most; the axis of the chart is clean', async () => {
  const { R, L, s } = await life(); assert.strictEqual(R.record(s), false); for (let i = 0; i < 40; i++) { L.tick(s); assert.ok(R.record(s)); assert.ok(!R.record(s)); } assert.strictEqual(s.ph.money.length, 24); assert.strictEqual(s.ph.money[23], R.total(s)); for (const v of [0, 7, 99, 100, 1234, 26540, 999999]) { const a = R.axis(v); assert.ok(a[0] === 0 && a.length >= 3 && a.length <= 5 && a[a.length - 1] >= v, v + ' ' + a); const d = a[1]; a.forEach((x, i) => assert.ok(Math.abs(x - d * i) < 1e-6)); }
});
test('the jar only marks money of the account: nothing is made or lost, Zakat counts it', async () => {
  const { R, L, s } = await life(); s.money = 900; s.bank = 100; const all = R.total(s), w = L.wealth(s); assert.strictEqual(R.jar(s, 50), 'none'); assert.ok(R.aim(s, 'hajj')); assert.ok(!R.aim(s, 'gold')); assert.strictEqual(R.jar(s, 500), ''); assert.strictEqual(s.ph.jar.n, 500); assert.strictEqual(s.bank, 600); assert.strictEqual(R.total(s), all); assert.strictEqual(L.wealth(s), w); assert.strictEqual(R.jar(s, -200), ''); assert.strictEqual(s.ph.jar.n, 300); assert.strictEqual(s.money, 600); s.bank = 120; assert.strictEqual(R.jarOf(s).n, 120); for (let i = 0; i < 12; i++) L.tick(s); assert.ok(s.ph.jar.n <= 300, 'no interest'); for (const g of R.GOALS) assert.ok(R.goal(g) > 100);
});
test('prayer marks have the same key and form as on the pages of the site', async () => {
  const { R } = await life(), pt = fs.readFileSync(path.join(ROOT, 'prayer-times', 'index.html'), 'utf8'), td = fs.readFileSync(path.join(ROOT, 'today', 'index.html'), 'utf8'); const box = vm.createContext({}); vm.runInContext('const pad2 = n => String(n).padStart(2, "0");' + /function dateKeyFor\(d\)\{[\s\S]*?\n\}/.exec(pt)[0] + /const dayKey = .*;/.exec(td)[0] + /const trackKey = .*;/.exec(td)[0] + 'this.a = dateKeyFor; this.b = trackKey;', box);
  for (const d of [new Date(2026, 0, 5), new Date(2026, 11, 25, 23, 59), new Date(2027, 8, 30)]) { assert.strictEqual(R.prayKey(d), box.a(d)); assert.strictEqual(R.prayKey(d), box.b(d)); } assert.ok(pt.includes("const TRACKED_PRAYERS = ['" + R.PRAY.join("', '") + "'];")); let x = R.pray('', 'fajr'); assert.deepStrictEqual(JSON.parse(x), { fajr: true }); x = R.pray('{"fajr":true,"note":1}', 'asr'); assert.deepStrictEqual(JSON.parse(x), { fajr: true, note: 1, asr: true }); assert.strictEqual(JSON.parse(R.pray(x, 'asr')).asr, false); assert.strictEqual(R.pray('broken', 'x'), '{}'); const d = new Date(2026, 11, 25); assert.strictEqual(R.times(JSON.stringify({ day: '2026-12-25', t: { Fajr: '6:01 (+05)', Dhuhr: '12:20', Asr: '15:05', Maghrib: '17:02', Isha: '18:30' } }), d).fajr, '06:01'); assert.strictEqual(R.times('{"day":"2026-12-24","t":{}}', d), null);
  for (const p of R.PAGES) { assert.ok(fs.existsSync(path.join(ROOT, p, 'index.html')), p); assert.ok(R.inside('/' + p + '/')); assert.ok(!/amn-guard/.test(fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8')), p + ' refuses to be framed'); } for (const p of ['/cabinet/', '/chat/', '/city/', '/games/', '/status/']) assert.ok(!R.inside(p), p);
});
test('neighbours: honest posts bring people slowly, faults and haste drive them away', async () => {
  const { R, s } = await life({ at: 25, dream: 'doctor' }); s.did = { work: 1 }; s.job ||= 'doctor'; s.t = 12; const n = s.ph.nb, f0 = n.f; const p = R.publish(s, 'work', 0, '', 'sun'); assert.ok(p.g > 0 && p.g < 14 && !p.f); assert.strictEqual(R.settle(s).length, 0); assert.strictEqual(R.echo(s, p).c.length, 0); s.t += .5; assert.strictEqual(R.settle(s).length, 1); assert.strictEqual(R.settle(s).length, 0, 'once'); assert.strictEqual(n.f, f0 + p.g); assert.strictEqual(R.echo(s, p).c.length, 2); assert.strictEqual(R.echo(s, p).q.k, 'work'); assert.strictEqual(R.waiting(s), 1); assert.ok(R.reply(s, p, 0) > 0); assert.strictEqual(R.reply(s, p, 0), 0); assert.strictEqual(R.waiting(s), 0);
  for (const [k, v, f] of [['work', 2, 'boast'], ['place', 2, 'people'], ['ask', 2, 'rumour']]) { s.days++; R.newDay(s); const q = R.publish(s, k, v); assert.strictEqual(q.f, f); assert.ok(q.g < 0); } s.days++; R.newDay(s); s.did = {}; assert.strictEqual(R.publish(s, 'sport', 0).f, 'false'); s.ph.steps = 7000; assert.strictEqual(R.publish(s, 'sport', 1).f, ''); R.publish(s, 'recipe', 0); const m = R.publish(s, 'recipe', 1); assert.strictEqual(m.f, 'many'); assert.ok(m.g < 0); for (let i = 0; i < 60; i++) R.publish(s, 'ask', 0); assert.ok(n.posts.length <= R.POSTS); assert.strictEqual(R.publish(s, 'dance', 0), null);
  assert.strictEqual(R.offer(s), false, 'too few followers'); n.f = 1200; n.posts[0].f = ''; assert.ok(R.offer(s)); assert.ok(!R.offer(s)); const w = R.deal(s, 0); assert.ok(w.pay >= 25 && w.pay <= 60); assert.strictEqual(R.offer(s), false, 'not again so soon'); s.days += 25; R.newDay(s); assert.ok(R.offer(s)); const f = n.f; assert.strictEqual(R.deal(s, 2).pay, 0); assert.ok(n.f < f, 'praise for money costs trust');
});
test('honest posts reach a thousand followers only after weeks', async () => { const { R, s } = await life(); let d = 0; while (s.ph.nb.f < 1000 && d < 400) { d++; s.days++; s.t = 12; R.newDay(s); s.did = { work: 1 }; for (const k of ['work', 'place']) R.publish(s, k, 0); s.t = 18; R.settle(s); } assert.ok(d > 14 && d < 120, 'days ' + d); });
test('the street: the same day shows the same posts, nothing from the future, snow only in winter', async () => {
  const { R, D, s } = await life(); const now = k => ctx(D, s, k); let all = new Set(); for (let i = 0; i < 200; i++) { D.pass(s, 7); const a = R.feed(s, now), b = R.feed(s, now); assert.deepStrictEqual(a, b); for (const p of a) { all.add(p.id); assert.ok(p.d < s.days || p.t <= s.t); assert.ok(p.n >= 1 && p.n <= R.CROWD); if (p.id === 'friday') assert.strictEqual(p.d % 7, 4); if (p.id === 'bottle') assert.ok(now(p.d - s.days).temp > 20); } } assert.ok(all.size > 25, 'variety ' + all.size); assert.ok(R.like(s, '5bread')); assert.ok(!R.like(s, '5bread')); assert.ok(R.lendHand(s) > 0); assert.strictEqual(R.lendHand(s), 0);
});
test('steps, the week behind, the battery of a day', async () => {
  const { R, D, s } = await life(); assert.strictEqual(R.walk(s, 7.3), 10); for (let i = 0; i < 100; i++) R.walk(s, .073); assert.ok(Math.abs(s.ph.steps - 20) <= 1); s.t = 6.5; assert.strictEqual(R.power(s), 100); let p = 100; for (let h = 7; h < 24; h++) { s.t = h; const q = R.power(s); assert.ok(q < p && q >= 5); p = q; } s.ph.steps = 4321; D.pass(s, 2); assert.ok(R.newDay(s)); assert.deepStrictEqual(s.ph.week, [4321]); assert.strictEqual(s.ph.steps, 0); s.days += 5; R.newDay(s); assert.strictEqual(s.ph.week.length, 6); assert.ok(s.ph.week.slice(1).every(v => v > 2000));
});
test('the calendar: 30 days, weeks go on without a gap, Friday and the day off of the country', async () => {
  const { R, D, s } = await life(); s.d = 12; for (const k of [-7, -1, 0, 1, 5, 12]) { const a = R.month(s, 'tj', k), b = R.month(s, 'tj', k + 1); assert.strictEqual(a.days.length, 30); assert.strictEqual((a.days[29].w + 1) % 7, b.days[0].w); assert.strictEqual((a.m + 1) % 12, b.m); assert.ok(a.days.every(d => d.fri === (d.w === 4) && !(d.work && d.off))); } const a = R.month(s, 'eg'); assert.strictEqual(a.days[11].w, D.week(s)); assert.ok(a.days[11].now); assert.ok(a.days.filter(d => d.off).every(d => d.w === 4 || d.w === 5)); const h = R.ahead(s, 'tj'); assert.ok(h.every((x, i) => x[1] >= 0 && (!i || x[1] >= h[i - 1][1]))); const born = h.find(x => x[0] === 'born'); const q = { ...s }; for (let i = 0; i < born[1]; i++) { q.d++; if (q.d > 30) { q.d = 1; q.m++; } } assert.strictEqual(q.m % 12, 0); assert.strictEqual(q.d, 1);
});
test('an old save gets a phone, a broken one is cleaned, the phone survives the check of the save', async () => {
  const { R, L, s } = await life(); delete s.ph; const t0 = JSON.stringify(s), a = R.restore(L.load(t0), t0); assert.strictEqual(a.ph, undefined); a.ph = R.fresh(a); assert.strictEqual(R.unread(a), 0); s.ph = R.fresh(s); s.ph.steps = 555; s.ph.money = Array(30).fill(7); s.ph.box = [{ k: 'rain', w: 'mom', d: 3, t: 8, a: 7, r: 0, v: 0 }, { k: '<img>', w: 'x' }, null]; s.ph.nb.posts = [{ k: 'work', p: 'x'.repeat(400) }, { k: 'evil' }]; const t = JSON.stringify(s), b = R.restore(L.load(t), t); assert.strictEqual(b.ph.steps, 555); assert.strictEqual(b.ph.money.length, 24); assert.strictEqual(b.ph.box.length, 1); assert.ok(R.MSG.rain[5][b.ph.box[0].a], 'an answer that exists'); assert.strictEqual(b.ph.nb.posts.length, 1); assert.strictEqual(b.ph.nb.posts[0].p.length, 60);
  for (const x of ['{"v":1,"box":"no","nb":[],"jar":{"g":"__proto__"},"last":[1],"week":{},"money":"9"}', '{"v":1,"wall":"x","steps":-5,"nb":{"f":"many","posts":[{"k":"work","g":1e99}]}}', '[]', '7', '"x"', '{"v":2}']) { const p = R.clean(JSON.parse(x), s); assert.doesNotThrow(() => { const q = { ...s, ph: p }; R.unread(q); R.talks(q); R.settle(q); R.power(q); R.notices(q, { temp: 9 }); }); assert.ok(p.steps >= 0 && p.wall >= 0 && p.wall < 4); }
});
test('the lock screen shows three things at most, advice fits the body', async () => { const { R, s } = await life(); s.zak = 50; s.hurt = 2; s.ph.box.push({ k: 'rain', w: 'mom', d: 1, t: 8, a: -1, r: 0 }); const n = R.notices(s, { duty: true, start: 9, today: 1, temp: 12 }); assert.strictEqual(n.length, 3); assert.strictEqual(n[0].app, 'msg'); assert.strictEqual(R.advice(s, { temp: 40 })[0], 'doc'); s.hurt = 0; s.food = s.rest = s.fit = 80; s.ph.steps = 9000; assert.deepStrictEqual(R.advice(s, { temp: 20 }), ['fine']); for (const k of ['doc', 'eat', 'sleep', 'water', 'warm', 'walk', 'sport', 'fine']) assert.ok(T['ph_ad_' + k]); });

test('offline SMS respects contacts, Unicode, duplicate submission and reload',async()=>{
  const {s,L,R}=await life(), {cleanText,deliver}=await src('sms.js');
  s.t=12;
  assert.equal(R.sendText(s,'unk','salom'),null);
  assert.equal(R.sendText(s,'mom','  \n\u200b '),null);
  assert.equal(cleanText('🚗'.repeat(181)),'🚗'.repeat(180));
  const m=R.sendText(s,'mom','  Салом! Ман ба хона меравам.  ');
  assert.equal(m.text,'Салом! Ман ба хона меравам.');
  assert.equal(m.reply,'smsHome');
  assert.equal(R.sendText(s,'mom',m.text),null);
  assert.equal(R.unread(s),0);
  const save=JSON.stringify(s), next=R.restore(L.load(save),save);
  assert.equal(R.unread(next),1);
  assert.equal(R.talks(next)[0].l[0].text,m.text);
  assert.equal(deliver(s,m,true),true);
  assert.equal(deliver(s,m,false),false);
  assert.equal(R.unread(s),0);
  assert.equal(deliver(s,R.sendText(s,'dad','Danke!'),false),true);
  assert.equal(R.unread(s),1);
  assert.equal(R.notices(s,{}).find(n=>n.app==='msg').v.m.reply,'smsThanks');
  assert.equal(R.sendText((await life({at:5})).s,'mom','hello'),null);
});
test('free typing stays independent of quick replies and cannot grant rewards',async()=>{
  const {s,R}=await life(), {deliver,HISTORY}=await src('sms.js');
  s.t=12; s.food=90;
  const before=[s.money,s.fam,s.trust];
  s.ph.box.push({w:'mom',k:'bread',a:-1,r:1,t:8,d:s.days});
  for (const [w,text,r] of [['mom','Привет','smsMom'],['dad','Hi','smsDad'],['pal1','Spaziergang?','smsPark'],['mom','I am hungry','eat'],['dad','дарс','smsSchool']]) {
    const m=R.sendText(s,w,text);
    assert.equal(m.reply,r); deliver(s,m,true);
  }
  s.t=23;
  for(let i=0;i<45;i++){
    const m=R.sendText(s,'mom','<img src=x onerror=alert(1)> '+i);
    assert.equal(m.reply,'night'); deliver(s,m,true);
  }
  assert.equal(s.ph.sms.length,HISTORY);
  assert.deepEqual([s.money,s.fam,s.trust],before);
  assert.equal(s.ph.box[0].a,-1);
  const bad={...s.ph,sms:[{...s.ph.sms[0],reply:'__proto__'},{...s.ph.sms[0],w:'<script>'}]};
  assert.deepEqual(R.clean(bad,s).sms,[]);
  assert.ok(R.answer(s,s.ph.box[0],0));
});
