import { World } from './world.js';
import * as S from './sim.js';
import { tree } from './build.js';
import { N, isWater, inside, rng } from './land.js';
const $ = id => document.getElementById(id), LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const LANGS = { tj: 'Тоҷикӣ', ru: 'Русский', en: 'English', ar: 'العربية', id: 'Indonesia', tr: 'Türkçe', zh: '中文', ms: 'Melayu', fr: 'Français', de: 'Deutsch' };
const SAVE = 'amn_city_v1', MONTH = 14, ORDER = ['road', 'home', 'well', 'farm', 'market', 'solar', 'work', 'zakat', 'school', 'clinic', 'mosque', 'park', 'waqf', 'del'];
const THUMB = [['home', 'home', 1, 0, 6], ['well', 'well', 1, 0, 16], ['farm', 'farm', 1, 0, 5], ['market', 'market', 1, 0, 6], ['solar', 'solar', 1, 0, 2], ['work', 'work', 1, 0, 9], ['zakat', 'zakat', 1, 0, 10], ['school', 'school', 1, 0, 8], ['clinic', 'clinic', 1, 0, 11], ['mosque', 'mosque', 1, 0, 15], ['park', 'park', 1, 0, 2], ['waqf', 'waqf', 1, 0, 8]];
let lang = LS.get('amn_lang'); if (!LANGS[lang]) lang = 'en';
let T = {}, W = null, s = null, tool = null, speed = 1, mode = 'title', acc = 0, last = 0, played = 0, line = null, thumbs = {}, checked = {}, modal = null, lastAdvice = '';
const t = (k, v) => { let x = T[k] || k; for (const p in v || {}) x = x.split('{' + p + '}').join(v[p]); return x; };
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const loc = () => lang === 'tj' ? 'ru' : lang === 'ar' ? 'ar-u-nu-latn' : lang, num = n => new Intl.NumberFormat(loc()).format(Math.round(n));
const TJ = ['Муҳаррам', 'Сафар', 'Рабеъулаввал', 'Рабеъуссонӣ', 'Ҷумодиюлаввал', 'Ҷумодиюссонӣ', 'Раҷаб', 'Шаъбон', 'Рамазон', 'Шаввол', 'Зулқаъда', 'Зулҳиҷҷа'];
const month = m => { if (lang === 'tj') return TJ[m]; try { return new Intl.DateTimeFormat(loc() + (lang === 'ar' ? '-ca-islamic-umalqura' : '-u-ca-islamic-umalqura'), { month: 'long' }).format(new Date(Date.UTC(2026, 5, 28 + Math.round(m * 29.53)))); } catch (e) { return String(m + 1); } };
const I = { people: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19c.7-3.6 3.2-5.4 6.2-5.4s5.500 1.800 6.200 5.400"/><path d="M15.500 5.200a3.200 3.200 0 0 1 0 5.800M17.600 14c2 .7 3.200 2.300 3.700 5"/>', coin: '<ellipse cx="12" cy="6.500" rx="7.500" ry="3"/><path d="M4.500 6.500v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6.500M4.500 12v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V12"/>', need: '<path d="M12 11.500S6.500 8.300 6.500 5.200A2.700 2.700 0 0 1 12 4.400a2.700 2.700 0 0 1 5.500.8c0 3.100-5.500 6.300-5.500 6.300z"/><path d="M3 15.500h3.500l4 1.500h3a1.500 1.500 0 0 1 0 3H9M13 19.500l6.200-2.700a1.500 1.500 0 0 0-1.200-2.700l-4 1.500"/>', trust: '<path d="M12 3l7.500 3v5.500c0 4.700-3.200 7.800-7.500 9.500-4.300-1.700-7.500-4.800-7.500-9.500V6z"/><path d="M8.700 12l2.400 2.400 4.300-4.700"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.500l12 7.500-12 7.500z"/>', fast: '<path d="M4 5.500l8 6.500-8 6.500zM12.500 5.500l8 6.500-8 6.500z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', del: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500"/>', road: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10.500v3M12 17v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const svg = (n, z = 22) => '<svg width="' + z + '" height="' + z + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>';

async function setLang(l) {
  const r = await fetch('/city/i18n/' + l + '.json?v=' + VER); T = await r.json(); lang = l; LS.set('amn_lang', l);
  document.documentElement.lang = l === 'tj' ? 'tg' : l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('title') + ' — AM Network';
  if (mode === 'title') title(); else { bar(); hud(); }
}
// ——— the city behind the title
function show() {
  const c = S.create(42); c.money = 1e7; const row = (j, a, b) => { for (let i = a; i <= b; i++) S.place(c, 'road', i, j); }, col = (i, a, b) => { for (let j = a; j <= b; j++) S.place(c, 'road', i, j); };
  row(12, 2, 20); row(8, 4, 13); row(16, 4, 15); col(4, 8, 16); col(9, 8, 16); col(13, 8, 16);
  const L = ['mosque', 'home', 'school', 'home', 'home', 'zakat', 'home', 'park', 'market', 'home', 'clinic', 'home', 'home', 'waqf', 'home', 'park', 'home', 'home', 'home', 'market', 'home', 'home', 'home', 'park', 'home', 'home', 'farm', 'farm', 'home', 'home', 'home', 'farm', 'solar', 'home', 'home', 'well', 'work', 'home']; let n = 0, q = 0;
  for (const j of [11, 13, 9, 7, 15, 17]) for (let i = 3; i < 17; i++) if (n < L.length && !S.place(c, L[n], i, j)) n++;
  for (const k in c.tiles) { const x = c.tiles[k]; if (x.t === 'home') x.l = [2, 1, 3, 1, 2, 1, 2][q++ % 7]; W.put(k, x, false); }
}
function title() {
  mode = 'title'; $('hud').hidden = $('bar').hidden = true; const old = S.load(LS.get(SAVE)), ln = Object.keys(LANGS).map(l => '<option value="' + l + '"' + (l === lang ? ' selected' : '') + '>' + LANGS[l] + '</option>').join('');
  $('title').hidden = false; $('title').innerHTML = '<a class="tl-site" href="/games/"><img src="/icons/icon-192.png" width="34" height="34" alt="">AM Network</a><div class="tl-box"><h1>' + esc(t('title')) + '</h1><p>' + esc(t('tag')) + '</p>' + (old ? '<button class="b gold" id="tCont">' + esc(t('cont')) + '</button><button class="b" id="tNew">' + esc(t('newg')) + '</button>' : '<button class="b gold" id="tNew">' + esc(t('play')) + '</button>') + '<select id="tLang" aria-label="Language">' + ln + '</select><small>' + esc(t('about')) + '</small></div>';
  if (old) $('tCont').onclick = () => start(old); $('tNew').onclick = () => old ? ask() : start(S.create()); $('tLang').onchange = e => setLang(e.target.value);
}
const ask = () => open('<p>' + esc(t('new_q')) + '</p>', [[t('yes'), () => { close(); start(S.create()); }, 'gold'], [t('no'), close]]);
function start(st) {
  const fresh = !st.tick && !Object.keys(st.tiles).length; s = st; mode = 'play'; checked = {}; acc = 0; tool = null; speed = 1; W.clear(); for (const k in s.tiles) W.put(k, s.tiles[k], false);
  Object.assign(W.view, { tx: -56, tz: -8, td: fresh ? 210 : 270, ta: .65 }); W.day = .36; $('title').hidden = true; $('hud').hidden = $('bar').hidden = false; bar(); hud(); save(); if (fresh) help();
}
const save = () => { if (s && mode === 'play') LS.set(SAVE, JSON.stringify(s)); };
// ——— windows
function open(html, btns = [], cls = '') { modal = true; const d = $('dlg'); d.className = 'dlg ' + cls; d.innerHTML = '<div class="dlg-in" role="dialog" aria-modal="true" tabindex="-1">' + html + (btns.length ? '<div class="dlg-b"></div>' : '') + '</div>'; for (const [x, f, c] of btns) { const b = document.createElement('button'); b.className = 'b ' + (c || ''); b.textContent = x; b.onclick = f; d.querySelector('.dlg-b').append(b); } d.hidden = false; d.firstChild.focus({ preventScroll: true }); }
function close() { modal = null; $('dlg').hidden = true; $('dlg').innerHTML = ''; }
function toast(x, c = '') { const e = document.createElement('div'); e.className = 'toast ' + c; e.textContent = x; $('toasts').append(e); while ($('toasts').children.length > 2) $('toasts').firstChild.remove(); setTimeout(() => e.classList.add('out'), 3600); setTimeout(() => e.remove(), 4100); }
const help = () => open('<h2>' + esc(t('help')) + '</h2><ol>' + [2, 3, 4, 1].map(n => '<li>' + esc(t('h' + n)) + '</li>').join('') + '</ol>', [[t('ok'), close, 'gold']]);
function menu() {
  const ln = Object.keys(LANGS).map(l => '<option value="' + l + '"' + (l === lang ? ' selected' : '') + '>' + LANGS[l] + '</option>').join('');
  open('<h2>' + esc(t('menu')) + '</h2><label class="sw"><span>' + esc(t('quality')) + '<small>' + esc(t('quality_h')) + '</small></span><input type="checkbox" id="mQ"' + (W.high ? ' checked' : '') + '></label><div class="grid2"><button class="b" id="mPh">' + esc(t('photo')) + '</button><button class="b" id="mHe">' + esc(t('help')) + '</button><button class="b" id="mNw">' + esc(t('newg')) + '</button><a class="b" href="/games/">' + esc(t('more')) + '</a></div>' +
    '<div class="card"><b>' + esc(t('ln')) + '</b><p>' + esc(s.loan > 0 ? t('ln_left', { n: num(s.loan) }) : t('ln_t', { n: num(S.LOAN) })) + '</p>' + (s.loan > 0 ? '' : '<button class="b" id="mLn">' + esc(t('ln_take')) + '</button>') + '</div><select id="mLang" aria-label="Language">' + ln + '</select><small>' + esc(t('about')) + '</small>', [[t('back'), close, 'gold']]);
  $('mQ').onchange = e => { LS.set('amn_city_hq', e.target.checked ? '1' : '0'); W.quality(e.target.checked); }; $('mPh').onclick = photo; $('mHe').onclick = help; $('mNw').onclick = ask; if ($('mLn')) $('mLn').onclick = () => { S.borrow(s); save(); hud(); menu(); }; $('mLang').onchange = async e => { await setLang(e.target.value); menu(); };
}
async function photo() {
  close(); W.hints([]); W.hover(null); const u = W.shot(), im = new Image(); await new Promise(r => { im.onload = r; im.src = u; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'), z = Math.max(20, c.width / 42); g.drawImage(im, 0, 0); g.font = '600 ' + z + 'px "Cormorant Garamond",serif'; g.fillStyle = 'rgba(255,255,255,.92)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillText(t('title') + ' · amnetwork.io', z, c.height - z);
  c.toBlob(async b => { const f = new File([b], 'amanah-city.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .9);
}
// ——— Zakat requests: check first, then decide
function zakat() {
  const card = r => { const c = checked[r.id]; return '<div class="card rq' + (c === 2 ? (r.ok ? ' yes' : ' nope') : '') + '"><p>' + esc(t(r.k)) + '</p><small>' + esc(c === 2 ? (r.ok ? t('zk_true', { c: t('c_' + r.c) }) : t('zk_false')) : c === 1 ? t('zk_checking') : t('zk_un')) + '</small><div class="rq-b">' + (c === 2 ? '' : '<button class="b gold" data-a="c" data-i="' + r.id + '"' + (c === 1 ? ' disabled' : '') + '>' + esc(t('zk_check')) + '</button>') + '<button class="b' + (c === 2 && r.ok ? ' gold' : '') + '" data-a="h" data-i="' + r.id + '">' + esc(t('zk_help', { n: num(r.n) })) + '</button><button class="b' + (c === 2 && !r.ok ? ' gold' : '') + '" data-a="n" data-i="' + r.id + '">' + esc(t('zk_no')) + '</button></div></div>'; };
  const has = S.count(s).zakat, y = $('dlg').querySelector('.dlg-in')?.scrollTop || 0; open('<h2>' + esc(t('zk')) + '</h2>' + (has ? '<div class="fund"><span>' + esc(t('fund')) + '</span><b>' + num(s.fund) + '</b></div><p class="mut">' + esc(t('zk_intro')) + '</p>' + (s.reqs.length ? s.reqs.map(card).join('') : '<p>' + esc(t('zk_none')) + '</p>') : '<p>' + esc(t('d_zakat')) + '</p>') + '<div class="card real"><p>' + esc(t('real_t')) + '</p><a class="b" href="/givers/">' + esc(t('real')) + '</a></div>', [[t('back'), close, 'gold']], 'zk'); $('dlg').firstChild.scrollTop = y;
  $('dlg').querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { const id = +b.dataset.i, a = b.dataset.a; if (a === 'c') { checked[id] = 1; zakat(); setTimeout(() => { checked[id] = 2; if (modal && $('dlg').classList.contains('zk')) zakat(); }, 1300); return; } const r = S.answer(s, id, a === 'h'); if (r === 'empty') { toast(t('zk_empty'), 'bad'); return; } toast(t('zk_' + r), r === 'ok' || r === 'right' ? 'good' : 'bad'); goal(); save(); hud(); zakat(); }; });
}
// ——— panels
function bar() {
  $('bar').innerHTML = '<div class="tip" id="tip" hidden></div><div class="tools" role="toolbar">' + ORDER.map(k => '<button class="tool" data-t="' + k + '" aria-pressed="false">' + (thumbs[k] ? '<img src="' + thumbs[k] + '" alt="" width="60" height="60">' : '<span class="ti">' + svg(k, 32) + '</span>') + '<b>' + esc(t('b_' + k)) + '</b><i></i></button>').join('') + '</div>';
  $('bar').querySelectorAll('.tool').forEach(b => { b.onclick = () => pickTool(tool === b.dataset.t ? null : b.dataset.t); }); pickTool(tool);
}
function pickTool(k) { tool = k; line = null; W.hover(null); $('bar').querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === k)); const p = $('tip'); p.hidden = !k; if (k) { p.innerHTML = '<span><b>' + esc(t('b_' + k)) + '.</b> ' + esc(t('d_' + k)) + '</span><button aria-label="' + esc(t('close')) + '">' + svg('x', 20) + '</button>'; p.querySelector('button').onclick = () => pickTool(null); } spots(); prices(); }
function spots() { const l = []; if (tool && tool !== 'road' && tool !== 'del' && mode === 'play') for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const e = S.can(s, tool, i, j); if (!e || e === 'money') l.push([i, j]); } W.hints(l); }
function prices() { if (mode !== 'play') return; $('bar').querySelectorAll('.tool').forEach(b => { const k = b.dataset.t; if (k === 'del') return; const p = S.price(s, k); b.querySelector('i').textContent = num(p); b.classList.toggle('poor', p > s.money); }); }
function hud() {
  if (mode !== 'play') return; const q = S.stats(s), n = s.reqs.length, a = S.advice(s, q); lastAdvice = a;
  $('hud').innerHTML = '<div class="stats">' + [['people', num(q.pop), 'pop', t('pop')], ['coin', num(s.money), 'money', t('money'), t('month_plus', { n: (q.income >= 0 ? '+' : '−') + num(Math.abs(q.income)) })], ['need', num(s.needy), 'need', t('need')], ['trust', num(s.trust), 'trust', t('trust')]].map(x => '<div class="st st-' + x[2] + '" title="' + esc(x[3]) + '">' + svg(x[0], 20) + '<span><b>' + x[1] + '</b><small>' + esc(x[2] === 'money' ? x[4] : x[3]) + '</small></span></div>').join('') + '</div>' +
    '<div class="goal"><b>' + esc(t('goal')) + ':</b> ' + esc(t('g' + (s.goal + 1))) + '</div><button class="adv adv-' + a + '" id="hAdv">' + esc(t('n_' + a)) + '</button><div class="side"><button class="ib" id="hSp" aria-label="' + esc(speed ? t('pause') : t('speed')) + '">' + svg(speed === 0 ? 'play' : speed === 1 ? 'pause' : 'fast') + '</button><button class="ib' + (n ? ' hot' : '') + '" id="hZk" aria-label="' + esc(t('zk')) + '">' + svg('need') + (n ? '<em>' + n + '</em>' : '') + '</button><button class="ib" id="hMe" aria-label="' + esc(t('menu')) + '">' + svg('menu') + '</button><small class="date">' + esc(t('year', { n: Math.floor(s.month / 12) + 1 })) + '<br>' + esc(month(s.month % 12)) + '</small></div>';
  $('hSp').onclick = () => { speed = speed === 1 ? 0 : speed === 0 ? 3 : 1; hud(); }; $('hZk').onclick = zakat; $('hMe').onclick = menu; $('hAdv').onclick = () => { const m = { req: null, home: 'home', jobs: 'market', food: 'farm', water: 'well', power: 'solar', school: 'school', clinic: 'clinic' }[a]; if (a === 'req') zakat(); else if (m) { pickTool(S.count(s).road ? m : 'road'); document.querySelector('.tool[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } }; prices();
}
function goal() { let p; while ((p = S.goals(s))) toast(t('g_done', { n: num(p) }), 'good'); }
// ——— a month passes
function month1() {
  for (const e of S.tick(s)) {
    if (e[0] === 'up') { W.put(e[1], s.tiles[e[1]], true); } else if (e[0] === 'lvl') toast(t('lv_up', { n: t('lv' + e[1]) }), 'good'); else if (e[0] === 'left') toast(t('zk_wrong'), 'bad');
    else if (e[0] === 'year') { const x = e[3] ? t('yr_t', { n: num(e[2]) }) : t('yr_no'); if (e[1] === 1 || !e[3]) { if (!modal) open('<h2>' + esc(t('yr')) + '</h2><p>' + esc(x) + '</p>', [[t('yr_ok'), close, 'gold']]); } else toast(t('fund') + ': +' + num(e[2]), 'good'); } else toast(t('e_' + e[0]));
  }
  goal(); save(); hud(); if (tool) spots();
}
const lineTo = (a, b) => { const o = [], h = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), n = h ? b[0] - a[0] : b[1] - a[1], d = Math.sign(n) || 1; for (let k = 0; k !== n + d; k += d) o.push(h ? [a[0] + k, a[1]] : [a[0], a[1] + k]); return o; };
function put(k, i, j, quiet) {
  if (k === 'del') { if (S.remove(s, i, j)) { W.drop(S.key(i, j)); after(); } return true; }
  const e = S.place(s, k, i, j); if (e) { if (!quiet) toast(t('t_' + e), 'bad'); return e; } W.put(S.key(i, j), s.tiles[S.key(i, j)], true); after(); return '';
}
const after = () => { goal(); save(); hud(); spots(); };
function tap(x, y) {
  const p = W.pick(x, y); if (!p) return; const [i, j] = p; if (!inside(i, j)) { if (tool) toast(t('t_far'), 'bad'); return; }
  if (tool) { put(tool, i, j); return; }
  const b = s.tiles[S.key(i, j)]; if (b && b.t !== 'road') { const n = b.t === 'home' ? t('pop') + ': ' + num(b.p) + ' / ' + S.CAP[b.l] : ''; toast(t('b_' + b.t) + '. ' + (n || t('d_' + b.t))); }
}
// ——— fingers and mouse
function input(c) {
  const P = new Map(); let moved = 0, two = null, st = null;
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => { if (mode !== 'play') return; c.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (P.size === 1) { moved = 0; st = [e.clientX, e.clientY]; if (tool === 'road' && e.button === 0) { const p = W.pick(e.clientX, e.clientY); line = p && inside(...p) ? { a: p, l: [p] } : null; } } else { line = null; W.hints([]); two = null; moved = 99; } });
  c.addEventListener('pointermove', e => {
    if (mode !== 'play') return; const p = P.get(e.pointerId);
    if (!p) { if (tool && e.pointerType === 'mouse') { const h = W.pick(e.clientX, e.clientY); W.hover(h && inside(...h) ? h : null, h && inside(...h) && !S.can(s, tool, ...h)); } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - st[0], e.clientY - st[1]));
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), g = Math.atan2(a.y - b.y, a.x - b.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (two) { W.zoom(two.d / Math.max(20, d)); let q = g - two.g; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; W.turn(q); W.pan(mx - two.mx, my - two.my); } two = { d, g, mx, my }; return; }
    if (p.b === 2 || p.b === 1 || e.ctrlKey) { W.turn(-dx * .006); W.zoom(1 + dy * .004); return; }
    if (line) { const h = W.pick(e.clientX, e.clientY); if (h) { line.l = lineTo(line.a, h).filter(q => inside(...q)); W.hints(line.l); } return; }
    if (moved > 7) W.pan(dx, dy);
  });
  const up = e => { if (!P.delete(e.pointerId) || mode !== 'play') return; two = null; if (P.size) return; if (line) { const l = line.l; line = null; W.hints([]); let bad = ''; if (l.length === 1) { put('road', ...l[0]); return; } for (const q of l) { const r = S.can(s, 'road', ...q); if (r === 'busy') continue; if (r) { bad = r; break; } put('road', ...q, true); } if (bad) toast(t('t_' + bad), 'bad'); return; } if (moved <= 7 && e.type === 'pointerup' && e.button === 0) tap(e.clientX, e.clientY); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'play') W.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0032)); }, { passive: false });
  addEventListener('keydown', e => { if (mode !== 'play') return; if (e.key === 'Escape') { if (modal) close(); else pickTool(null); } if (modal) return; const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k && !e.target.closest?.('button,select')) W.pan(...k); if (e.key === 'q') W.turn(.2); if (e.key === 'e') W.turn(-.2); if (e.key === ' ' && e.target === document.body) { e.preventDefault(); speed = speed ? 0 : 1; hud(); } });
}
// families who wait for help are marked above their homes
function marks() {
  const box = $('marks'); if (mode !== 'play' || modal || tool) { box.innerHTML = ''; return; } const hs = Object.keys(s.tiles).filter(k => s.tiles[k].t === 'home'); if (!hs.length) { box.innerHTML = ''; return; }
  const want = new Set(s.reqs.map(r => 'k' + r.id)); [...box.children].forEach(e => { if (!want.has(e.id)) e.remove(); });
  for (const r of s.reqs) { let e = $('k' + r.id); if (!e) { e = document.createElement('button'); e.id = 'k' + r.id; e.className = 'mk'; e.innerHTML = svg('need', 20); e.setAttribute('aria-label', t('zk')); e.onclick = zakat; box.append(e); } const k = hs[(r.id * 7919) % hs.length], [i, j] = k.split('_').map(Number), [x, y, on] = W.screen(i, j, [0, 11, 15, 27][s.tiles[k].l]); e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; e.hidden = !on || y < 90 || y > innerHeight - 130 || x < 10 || x > innerWidth - 10; }
}
// ——— prayer time and rest: the game steps aside
let prayed = '';
function pauseChecks() {
  if (mode !== 'play' || modal) return; const n = new Date(), day = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  try { const c = JSON.parse(LS.get('amn_today_tim') || 'null'); if (c && c.day === day) for (const p of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) { const m = /(\d{1,2}):(\d{2})/.exec(c.t[p] || ''); if (!m) continue; const d = n.getHours() * 60 + n.getMinutes() - (+m[1] * 60 + +m[2]); if (d >= 0 && d < 10 && prayed !== day + p) { prayed = day + p; save(); open('<h2>' + esc(t('pray', { p: t('p_' + p) })) + '</h2><p>' + esc(t('pray_t')) + '</p>', [[t('back'), close, 'gold']]); return; } } } catch (e) {}
  if (played > 1800) { played = 0; save(); open('<h2>' + esc(t('rest')) + '</h2><p>' + esc(t('rest_t')) + '</p>', [[t('back'), close, 'gold']]); }
}
let fps = [], tuned = 0;
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
  if (mode === 'title') { W.view.ta += dt * .035; W.frame(dt, 1, 30); return; }
  const run = modal ? 0 : speed; acc += dt * run; played += modal ? 0 : dt; if (acc >= MONTH) { acc = 0; month1(); }
  W.frame(dt, run ? 1 : 0, Math.min(40, s.pop / 9)); marks();
  if (tuned < 2) { fps.push(dt); if (fps.length > 80) { const a = fps.slice(20).reduce((x, y) => x + y, 0) / 60; fps = []; if (a > 1 / 24) { tuned++; if (W.high) W.quality(false); else W.r.setPixelRatio(Math.max(.8, W.r.getPixelRatio() * .72)); } else tuned = 2; } }
}
(async function init() {
  const cv = $('c'); try { const ok = document.createElement('canvas').getContext('webgl2'); if (!ok) throw 0; } catch (e) { await setLangSafe(); $('load').textContent = t('nogl'); return; }
  await setLangSafe(); $('load').querySelector('span').textContent = t('load'); await new Promise(r => setTimeout(r, 30));
  const q = LS.get('amn_city_hq'), high = q ? q === '1' : matchMedia('(pointer:fine)').matches && (navigator.hardwareConcurrency || 4) >= 8;
  try { W = new World(cv, high); } catch (e) { console.error(e); $('load').textContent = t('nogl'); return; }
  Object.assign(W.view, { x: -30, z: 0, tx: -30, tz: 0, d: 250, td: 230, a: .5, ta: .5 }); W.day = .32; show(); input(cv); title(); addEventListener('resize', () => W.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); setInterval(pauseChecks, 15000);
  last = performance.now(); requestAnimationFrame(loop); setTimeout(() => { $('load').classList.add('out'); setTimeout(() => $('load').remove(), 700); }, 900); setTimeout(() => { try { thumbs = W.thumbs(THUMB); if (mode === 'play') bar(); } catch (e) { console.warn(e); } }, 1500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  window.CITY = { get s() { return s; }, W, S, tree, start, tick: month1, put };
})();
async function setLangSafe() { for (const l of [lang, 'en']) { try { const r = await fetch('/city/i18n/' + l + '.json?v=' + VER); if (!r.ok) throw 0; T = await r.json(); lang = l; document.documentElement.lang = l === 'tj' ? 'tg' : l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('title') + ' — AM Network'; return; } catch (e) {} } }
