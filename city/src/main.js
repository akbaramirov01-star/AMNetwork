import { offerWide, leaveWide } from './turn.js';
import { benchmarkButton } from './speed-test.js';
import { World } from './world.js';
import { OpeningWind } from './opening.js';
import { Country, Globe } from './map.js';
import * as S from './sim.js';
import { tree } from './build.js';
import { Life } from './lifeui.js';
import { dev, A } from './asset.js';
import HASH from './assets.gen.js';
import { colors, drawDistricts } from './districts.js';
import { planning, projects, needs as localNeeds } from './planning-text.js';
import { Kid } from './kid.js';
const $ = id => document.getElementById(id), LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const LANGS = { tj: 'Тоҷикӣ', ru: 'Русский', en: 'English', ar: 'العربية', id: 'Indonesia', tr: 'Türkçe', zh: '中文', ms: 'Melayu', fr: 'Français', de: 'Deutsch' };
let slot, saveWarning = false;
const MONTH = 14, ORDER = ['road', 'home', 'well', 'farm', 'work', 'market', 'solar', 'zakat', 'mosque', 'park', 'school', 'clinic', 'station', 'factory', 'wind', 'hall', 'uni', 'waqf', 'port', 'embassy', 'del'];
const TALL = { home: 6, well: 16, farm: 5, market: 6, solar: 2, work: 9, zakat: 10, school: 8, clinic: 11, mosque: 15, park: 2, waqf: 8, wind: 27, factory: 15, uni: 16, hall: 19, station: 6, port: 13, embassy: 9 };
let lang = LS.get('amn_lang'); if (!LANGS[lang]) lang = 'en';
let T = {}, W = null, s = null, tool = null, speed = 1, mode = 'title', view = 'city', acc = 0, last = 0, played = 0, line = null, thumbs = {}, checked = {}, modal = null, busy = 0, maps = {}, pick2 = 0, fling = null, still = 0;
const t = (k, v) => { let x = T[k] || k; for (const p in v || {}) x = x.split('{' + p + '}').join(v[p]); return x; };
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const loc = () => lang === 'tj' ? 'ru' : lang === 'ar' ? 'ar-u-nu-latn' : lang, num = n => new Intl.NumberFormat(loc()).format(Math.round(n)), sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
const TJ = ['Муҳаррам', 'Сафар', 'Рабеъулаввал', 'Рабеъуссонӣ', 'Ҷумодиюлаввал', 'Ҷумодиюссонӣ', 'Раҷаб', 'Шаъбон', 'Рамазон', 'Шаввол', 'Зулқаъда', 'Зулҳиҷҷа'];
const month = m => { if (lang === 'tj') return TJ[m]; try { return new Intl.DateTimeFormat(loc() + (lang === 'ar' ? '-ca-islamic-umalqura' : '-u-ca-islamic-umalqura'), { month: 'long' }).format(new Date(Date.UTC(2026, 5, 28 + Math.round(m * 29.53)))); } catch (e) { return String(m + 1); } };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
const I = { people: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19c.7-3.6 3.2-5.4 6.2-5.4s5.5 1.8 6.2 5.400"/><path d="M15.500 5.200a3.200 3.200 0 0 1 0 5.800M17.600 14c2 .7 3.200 2.300 3.700 5"/>', coin: '<ellipse cx="12" cy="6.500" rx="7.500" ry="3"/><path d="M4.500 6.500v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6.500M4.500 12v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V12"/>', need: '<path d="M12 11.500S6.500 8.300 6.500 5.200A2.700 2.700 0 0 1 12 4.400a2.700 2.700 0 0 1 5.500.8c0 3.100-5.500 6.300-5.500 6.300z"/><path d="M3 15.500h3.500l4 1.500h3a1.500 1.500 0 0 1 0 3H9M13 19.500l6.200-2.700a1.500 1.500 0 0 0-1.200-2.700l-4 1.500"/>', trust: '<path d="M12 3l7.500 3v5.500c0 4.700-3.200 7.800-7.500 9.500-4.300-1.700-7.500-4.800-7.500-9.500V6z"/><path d="M8.700 12l2.400 2.400 4.300-4.700"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.500l12 7.500-12 7.500z"/>', fast: '<path d="M4 5.500l8 6.500-8 6.500zM12.500 5.500l8 6.500-8 6.500z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', del: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500"/>', road: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10.500v3M12 17v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', eco: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>', vote: '<path d="M4 11h16v9H4zM8 11V8M16 11V8M9 4h6v7H9zM10.800 7l1 1 1.600-1.800"/>', mats: '<path d="M3 15h8v5H3zM13 15h8v5h-8zM8 9h8v5H8z"/>', goods: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', food: '<path d="M12 21V9M12 13c-3 0-5-1.800-5-5 3 0 5 2 5 5zM12 13c3 0 5-1.800 5-5-3 0-5 2-5 5zM12 8c-1.800-1.600-1.800-3.600 0-5 1.800 1.400 1.800 3.400 0 5z"/>', power: '<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.500z"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', city: '<path d="M3 21h18M5 21V9l5-3v15M10 21V4l8 3.500V21"/>', country: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>', world: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>' };
const svg = (n, z = 22) => '<svg width="' + z + '" height="' + z + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>';

async function setLang(l) {
  const r = await fetch('/city/i18n/' + l + '.json?v=' + VER); T = await r.json(); lang = l; LS.set('amn_lang', l);
  document.documentElement.lang = l === 'tj' ? 'tg' : l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('title') + ' — AM Network';
  if (mode === 'title') title(); else if (document.body.classList.contains('life')) life.relang(); else { bar(); hud(); sheet(); }
}
// ——— the city behind the title
function show() {
  const c = S.create(42); Object.assign(c, { money: 1e7, mats: 1e6, lvl: 6 }); const row = (j, a, b) => { for (let i = a; i <= b; i++) S.place(c, 'road', i, j); }, col = (i, a, b) => { for (let j = a; j <= b; j++) S.place(c, 'road', i, j); };
  row(12, 2, 20); row(8, 4, 13); row(16, 4, 15); col(4, 8, 16); col(9, 8, 16); col(13, 8, 16);
  const L = ['mosque', 'home', 'hall', 'home', 'home', 'zakat', 'home', 'park', 'market', 'home', 'uni', 'home', 'home', 'waqf', 'home', 'park', 'home', 'station', 'home', 'wind', 'home', 'home', 'clinic', 'park', 'home', 'home', 'farm', 'wind', 'home', 'home', 'home', 'farm', 'solar', 'home', 'home', 'well', 'work', 'home']; let n = 0, q = 0;
  for (const j of [11, 13, 9, 7, 15, 17]) for (let i = 3; i < 17; i++) if (n < L.length && !S.place(c, L[n], i, j)) n++;
  for (const k in c.tiles) { const x = c.tiles[k]; if (x.t === 'home') x.l = [2, 1, 3, 1, 2, 1, 2][q++ % 7]; W.put(k, x, false); } W.boatN = 3;
}
const opts = () => Object.keys(LANGS).map(l => '<option value="' + l + '"' + (l === lang ? ' selected' : '') + '>' + LANGS[l] + '</option>').join('');
// Defer localStorage access until inside the slot's try/catch (private browsing).
const windowStorage = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
function title() {
  leaveWide();
  mode = 'title'; $('hud').hidden = $('bar').hidden = $('sheet').hidden = true; $('cover').hidden = true; slot = S.citySlot(windowStorage); const old = slot.state, me = life?.saved();
  $('title').hidden = false; $('title').innerHTML = '<a class="tl-site" href="/games/"><img src="/icons/icon-192.png" width="34" height="34" alt="">AM Network</a><select id="tLang" aria-label="Language">' + opts() + '</select><div class="tl-box"><h1>' + esc(t('title')) + '</h1><div class="modes"><section style="--im:url(' + A('img/capital.webp') + ')"><h2>' + esc(t('m_life')) + '</h2><p>' + esc(t('m_life_d')) + '</p>' + (me ? '<button class="b gold" id="tLc">' + esc(t('lf_cont')) + '</button><button class="b" id="tLn">' + esc(t('lf_new')) + '</button>' : '<button class="b gold" id="tLn">' + esc(t('lf_start')) + '</button>') + '<button class="b car" id="tDr">' + life.svg('car', 24) + esc(t('td_b')) + '</button></section><section style="--im:url(' + A('img/rule.webp') + ')"><h2>' + esc(t('m_rule')) + '</h2><p>' + esc(t('m_rule_d')) + '</p>' + (old ? '<button class="b gold" id="tCont">' + esc(t('cont')) + '</button><button class="b" id="tNew">' + esc(t('newg')) + '</button>' : '<button class="b gold" id="tNew">' + esc(t('play')) + '</button>') + '</section></div><button class="tl-kid" id="tKid">' + (kid ? kid.label() : '') + '</button><small>' + esc(t('about')) + ' <a href="/city/credits.html">' + esc(t('cred')) + '</a></small></div>';
  const G = f => () => kid.gate(f), play = f => G(() => offerWide(lang, f)); $('tKid').onclick = () => kid.set(); if (old) $('tCont').onclick = G(() => start(old)); $('tNew').onclick = G(() => slot.occupied ? ask() : start(S.create())); $('tLang').onchange = e => setLang(e.target.value); $('tLn').onclick = play(() => me ? open('<p>' + esc(t('lf_wipe')) + '</p>', [[t('lf_new'), () => { close0(); life.setup(); }, 'gold'], [t('no'), close]]) : life.setup()); if (me) $('tLc').onclick = play(() => life.begin(me)); $('tDr').onclick = play(() => life.drive());
}
const ask = () => open('<p>' + esc(t('new_q')) + '</p>', [[t('yes'), () => { close0(); start(S.create(), true); }, 'gold'], [t('no'), close]]);
// The direct entry and the switch from Life use the same gate and confirmation.
function enterCity() { leaveWide(); close0(); ($('tCont') || $('tNew')).click(); }
function start(st, replace = false) {
  queue = []; saveWarning = false;
  const fresh = !st.tick && !Object.keys(st.tiles).length; s = st; mode = 'play'; view = 'city'; $('hud').classList.remove('map'); W.active = null; checked = {}; acc = 0; tool = null; speed = 1; busy = 0; fling = null; maps.country && (maps.country.sig = ''); maps.world && (maps.world.sig = ''); W.clear(); W.permits(s); for (const k in s.tiles) W.put(k, s.tiles[k], false);
  Object.assign(W.view, { d: 420, a: 1.3, tx: -56, tz: -8, td: fresh ? 200 : 260, ta: .65 }); W.day = .36; W.rainT = 0; season(true); $('title').hidden = true; $('hud').hidden = $('bar').hidden = false; $('hud').classList.remove('off'); $('bar').classList.remove('off'); bar(); hud(); sheet(); save(replace); if (!history.state?.g) history.pushState({ g: 1 }, ''); if (fresh) help(); else if (s.ev) decision();
}
function season(now) { const m = s.month % 12, o = { snow: S.winter(s) ? 1 : 0, aut: m === 2 || m === 3 ? 1 : 0 }; W.weather(o); if (now) Object.assign(W.season, { snow: o.snow, aut: o.aut }); W.boatN = (s.lvl > 1 ? 1 : 0) + (s.lvl > 3 ? 1 : 0) + (S.count(s).port ? 3 : 0); }
const save = (replace = false) => {
  if (!s || mode !== 'play') return;
  if (slot.save(s, replace)) { saveWarning = false; return; }
  if (!saveWarning) {
    saveWarning = true;
    toast({ en: 'City not saved', ru: 'Город не сохранён', tj: 'Шаҳр захира нашуд', ar: 'لم تُحفظ المدينة', id: 'Kota tidak tersimpan', tr: 'Şehir kaydedilemedi', zh: '城市未保存', ms: 'Bandar tidak disimpan', fr: 'Ville non sauvegardée', de: 'Stadt nicht gespeichert' }[lang], 'bad');
  }
};
// ——— windows
function open(html, btns = [], cls = '') { modal = cls || 'x'; const d = $('dlg'); d.className = 'dlg ' + cls; d.innerHTML = '<div class="dlg-in" role="dialog" aria-modal="true" tabindex="-1">' + html + (btns.length ? '<div class="dlg-b"></div>' : '') + '</div>'; for (const [x, f, c] of btns) { const b = document.createElement('button'); b.className = 'b ' + (c || ''); b.textContent = x; b.onclick = f; d.querySelector('.dlg-b').append(b); } d.hidden = false; d.firstChild.focus({ preventScroll: true }); }
function close() { if (modal === 'zoning') W.hints([]); modal = null; $('dlg').hidden = true; $('dlg').innerHTML = ''; if (mode === 'play') next(); else if (mode === 'life') { if (life.ap && $('fly').hidden) life.ground(); life.next(); } }
function toast(x, c = '') { const e = document.createElement('div'); e.className = 'toast ' + c; e.textContent = x; $('toasts').append(e); while ($('toasts').children.length > 2) $('toasts').firstChild.remove(); setTimeout(() => e.classList.add('out'), 3600); setTimeout(() => e.remove(), 4100); }
const help = () => open('<h2>' + esc(t('help')) + '</h2><ol>' + [2, 3, 4, 1].map(n => '<li>' + esc(t('h' + n)) + '</li>').join('') + '</ol>', [[t('ok'), close, 'gold']]);
function menu() {
  open('<h2>' + esc(t('menu')) + '</h2><label class="sw"><span>' + esc(t('quality')) + '<small>' + esc(t('quality_h')) + '</small></span><input type="checkbox" id="mQ"' + (W.high ? ' checked' : '') + '></label><div class="grid2"><button class="b" id="mPh">' + esc(t('photo')) + '</button><button class="b" id="mHe">' + esc(t('help')) + '</button><button class="b" id="mNw">' + esc(t('newg')) + '</button><a class="b" href="/games/">' + esc(t('more')) + '</a><button class="b" id="mTi">' + esc(t('m_start')) + '</button><a class="b" id="mEx" href="/games/">' + esc(t('m_exit')) + '</a></div><select id="mLang" aria-label="Language">' + opts() + '</select><small>' + esc(t('about')) + '</small>', [[t('back'), close, 'gold']]);
  $('mQ').onchange = e => { LS.set('amn_city_hq', e.target.checked ? '1' : '0'); LS.set('amn_city_lite', '0'); W.quality(e.target.checked); W.pc = null; }; $('mPh').onclick = photo; $('mHe').onclick = help; $('mNw').onclick = ask; $('mTi').onclick = () => { const url = new URL(location.href); url.searchParams.delete('mode'); location.assign(url.href); }; $('mLang').onchange = async e => { await setLang(e.target.value); menu(); };
}
async function photo() { close(); W.hints([]); W.hover(null); share(W.shot(), t('title')); }
async function share(u, name) {
  const im = new Image(); await new Promise(r => { im.onload = r; im.src = u; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'), z = Math.max(20, c.width / 42); g.drawImage(im, 0, 0); g.font = '600 ' + z + 'px "Cormorant Garamond",serif'; g.fillStyle = 'rgba(255,255,255,.92)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillText(name + ' · amnetwork.io', z, c.height - z);
  c.toBlob(async b => { const f = new File([b], 'amanah-city.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .9);
}
// ——— the round pad and the view of the life mode
function lifeInput(c) {
  const P = new Map(), ok = () => mode === 'life' && life.ready && !life.phone?.detachInput && !modal && !life.st?.en && !life.st?.halt, pad = $('stick'), nub = pad.firstElementChild, keys = new Set(); let two = null, mv = 0, st = null, lt = 0, pid = null; const set = (x, y) => { life.st.stick = [x, y]; nub.style.transform = 'translate(' + x * 38 + 'px,' + y * 38 + 'px)'; }, padAt = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .38), y = (e.clientY - r.top - r.height / 2) / (r.height * .38), l = Math.max(1, Math.hypot(x, y)); set(x / l, y / l); };
  pad.addEventListener('pointerdown', e => { if (!ok()) return; pid = e.pointerId; pad.setPointerCapture(pid); padAt(e); e.preventDefault(); }); pad.addEventListener('pointermove', e => { if (e.pointerId === pid) padAt(e); }); const off = e => { if (e.pointerId !== pid) return; pid = null; if (life.st) set(0, 0); }; pad.addEventListener('pointerup', off); pad.addEventListener('pointercancel', off);
  c.addEventListener('pointerdown', e => { if (!ok()) return; c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { mv = 0; st = [e.clientX, e.clientY]; } else { two = null; mv = 99; } });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || mode !== 'life' || !life.st) return; still = 0; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; mv = Math.max(mv, Math.hypot(e.clientX - st[0], e.clientY - st[1])); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (two) { life.st.zoom(two[0] / Math.max(20, d)); let q = g - two[1]; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; if (life.mk) { life.st.c.ta += q; life.st.c.a += q; } } two = [d, g]; return; } if (mv > 7) life.mk ? (e.buttons === 2 || e.shiftKey ? life.st.look(dx, dy) : life.st.pan(dx, dy)) : life.st.look(dx, dy); });
  const up = e => { if (!P.delete(e.pointerId)) return; two = null; if (P.size || !ok() || mv > 7 || e.type !== 'pointerup' || e.button) return; life.tap(e.clientX, e.clientY); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { if (mode !== 'life' || !life.st) return; e.preventDefault(); life.st.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004)); }, { passive: false });
  const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, go = () => { if (life.st) set((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0)); }; addEventListener('keydown', e => { if (mode !== 'life') return; if (e.key === 'Escape' && modal && !['ev', 'day'].includes(modal)) { close(); return; } if (!ok() || e.target.closest?.('input,textarea,select')) return; if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && life.hands.key(e.code, true) || e.repeat && life.hands.mode === 'car' && K[e.code]) { e.preventDefault(); return; } if (K[e.code]) { keys.add(K[e.code]); go(); e.preventDefault(); } }); addEventListener('keyup', e => { life.hands?.key(e.code, false); if (K[e.code] && keys.delete(K[e.code])) go(); }); const release = () => {
    keys.clear(); P.clear(); pid = two = null; mv = 99;
    life.hands?.release(); go();
  };
  life.releaseInput = release;
  addEventListener('blur', release);
  addEventListener('pagehide', release);
  matchMedia('(orientation:portrait)').addEventListener('change', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
}
// ——— Zakat requests: check first, then decide
function zakat() {
  const card = r => { const c = checked[r.id]; return '<div class="card rq' + (c === 2 ? (r.ok ? ' yes' : ' nope') : '') + '"><p>' + esc(t(r.k)) + '</p><small>' + esc(c === 2 ? (r.ok ? t('zk_true', { c: t('c_' + r.c) }) : t('zk_false')) : c === 1 ? t('zk_checking') : t('zk_un')) + '</small><div class="rq-b">' + (c === 2 ? '' : '<button class="b gold" data-a="c" data-i="' + r.id + '"' + (c === 1 ? ' disabled' : '') + '>' + esc(t('zk_check')) + '</button>') + '<button class="b' + (c === 2 && r.ok ? ' gold' : '') + '" data-a="h" data-i="' + r.id + '">' + esc(t('zk_help', { n: num(r.n) })) + '</button><button class="b' + (c === 2 && !r.ok ? ' gold' : '') + '" data-a="n" data-i="' + r.id + '">' + esc(t('zk_no')) + '</button></div></div>'; };
  const has = S.count(s).zakat, y = $('dlg').querySelector('.dlg-in')?.scrollTop || 0; open('<h2>' + esc(t('zk')) + '</h2>' + (has ? '<div class="fund"><span>' + esc(t('fund')) + '</span><b>' + num(s.fund) + '</b></div>' + (s.fund < 120 ? '<button class="b" id="zGift">' + esc(t('w_give', { n: num(S.GIFT) })) + ' · ' + esc(t('money')) + '</button>' : '') + '<p class="mut">' + esc(t('zk_intro')) + '</p>' + (s.reqs.length ? s.reqs.map(card).join('') : '<p>' + esc(t('zk_none')) + '</p>') : '<p>' + esc(t('d_zakat')) + '</p>') + '<div class="card real"><p>' + esc(t('real_t')) + '</p><a class="b" href="/givers/">' + esc(t('real')) + '</a></div>', [[t('back'), close, 'gold']], 'zk'); $('dlg').firstChild.scrollTop = y;
  if ($('zGift')) $('zGift').onclick = () => { const r = S.gift(s); if (r) toast(t('t_' + r), 'bad'); save(); hud(); zakat(); };
  $('dlg').querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { const id = +b.dataset.i, a = b.dataset.a; if (a === 'c') { checked[id] = 1; zakat(); setTimeout(() => { checked[id] = 2; if (modal === 'zk') zakat(); }, 1300); return; } const r = S.answer(s, id, a === 'h'); if (r === 'empty') { toast(t('zk_empty'), 'bad'); return; } buzz(10); toast(t('zk_' + r), r === 'ok' || r === 'right' ? 'good' : 'bad'); save(); hud(); zakat(); }; });
}
// ——— economy
function eco() {
  const q = S.stats(s), L = q.line, row = (k, v) => v ? '<li><span>' + esc(t('eco_' + k)) + '</span><b>' + sgn(v) + '</b></li>' : '', H = s.hist, y = $('dlg').querySelector('.dlg-in')?.scrollTop || 0; let chart = '';
  if (H.length > 2) { const m = H.map(h => h[0]), lo = Math.min(0, ...m), hi = Math.max(100, ...m), X = i => 8 + i * 304 / (H.length - 1), Yy = v => 92 - (v - lo) / (hi - lo) * 80, P = m.map((v, i) => X(i).toFixed(1) + ' ' + Yy(v).toFixed(1)); chart = '<figure><figcaption>' + esc(t('eco_chart')) + '</figcaption><svg viewBox="0 0 320 100" role="img" aria-label="' + esc(t('eco_chart')) + '"><defs><linearGradient id="eg" x2="0" y2="1"><stop stop-color="#d9b75a" stop-opacity=".45"/><stop offset="1" stop-color="#d9b75a" stop-opacity="0"/></linearGradient></defs><path d="M8 ' + Yy(lo) + 'L' + P.join('L') + 'L312 ' + Yy(lo) + 'z" fill="url(#eg)"/><path d="M' + P.join('L') + '" fill="none" stroke="#f3dc97" stroke-width="2.200" stroke-linejoin="round"/><circle cx="312" cy="' + Yy(m[m.length - 1]).toFixed(1) + '" r="3.600" fill="#f3dc97"/></svg><div class="ax"><span>' + num(m[0]) + '</span><b>' + num(m[m.length - 1]) + '</b></div></figure>'; }
  const seg = (k, v, names) => '<div class="seg" role="group">' + names.map((x, i) => '<button data-k="' + k + '" data-v="' + i + '" aria-pressed="' + (v === i) + '"' + (s.locked ? ' disabled' : '') + '>' + x + '</button>').join('') + '</div>', pip = i => '<i class="pip">' + '●'.repeat(i) + '○'.repeat(2 - i) + '</i>';
  open('<h2>' + esc(t('eco')) + '</h2>' + (s.locked ? '<p class="warn">' + esc(t('eco_locked')) + '</p>' : '') + '<div class="fund"><span>' + esc(t('eco_total')) + '</span><b class="' + (q.income < 0 ? 'neg' : '') + '">' + sgn(q.income) + '</b></div>' + chart + '<div class="store">' + [['mats', s.mats, q.mats], ['food', s.food, (q.food - q.pop) * .25], ['goods', s.goods, q.made - q.sold], ['power', q.spare, 0]].filter(x => x[0] !== 'goods' || s.lvl > 3).map(x => '<div>' + svg(x[0], 20) + '<span>' + esc(t(x[0])) + '</span><b>' + num(x[1]) + '</b><small>' + (x[2] ? sgn(x[2]) : '') + '</small></div>').join('') + '</div>' +
    '<h3>' + esc(t('eco_fee')) + '</h3>' + seg('fee', s.fee, [0, 1, 2].map(i => esc(t('eco_fee' + i)))) + (s.lvl > 2 ? ['edu', 'health', 'roads'].map(k => '<div class="pr"><span>' + esc(t('eco_' + k)) + '</span>' + seg(k, s.prog[k], [0, 1, 2].map(pip)) + '</div>').join('') : '') + '<small>' + esc(t('eco_hint')) + '</small><h3>' + esc(t('eco_in')) + '</h3><ul class="ln">' + row('fee', L.fee) + row('rent', L.rent) + row('goods', L.goods) + row('waqf', L.waqf) + row('reg', L.reg) + row('trade', L.trade) + '</ul><h3>' + esc(t('eco_out')) + '</h3><ul class="ln out">' + row('up', L.up) + row('prog', L.prog) + '</ul><div class="card"><b>' + esc(t('ln')) + '</b><p>' + esc(s.loan > 0 ? t('ln_left', { n: num(s.loan) }) : t('ln_t', { n: num(S.LOAN) })) + '</p>' + (s.loan > 0 ? '' : '<button class="b" id="mLn">' + esc(t('ln_take')) + '</button>') + '</div>', [[t('back'), close, 'gold']], 'eco'); $('dlg').firstChild.scrollTop = y;
  $('dlg').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { const v = +b.dataset.v; b.dataset.k === 'fee' ? s.fee = v : s.prog[b.dataset.k] = v; buzz(6); save(); hud(); eco(); }; }); if ($('mLn')) $('mLn').onclick = () => { S.borrow(s); save(); hud(); eco(); };
}
// ——— levels
const taskText = x => x.k.startsWith('b_') ? t(x.k) : t('q_' + x.k, { n: num(x.n) });
const levelText = () => t('lvl', { n: s.level }) + ' / ' + S.LEVELS;
function level() {
  const L = S.tasks(s), nx = s.lvl < 6 ? Object.keys(S.OPEN).filter(k => S.OPEN[k] === s.lvl + 1) : []; open('<div class="lv-h">' + medal(s.level, 58) + '<div><small>' + esc(levelText()) + '</small><h2>' + esc(t('L' + s.lvl)) + '</h2></div></div><p class="mut">' + esc(t('Ld' + s.lvl)) + '</p><h3>' + esc(t('tasks')) + '</h3><ul class="tk">' + L.map(x => '<li class="' + (x.ok ? 'ok' : '') + '"><i>' + (x.ok ? svg('ok', 18) : '') + '</i><span>' + esc(taskText(x)) + (x.n && !x.ok ? '<em><u style="width:' + Math.round(x.v / x.n * 100) + '%"></u></em>' : '') + '</span>' + (x.n && !x.ok ? '<b>' + num(x.v) + '/' + num(x.n) + '</b>' : '') + '</li>').join('') + '</ul>' + (nx.length ? '<h3>' + esc(t('lv_lock', { n: S.firstLevel(s.lvl + 1) }) + ' · ' + t('L' + (s.lvl + 1))) + '</h3><div class="nx">' + nx.map(k => '<div>' + (thumbs[k] ? '<img src="' + thumbs[k] + '" alt="" width="54" height="54">' : '') + '<span>' + esc(t('b_' + k)) + '</span></div>').join('') + '</div>' : ''), [[t('back'), close, 'gold']], 'lvl');
}
const medal = (n, z) => '<span class="medal" style="--z:' + z + 'px"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 3l7.900 7.300 10.800-.4.9 10.700L58 30l-8.400 9.400-.9 10.700-10.800-.4L30 57l-7.900-7.300-10.800.4-.9-10.700L2 30l8.400-9.400.9-10.700 10.800.4z"/></svg><b>' + n + '</b></span>';
function rise() {
  const before = s.level, l = S.levelUp(s);
  if (!l) {
    if (before !== s.level) {
      save(); hud(); spots(); $('areas').querySelector('i').textContent = areaCount();
      toast(levelText() + (S.districts.some(d => d.level === s.level) ? ' · ' + planning[lang].map + ' ' + areaCount() : ''), 'good');
    }
    return false;
  }
  busy = 1; close0(); pickTool(null); save(); hud(); go('city', true); W.wave(); buzz([20, 60, 30]); $('hud').classList.add('off'); $('bar').classList.add('off'); W.view.ta += 1.1; W.view.td = Math.min(W.view.td, 230);
  setTimeout(() => { $('hud').classList.remove('off'); $('bar').classList.remove('off'); bar(); hud(); const done = l === 7, nw = Object.keys(S.OPEN).filter(k => S.OPEN[k] === l);
    open('<div class="lvup">' + medal(s.level, 104) + '<small>' + esc(done ? t('yr_ok') : levelText()) + '</small><h2>' + esc(done ? t('fin') : t('L' + l)) + '</h2><p>' + esc(done ? t('fin_t') : t('Ld' + l)) + '</p></div>' + (nw.length ? '<h3>' + esc(t('lv_open')) + '</h3><div class="nx">' + nw.map(k => '<div>' + (thumbs[k] ? '<img src="' + thumbs[k] + '" alt="" width="64" height="64">' : '') + '<span>' + esc(t('b_' + k)) + '</span></div>').join('') + '</div>' : '') + (done ? '<a class="b" href="/givers/">' + esc(t('real')) + '</a>' : ''), [[t('lv_go'), () => { busy = 0; close(); if (l === 5) go('country'); if (l === 6) go('world'); }, 'gold']], 'up'); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 300 : 2700); return true;
}
const close0 = () => { modal = null; $('dlg').hidden = true; $('dlg').innerHTML = ''; };
// ——— elections
function council() {
  const v = s.vote; if (!v) return; const ps = v.prom, left = Math.max(0, v.at - s.month), head = '<h2>' + esc(t(v.nat ? 'vote_nat' : 'vote')) + '</h2><p class="big">' + esc(t('vote_in', { n: left })) + '</p>';
  if (ps.length) { open(head + '<h3>' + esc(t('vote_made')) + '</h3><ul class="tk">' + ps.map(p => { const k = S.kept(s, p); return '<li class="' + (k ? 'ok' : '') + '"><i>' + (k ? svg('ok', 18) : '') + '</i><span>' + esc(t('p_' + p)) + '</span></li>'; }).join('') + '</ul>', [[t('back'), close, 'gold']], 'vote'); return; }
  const ch = new Set(); open(head + '<h3>' + esc(t('vote_prom')) + '</h3><div class="pm">' + S.PROM.map(p => '<button data-p="' + p + '" aria-pressed="false">' + esc(t('p_' + p)) + '</button>').join('') + '</div>', [[t('vote_start'), () => { if (S.promise(s, [...ch])) { buzz(12); save(); hud(); council(); } }, 'gold'], [t('back'), close]], 'vote'); const ok = $('dlg').querySelector('.dlg-b .gold'); ok.disabled = true;
  $('dlg').querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const p = b.dataset.p; if (ch.has(p)) ch.delete(p); else if (ch.size < 2) ch.add(p); $('dlg').querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', ch.has(x.dataset.p))); ok.disabled = ch.size !== 2; }; });
}
function voteDay() {
  const nat = s.vote.nat, r = S.election(s); save(); busy = 1; open('<h2>' + esc(t('vote_day')) + '</h2>' + (r.by ? '<div class="by">' + r.by.map((x, i) => '<div><span>' + esc(t('R' + (i + 1))) + '</span><i><u data-w="' + x + '"></u></i><b>' + x + '%</b></div>').join('') + '</div>' : '') + '<div class="duel"><div><span>' + esc(t('vote_you')) + '</span><b data-n="' + r.you + '">0%</b></div><div><span>' + esc(t('vote_rival')) + '</span><b data-n="' + (100 - r.you) + '">0%</b></div><i><u data-w="' + r.you + '"></u></i></div><div id="vRes" class="off"><h3>' + esc(t(r.win ? 'vote_win' : 'vote_lose')) + '</h3><p>' + esc(t(r.win ? 'vote_win_t' : 'vote_lose_t')) + '</p>' + (r.res.length ? '<ul class="tk">' + r.res.map(x => '<li class="' + (x[1] ? 'ok' : 'no') + '"><i>' + (x[1] ? svg('ok', 18) : svg('x', 16)) + '</i><span>' + esc(t('p_' + x[0])) + '</span><b>' + esc(t(x[1] ? 'vote_kept' : 'vote_broken')) + '</b></li>').join('') + '</ul>' : '') + '</div>', [[t('lv_go'), () => { busy = 0; close(); }, 'gold']], 'day' + (nat ? ' nat' : ''));
  const d = $('dlg'), t0 = performance.now(), D = 2600; d.querySelector('.dlg-b .gold').disabled = true; const step = n => { if (!d.querySelector('#vRes')) return; const u = Math.min(1, (n - t0) / D), e = 1 - Math.pow(1 - u, 3); d.querySelectorAll('[data-w]').forEach(x => { x.style.width = x.dataset.w * e + '%'; }); d.querySelectorAll('[data-n]').forEach(x => { x.textContent = Math.round(x.dataset.n * e) + '%'; }); if (u < 1) requestAnimationFrame(step); else { $('vRes').classList.remove('off'); d.querySelector('.dlg-b .gold').disabled = false; buzz(r.win ? [20, 50, 20] : 40); if (r.win) W.wave(); hud(); } }; requestAnimationFrame(step);
}
// ——— a decision with consequences
function decision() {
  const e = s.ev; if (!e) return; const v = { c: t('N' + e.c), a: t('N' + e.a), b: t('N' + e.b) }; open('<small class="kick">' + esc(t('ev')) + '</small><p class="evt">' + esc(t(e.k, v)) + '</p><div class="pm">' + 'abc'.slice(0, S.choices(e.k)).split('').map((x, i) => '<button data-c="' + i + '">' + esc(t(e.k + x, v)) + '</button>').join('') + '</div>', [], 'ev');
  $('dlg').querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { const r = S.decide(s, +b.dataset.c); buzz(10); save(); hud(); close(); toast(t('o_' + r), r === 'good' ? 'good' : r === 'bad' ? 'bad' : ''); }; });
}
// ——— city, country, world
function go(v, quick) {
  if (v === view) return; const swap = () => { view = v; pickTool(null); if (v !== 'city') { const m = maps[v] ||= new (v === 'country' ? Country : Globe)(W, W.env.texture); m.size(); m.set(s); Object.assign(m.v, { d: m.v.td * 1.7 }); W.active = m; } else { W.active = null; Object.assign(W.view, { d: 560 }); } pick2 = 0; $('bar').classList.toggle('map', v !== 'city'); $('hud').classList.toggle('map', v !== 'city'); hud(); sheet(); pins(true); };
  if (quick) { swap(); return; } const w = $('wipe'); w.classList.add('on'); if (view === 'city') W.view.td = 620; setTimeout(() => { swap(); setTimeout(() => w.classList.remove('on'), 120); }, 520);
}
function sheet() {
  const b = $('sheet'); if (mode !== 'play' || view === 'city') { b.hidden = true; return; } b.hidden = false; const bn = (a, x, sub, on, cls = '') => '<button class="b ' + cls + '" data-do="' + a + '"' + (on ? '' : ' disabled') + '><span>' + esc(x) + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>', cost = (c, m) => num(c) + (m ? ' · ' + m + ' ' + svg('mats', 13) : '');
  if (view === 'country') {
    if (!pick2) { b.innerHTML = '<p>' + esc(t('r_intro')) + '</p>'; return; } const r = s.reg[pick2 - 1], R = S.REG[pick2 - 1];
    b.innerHTML = '<div class="sh-h"><h2>' + esc(t('R' + pick2)) + '</h2><button class="xx" aria-label="' + esc(t('close')) + '">' + svg('x', 20) + '</button></div><div class="meter"><i><u class="' + (r.need > 25 ? 'hi' : r.need > 12 ? 'md' : '') + '" style="width:' + Math.min(100, r.need * 2) + '%"></u></i><span>' + esc(t('r_need', { n: Math.round(r.need) })) + '</span></div><p class="mut">' + esc(t('r_people', { n: R.pop })) + ' · ' + esc(t('r_gives', { x: t(R.gives) })) + '</p><div class="acts">' + Object.keys(S.PROJ).map(k => { const c = S.cost(s, k); return bn(k, r.p[k] ? '✓ ' + t('r_' + k) : t('r_' + k), r.p[k] ? esc(t('r_done')) : k !== 'road' && !r.p.road ? esc(t('r_first')) : cost(...c), !r.p[k] && (k === 'road' || r.p.road), r.p[k] ? 'did' : ''); }).join('') + bn('zk', t('zk_help', { n: num(S.RAID) }), esc(t('fund')) + ': ' + num(s.fund), s.fund >= S.RAID && r.need >= 3) + '</div>';
  } else {
    const fund = '<div class="wf"><b>' + esc(t('w_fund')) + '</b><i><u style="width:' + s.fundw / S.FUND * 100 + '%"></u></i><small>' + num(s.fundw) + ' / ' + num(S.FUND) + '</small></div>';
    if (!pick2) { b.innerHTML = '<p>' + esc(t(S.count(s).embassy ? 'w_intro' : 'w_noemb')) + '</p>' + fund + '<p class="mut">' + esc(t('w_fund_t')) + '</p><div class="acts">' + bn('fund', s.fundw >= S.FUND ? '✓ ' + t('r_done') : t('w_give', { n: num(S.SHARE) }), '', s.fundw < S.FUND && s.nat.filter(n => n.treaty).length >= 4, 'gold') + '</div>'; } else {
      const n = s.nat[pick2 - 1], N = S.NAT[pick2 - 1], em = S.count(s).embassy, tw = n.talk - s.month, aw = (n.aid || 0) - s.month; b.innerHTML = '<div class="sh-h"><h2>' + esc(t('N' + pick2)) + '</h2><button class="xx" aria-label="' + esc(t('close')) + '">' + svg('x', 20) + '</button></div><div class="meter"><i><u class="' + (n.rel < 40 ? 'hi' : n.rel < 60 ? 'md' : '') + '" style="width:' + n.rel + '%"></u></i><span>' + esc(t('w_rel')) + ': ' + Math.round(n.rel) + '</span></div><p class="mut">' + (em ? esc(n.deal && n.low ? t('w_low', { x: t(N.want) }) : t('w_wants', { x: t(N.want) })) : esc(t('w_noemb'))) + '</p><div class="acts">' +
        bn('talk', t('w_talk'), tw > 0 ? esc(t('eta', { n: tw })) : num(S.TALK), em && tw <= 0) + bn('aid', t('w_aid'), aw > 0 ? esc(t('eta', { n: aw })) : num(S.AID), em && aw <= 0) + bn('deal', (n.deal ? '✓ ' : '') + t('w_deal'), n.deal ? esc(t('w_signed')) : n.rel < S.TRADE ? esc(t('w_need', { n: S.TRADE })) : '', em && !n.deal && n.rel >= S.TRADE, n.deal ? 'did' : '') + bn('treaty', (n.treaty ? '✓ ' : '') + t('w_treaty'), n.treaty ? esc(t('w_signed')) : n.rel < S.FRIEND ? esc(t('w_need', { n: S.FRIEND })) : '', em && !n.treaty && n.rel >= S.FRIEND, n.treaty ? 'did' : '') + '</div>'; }
  }
  const x = b.querySelector('.xx'); if (x) x.onclick = () => { pick2 = 0; W.active.home?.(); sheet(); };
  b.querySelectorAll('[data-do]').forEach(e => { e.onclick = () => { const k = e.dataset.do, r = view === 'country' ? (k === 'zk' ? S.help(s, pick2) : S.project(s, pick2, k)) : k === 'fund' ? S.give(s) : S[k](s, pick2); if (r) { toast(r === 'low' ? t('w_low', { x: t(S.NAT[pick2 - 1].want) }) : r === 'mats' || r === 'money' ? t('t_' + r) : r === 'empty' ? t('zk_empty') : t('w_wait', { n: '…' }), 'bad'); return; } buzz(14); W.active.set(s); save(); hud(); sheet(); if (!rise()) return; }; });
}
function pins(force) {
  const box = $('marks'); if (mode !== 'play' || view === 'city') return; if (force) box.innerHTML = ''; const m = W.active; if (!m) return;
  for (const p of m.pins(s)) { let e = $('pin' + p.id); const nat = view === 'world', name = p.id ? t((nat ? 'N' : 'R') + p.id) : t('title'), v = p.id ? (nat ? Math.round(s.nat[p.id - 1].rel) : Math.round(s.reg[p.id - 1].need) + '%') : '', lv = !p.id ? 'cap' : nat ? (s.nat[p.id - 1].rel < 40 ? 'hi' : s.nat[p.id - 1].rel < 60 ? 'md' : 'lo') : s.reg[p.id - 1].need > 25 ? 'hi' : s.reg[p.id - 1].need > 12 ? 'md' : 'lo'; if (!e) { e = document.createElement('button'); e.id = 'pin' + p.id; e.onclick = () => { if (!p.id) { go('city'); return; } pick2 = p.id; m.look(p.id); buzz(6); sheet(); pins(); }; box.append(e); } const h = esc(name) + (v !== '' ? '<b>' + v + '</b>' : ''); if (e.dataset.h !== h + lv + (pick2 === p.id)) { e.dataset.h = h + lv + (pick2 === p.id); e.innerHTML = h; e.w = 0; e.className = 'pin ' + lv + (pick2 && pick2 === p.id ? ' sel' : ''); } const hw = (e.w ||= e.offsetWidth) / 2 + 6; e.style.transform = 'translate(' + Math.min(innerWidth - hw, Math.max(hw, p.at[0])).toFixed(1) + 'px,' + p.at[1].toFixed(1) + 'px) translate(-50%,-100%)'; e.hidden = !p.at[2]; }
}
// ——— panels
const zoneType = k => k?.startsWith('zone-') ? k.slice(5) : null;
const areaCount = () => S.districts.filter(d => d.level <= s.level).length + '/9';
function planner() {
  const l = planning[lang], count = Array(9).fill(0);
  for (const k in s.tiles) count[S.district(...S.coords(k)).id]++;
  const here = S.district(...(W.pick(innerWidth / 2, innerHeight / 2) || []))?.id;
  const cells = S.districts.map(d => {
    const locked = d.level > s.level;
    const caption = locked ? svg('lock', 14) + num(d.level) : count[d.id] ? svg('city', 15) + num(count[d.id]) : ['↖','↑','↗','←','◎','→','↙','↓','↘'][d.id];
    return '<button data-area="' + d.id + '" aria-label="' + esc(l.map + ' ' + (d.id + 1) + ' · ' + t('lvl', { n: d.level })) +
      '" style="display:grid;place-items:center;border:1px solid #fff4;background:transparent;box-shadow:' + (here === d.id ? 'inset 0 0 0 2px #f4ce76' : 'none') + ';color:' + (locked ? '#cbdacf' : '#fff') + '"><span style="display:flex;align-items:center;gap:4px;padding:4px 6px;border-radius:8px;background:#082418cf;font-size:12px">' + caption + '</span></button>';
  }).join('');
  const types = S.zones.map(k => {
    const locked = s.lvl < S.OPEN[k];
    return '<button class="b" data-zone="' + k + '" style="padding:6px 2px;display:grid;justify-items:center;gap:2px;border-top:3px solid ' + colors[k] + ';font-size:13px">' +
      (thumbs[k] ? '<img src="' + thumbs[k] + '" width="44" height="44" alt="">' : '') +
      '<b>' + esc(l[k]) + '</b><small>' + (locked ? svg('lock', 12) + S.firstLevel(S.OPEN[k]) : num(S.price(s, k)) + ' · ' + svg('mats', 12) + S.MATS[k]) + '</small></button>';
  }).join('');
  const tracks = '19fr 26fr 19fr';
  const need = localNeeds[lang];
  const shortages = S.districtNeeds(s).map((gaps, i) => {
    if (!gaps.length) return '';
    const rows = gaps.map(({ kind, missing, tool, units }) => {
      const lock = S.OPEN[tool] > s.lvl ? ' · ' + t('lvl', { n: S.firstLevel(S.OPEN[tool]) }) : '';
      return '<button class="b" data-area="' + i + '" data-fix="' + tool +
        '" style="width:100%;margin:4px 0;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px">' +
        '<span>' + esc(kind === 'power' ? t('power') : need[kind]) + ' −' + num(missing) + '</span>' +
        '<b style="color:#ffda86">' + esc(t('b_' + tool)) + ' × ' + num(units) + esc(lock) + '</b></button>';
    });
    return '<h3>' + esc(t('tw_dist', { n: num(i + 1) })) + '</h3>' + rows.join('');
  }).join('');
  open('<h2>' + esc(l.map) + ' · ' + areaCount() + '</h2><p class="mut">' + esc(l.choose) + '</p>' +
    '<div dir="ltr" style="position:relative;width:min(100%,32vh,320px);min-width:240px;aspect-ratio:1;margin:auto;border-radius:15px;overflow:hidden">' +
    '<canvas id="districtMap" style="position:absolute;inset:0;width:100%;height:100%"></canvas>' +
    '<div style="position:absolute;inset:0;display:grid;grid-template-columns:' + tracks + ';grid-template-rows:' + tracks + '">' + cells + '</div></div>' +
    (shortages ? '<details id="districtNeeds"><summary style="cursor:pointer;padding:10px 0;color:#ffda86">' + esc(need.title) + '</summary>' + shortages + '</details>' : '') +
    '<h3>' + esc(l.zone) + '</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' + types + '</div><p class="mut">' + esc(l.drag) + '</p>', [[t('back'), close], [projects[lang].title, () => projectPanel(), 'gold']]);
  drawDistricts($('districtMap'), s);
  $('dlg').querySelectorAll('[data-area]').forEach(b => b.onclick = () => {
    const d = S.districts[+b.dataset.area];
    if (d.level > s.level) return toast(t('lv_lock', { n: d.level }));
    const fix = b.dataset.fix;
    if (fix && S.OPEN[fix] > s.lvl) return toast(t('lv_lock', { n: S.firstLevel(S.OPEN[fix]) }));
    close0(); fling = null; still = 0; W.focusDistrict(d); pickTool(fix || null);
  });
  $('dlg').querySelectorAll('[data-zone]').forEach(b => b.onclick = () => {
    const k = b.dataset.zone;
    if (s.lvl < S.OPEN[k]) return toast(t('lv_lock', { n: S.firstLevel(S.OPEN[k]) }));
    close0(); pickTool('zone-' + k);
  });
}
function projectPanel(selected) {
  const l = projects[lang], areas = S.districtServices(s);
  const ids = Object.keys(s.tiles).filter(id => Object.hasOwn(S.wings, s.tiles[id].t));
  if (!ids.length) return open('<h2>' + esc(l.title) + '</h2><p>' + esc(l.empty) + '</p>', [[t('back'), planner]]);
  const id = selected || ids.find(k => [1, 2].includes(s.tiles[k].wing)) || ids[0];
  const q = S.wingPlan(s, id), type = s.tiles[id].t, area = areas[q.area];
  const done = q.stage === 3, total = area[type], stock = (money, mats) =>
    svg('coin', 16) + ' ' + num(money) + ' · ' + svg('mats', 16) + ' ' + num(mats);
  const options = ids.map(k => {
    const b = s.tiles[k];
    return '<option value="' + k + '"' + (k === id ? ' selected' : '') + '>' + esc(l[b.t]) +
      ' (' + k.replace('_', ', ') + ') · ' + (b.wing || 0) + '/3</option>';
  }).join('');
  const steps = l.stages.map((label, i) => {
    const paid = i < q.stage;
    return '<div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;padding:7px 0;color:' +
      (paid ? '#8ee6ae' : i === q.stage ? '#ffda86' : 'inherit') + '"><b>' +
      (paid ? '✓' : i + 1) + ' ' + esc(label) + '</b><span>' + stock(...S.wings[type].costs[i]) + '</span></div>';
  }).join('');
  const needs = q.needs.map(k => k === 'power' ? t('b_solar') + ' / ' + t('b_wind') :
    k === 'uni' ? t('b_uni') + ' (' + l.city + ')' : t('b_' + k));
  if (s.money < q.money && !done) needs.push(t('t_money'));
  if (s.mats < q.mats && !done) needs.push(t('t_mats'));
  const finalNeed = type === 'school' ? t('b_park') : t('b_uni') + ' (' + l.city + ')';
  const buttons = [[t('back'), close]];
  if (q.payable) buttons.push([l.pay, () => {
    if (!S.advanceWing(s, id, q.stage)) return projectPanel(id);
    W.put(id, s.tiles[id], false);
    save(); hud(); prices(); buzz(16);
    projectPanel(id);
  }, 'gold']);
  open('<h2>' + esc(l.title) + '</h2><select id="wingSite" aria-label="' + esc(l.title) +
    '" style="width:100%;padding:10px;border-radius:10px;background:#20382e;color:white;font:inherit">' + options + '</select>' +
    '<p>' + esc(t('tw_dist', { n: num(q.area + 1) })) + ' · ' + esc(t('pop')) + ' ' + num(area.residents) +
    '<br>' + esc(l.local) + ' ' + num(total) + (done ? '' : ' → ' + num(total + q.capacity)) +
    '<br>' + esc(l.short) + ' ' + num(Math.max(0, area.residents - total)) + '</p>' +
    (q.stage < 2 ? '<p class="mut">' + esc(l.stages[2]) + ' · ' + esc(finalNeed) + '</p>' : '') +
    '<progress style="width:100%;accent-color:#80dca2" max="3" value="' + q.stage + '"></progress>' + steps +
    '<p>' + esc(l.funds) + ' · ' + stock(s.money, s.mats) + '</p>' +
    (done ? '<b>✓ ' + esc(l.opened) + '</b>' : needs.length ? '<b>' + esc(l.missing) + '</b><p>' + esc(needs.join(' · ')) + '</p>' : ''),
    buttons, 'project');
  $('wingSite').onchange = e => projectPanel(e.target.value);
}
function zoneDialog(type, a, b) {
  const l = planning[lang], q = S.quoteZone(s, type, a, b);
  if (!q.plots) {
    W.hints([]);
    return toast(q.level ? t('lv_lock', { n: q.level }) : q.error === 'limit' ? l.limit : t('t_' + q.error), 'bad');
  }
  W.hints(q.plots);
  const confirm = () => {
    const error = S.zone(s, type, a, b);
    close0(); W.hints([]);
    if (error) return toast(t('t_' + error), 'bad');
    W.permits(s); buzz(15); after();
  };
  const buttons = [[t('no'), close]];
  if (!q.error) buttons.push([l.build, confirm, 'gold']);
  open('<h2 style="color:' + colors[type] + '">' + esc(l[type]) + ' × ' + num(q.plots.length) + '</h2><p>' +
    svg('coin', 18) + ' ' + num(q.money) + ' · ' + svg('mats', 18) + ' ' + num(q.mats) + '</p><p>' +
    esc(l.ready) + ' · ' + q.ready + '<br>' + esc(l.wait) + ' · ' + (q.plots.length - q.ready) + '</p><p class="mut">' +
    esc(l.pay + ' ' + l.undo) + '</p>' + (q.error ? '<b>' + esc(t('t_' + q.error)) + '</b>' : ''), buttons, 'zoning');
}
function bar() {
  const L = ORDER.filter(k => k === 'del' || !s || S.OPEN[k] <= s.lvl + 1); $('bar').innerHTML = '<div class="tip" id="tip" hidden></div><div class="tools" role="toolbar"><button id="areas" class="tool"><span class="ti">' + svg('country', 32) + '</span><b>' + esc(planning[lang].map) + '</b><i>' + areaCount() + '</i></button>' + L.map(k => { const lock = s && k !== 'del' && S.OPEN[k] > s.lvl; return '<button class="tool' + (lock ? ' lock' : '') + '" data-t="' + k + '" aria-pressed="false">' + (thumbs[k] ? '<img src="' + thumbs[k] + '" alt="" width="60" height="60">' : '<span class="ti">' + svg(I[k] ? k : 'city', 32) + '</span>') + '<b>' + esc(t('b_' + k)) + '</b><i></i></button>'; }).join('') + '</div>' + (s && s.lvl > 4 ? '<nav class="views">' + ['city', 'country', 'world'].filter(v => v !== 'world' || s.lvl > 5).map(v => '<button data-v="' + v + '">' + svg(v, 20) + '<span>' + esc(t('view_' + v)) + '</span></button>').join('') + '</nav>' : '');
  $('areas').onclick = planner;
  $('bar').querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { const k = b.dataset.t; if (b.classList.contains('lock')) { toast(t('lv_lock', { n: S.firstLevel(S.OPEN[k]) })); return; } pickTool(tool === k ? null : k); }; }); $('bar').querySelectorAll('[data-v]').forEach(b => { b.onclick = () => go(b.dataset.v); }); pickTool(tool);
}
function pickTool(k) { const z = zoneType(k); tool = k; line = null; W.hover(null); $('bar').querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', b.id === 'areas' ? !!z : b.dataset.t === k)); const p = $('tip'); if (!p) return; p.hidden = !k; if (k) { p.innerHTML = '<span><b>' + esc(z ? planning[lang][z] : t('b_' + k)) + '.</b> ' + esc(z ? planning[lang].drag : t('d_' + k)) + '</span><button aria-label="' + esc(t('close')) + '">' + svg('x', 20) + '</button>'; p.querySelector('button').onclick = () => pickTool(null); buzz(5); } spots(); prices(); }
function spots() {
  W.planning(s, tool);
  const list = [];
  // Only road neighbours can accept ordinary buildings. Empty districts
  // have no work here, even after all 4096 plots become accessible.
  if (tool && !zoneType(tool) && tool !== 'road' && tool !== 'del' && mode === 'play') {
    const seen = new Set();
    for (const id of W.roads.keys()) {
      const [x, z] = S.coords(id);
      for (const [dx, dz] of S.DIRS) {
        const i = x + dx, j = z + dz, k = S.key(i, j);
        if (seen.has(k)) continue;
        seen.add(k);
        const e = S.can(s, tool, i, j);
        if (!e || e === 'money' || e === 'mats') list.push([i, j]);
      }
    }
  }
  W.hints(list);
}
function prices() { if (mode !== 'play') return; $('bar').querySelectorAll('.tool').forEach(b => { const k = b.dataset.t; if (!k || k === 'del') return; const l = b.classList.contains('lock'), p = S.price(s, k), m = S.MATS[k] || 0; b.querySelector('i').innerHTML = l ? svg('lock', 13) + ' ' + S.firstLevel(S.OPEN[k]) : num(p) + (m ? '<s class="' + (m > s.mats ? 'no' : '') + '">' + svg('mats', 12) + m + '</s>' : ''); b.classList.toggle('poor', !l && (p > s.money || m > s.mats)); }); $('bar').querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view)); }
function hud() {
  if (mode !== 'play') return; const q = S.stats(s), n = s.reqs.length, a = S.advice(s, q), L = S.tasks(s, q), dn = L.filter(x => x.ok).length, now = L.find(x => !x.ok), prog = L.reduce((o, x) => o + (x.ok ? 1 : x.n ? x.v / x.n * .9 : 0), 0) / L.length;
  $('hud').innerHTML = '<div class="stats">' + [['people', num(q.pop), 'pop', t('pop')], ['coin', num(s.money), 'money', t('money'), t('month_plus', { n: (q.income >= 0 ? '+' : '−') + num(Math.abs(q.income)) })], ['need', num(s.needy), 'need', t('need')], ['trust', num(s.trust), 'trust', t('trust')]].map(x => '<div class="st st-' + x[2] + (x[2] === 'money' && q.income < 0 ? ' neg' : '') + '" title="' + esc(x[3]) + '">' + svg(x[0], 20) + '<span><b>' + x[1] + '</b><small>' + esc(x[2] === 'money' ? x[4] : x[3]) + '</small></span></div>').join('') + '</div>' +
    '<button class="lv" id="hLv">' + medal(s.level, 38) + '<span><b>' + esc(t('L' + s.lvl)) + '<em>' + dn + '/' + L.length + '</em></b><small>' + esc(now ? taskText(now) + (now.n ? ' · ' + num(now.v) + '/' + num(now.n) : '') : t(s.done ? 'fin' : 'lv_go')) + '</small><i><u style="width:' + Math.round(prog * 100) + '%"></u></i></span></button>' +
    '<div class="res">' + [['mats', s.mats], ['food', Math.round(q.food - q.pop)], ['power', q.spare], ...(s.lvl > 3 ? [['goods', s.goods]] : [])].map(x => '<span class="' + (x[1] < (x[0] === 'mats' ? 6 : 0) ? 'neg' : '') + '" title="' + esc(t(x[0])) + '">' + svg(x[0], 15) + (x[0] === 'food' || x[0] === 'power' ? sgn(x[1]) || '0' : num(x[1])) + '</span>').join('') + '</div>' +
    '<button class="adv adv-' + a + '" id="hAdv">' + esc(t('n_' + a)) + '</button><div class="side"><button class="ib" id="hSp" aria-label="' + esc(speed ? t('pause') : t('speed')) + '">' + svg(speed === 0 ? 'play' : speed === 1 ? 'pause' : 'fast') + '</button><button class="ib' + (n ? ' hot' : '') + '" id="hZk" aria-label="' + esc(t('zk')) + '">' + svg('need') + (n ? '<em>' + n + '</em>' : '') + '</button><button class="ib' + (q.income < 0 ? ' bad' : '') + '" id="hEc" aria-label="' + esc(t('eco')) + '">' + svg('eco') + '</button>' + (s.vote ? '<button class="ib' + (!s.vote.prom.length || s.vote.at - s.month < 2 ? ' hot' : '') + '" id="hVo" aria-label="' + esc(t('vote')) + '">' + svg('vote') + '</button>' : '') + '<button class="ib" id="hMe" aria-label="' + esc(t('menu')) + '">' + svg('menu') + '</button><small class="date">' + esc(t('year', { n: Math.floor(s.month / 12) + 1 })) + '<br>' + esc(month(s.month % 12)) + '</small></div>';
  $('hSp').onclick = () => { speed = speed === 1 ? 0 : speed === 0 ? 3 : 1; hud(); }; $('hZk').onclick = zakat; $('hEc').onclick = eco; if ($('hVo')) $('hVo').onclick = council; $('hMe').onclick = menu; $('hLv').onclick = level;
  $('hAdv').onclick = () => { const m = { home: 'home', jobs: s.lvl > 1 ? 'market' : 'work', food: 'farm', water: 'well', power: s.lvl > 3 ? 'wind' : 'solar', school: 'school', clinic: 'clinic', goods: 'factory', mats: 'work' }[a]; if (a === 'req') zakat(); else if (a === 'money') eco(); else if (a === 'vote') council(); else if (a === 'region') go('country'); else if (a === 'world') go('world'); else if (a === 'good') level(); else if (m) { if (view !== 'city') go('city', true); pickTool(S.count(s).road ? m : 'road'); document.querySelector('.tool[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } }; prices();
}
// ——— a month passes; what waits for the player is shown one by one
let queue = [], stay = 0, life = null, kid = null;
function next() { if (modal || busy || mode !== 'play') return; if (rise()) return; const q = queue.shift(); if (q) q(); }
function month1() {
  const events = S.tick(s);
  if (events.some(e => e[0] === 'built')) W.permits(s);
  for (const e of events) {
    if (e[0] === 'up' || e[0] === 'built') W.put(e[1], s.tiles[e[1]], true); else if (e[0] === 'left') toast(t('zk_wrong'), 'bad'); else if (e[0] === 'vote') queue.push(voteDay); else if (e[0] === 'ev') queue.push(decision); else if (e[0] === 'soon') toast(t('t_vote')); else if (e[0] === 'winter' || e[0] === 'spring') toast(t('s_' + e[0]));
    else if (e[0] === 'year') { const x = e[3] ? t('yr_t', { n: num(e[2]) }) : t('yr_no'); if (e[1] === 1 || !e[3] && s.lvl > 1) queue.push(() => open('<h2>' + esc(t('yr')) + '</h2><p>' + esc(x) + '</p>', [[t('yr_ok'), close, 'gold']])); else if (e[3]) toast(t('fund') + ': +' + num(e[2]), 'good'); } else { if (e[0] === 'rain') W.weather({ rain: 1 }); toast(t('e_' + e[0])); }
  }
  season(); if (view === 'city' && !modal) float(); if (W.active) W.active.set(s); save(); hud(); if (view !== 'city') sheet(); if (tool) spots(); next();
}
// money rising from markets and homes: the month's income made visible
function float() { const b = $('float'), L = Object.keys(s.tiles).filter(k => ['market', 'factory', 'port', 'home', 'station'].includes(s.tiles[k].t)); for (let n = 0; n < 5 && L.length; n++) { const k = L.splice(Math.floor(Math.random() * L.length), 1)[0], [i, j] = S.coords(k), [x, y, on] = W.screen(i, j, 14); if (!on || x < 20 || x > innerWidth - 20 || y < 160 || y > innerHeight - 170) continue; const e = document.createElement('span'); e.textContent = '+' + (s.tiles[k].t === 'home' ? Math.max(1, Math.round((s.tiles[k].p || 1) * 1.1)) : 26); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.animationDelay = n * .12 + 's'; b.append(e); setTimeout(() => e.remove(), 2200); } }
const lineTo = (a, b) => { const o = [], h = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), n = h ? b[0] - a[0] : b[1] - a[1], d = Math.sign(n) || 1; for (let k = 0; k !== n + d; k += d) o.push(h ? [a[0] + k, a[1]] : [a[0], a[1] + k]); return o; };
function put(k, i, j, quiet) {
  if (!S.unlocked(s, i, j)) {
    const area = S.district(i, j);
    if (!quiet) toast(area ? t('lv_lock', { n: area.level }) : t('t_far'), 'bad');
    return area ? 'district' : 'far';
  }
  if (zoneType(k)) return zoneDialog(zoneType(k), [i, j], [i, j]);
  if (k === 'del') {
    const id = S.key(i, j), pending = s.zones?.[id];
    if (S.remove(s, i, j)) {
      if (pending) W.permits(s); else W.drop(id);
      buzz(18); after();
    }
    return true;
  }
  const e = S.place(s, k, i, j); if (e) { if (!quiet) { toast(e === 'lock' ? t('lv_lock', { n: S.firstLevel(S.OPEN[k]) }) : t('t_' + e), 'bad'); buzz(30); } return e; } W.put(S.key(i, j), s.tiles[S.key(i, j)], true); buzz(9); after(); return '';
}
const after = () => { save(); hud(); spots(); next(); };
function tap(x, y) {
  const p = W.pick(x, y); if (!p) return; const [i, j] = p; if (!S.district(i, j)) { if (tool) toast(t('t_far'), 'bad'); return; }
  if (tool) { put(tool, i, j); return; }
  const id = S.key(i, j), b = s.tiles[id], z = s.zones?.[id];
  if (z) return toast(planning[lang][z.t] + ' · ' + (S.facing(s, i, j) < 0 ? planning[lang].wait : planning[lang].ready));
  if (b && Object.hasOwn(S.wings, b.t)) return projectPanel(id);
  if (b?.zone && b.t !== 'home') return toast(planning[lang][b.t] + ' · ' + t('b_' + b.t) + '. ' + t('d_' + b.t));
  if (!b || b.t === 'road') return;
  if (b.t !== 'home') return toast(t('b_' + b.t) + '. ' + t('d_' + b.t));
  const need = S.growthNeed(s, i, j);
  const hint = need === 'level' ? t('lv_lock', { n: S.firstLevel(b.l + 1) }) :
    need === 'pop' ? t('q_pop', { n: Math.ceil(S.CAP[b.l] * .8) }) : need ? t('b_' + need) : '';
  toast((b.zone ? planning[lang].home : t('b_home')) + ' · ' + t('pop') + ' ' + num(b.p) + '/' + S.CAP[b.l] + (hint ? ' · ↑ ' + hint : ''));
}
// ——— fingers and mouse
function input(c) {
  const P = new Map(); let moved = 0, two = null, st = null, lt = 0, vel = [0, 0, 0]; const A = () => W.active || W;
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => { if (mode !== 'play' || busy || modal) return; still = 0; fling = null; c.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (P.size === 1) { moved = 0; vel = [0, 0, performance.now()]; st = [e.clientX, e.clientY]; if ((tool === 'road' || zoneType(tool)) && e.button === 0 && view === 'city') { const p = W.pick(e.clientX, e.clientY); line = p && S.district(...p) ? { a: p, end: p, l: [p] } : null; } } else { line = null; W.hints([]); two = null; moved = 99; } });
  c.addEventListener('pointermove', e => {
    if (mode !== 'play' || modal) return; const p = P.get(e.pointerId);
    if (!p) { if (tool && e.pointerType === 'mouse') { const h = W.pick(e.clientX, e.clientY); W.hover(h && S.district(...h) ? h : null, h && (zoneType(tool) ? !S.quoteZone(s, zoneType(tool), h, h).error : !S.can(s, tool, ...h))); } return; }
    still = 0; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - st[0], e.clientY - st[1]));
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), g = Math.atan2(a.y - b.y, a.x - b.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (two) { A().zoom(two.d / Math.max(20, d)); let q = g - two.g; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; A().turn(q); A().pan(mx - two.mx, my - two.my); } two = { d, g, mx, my }; return; }
    if (p.b === 2 || p.b === 1 || e.ctrlKey) { line = null; W.hints([]); A().turn(-dx * .006); A().zoom(1 + dy * .004); return; }
    if (line) { const h = W.pick(e.clientX, e.clientY); if (h) {
      line.end = h;
      if (zoneType(tool)) W.hints(S.quoteZone(s, zoneType(tool), line.a, h).plots || []);
      else { line.l = lineTo(line.a, h).filter(q => S.district(...q)); W.hints(line.l.filter(q => S.unlocked(s, ...q))); }
    } return; }
    if (moved > 7) { A().pan(dx, dy); const n = performance.now(), k = Math.max(8, n - vel[2]); vel = [vel[0] * .6 + dx / k * 400, vel[1] * .6 + dy / k * 400, n]; }
  });
  const up = e => { if (!P.delete(e.pointerId) || mode !== 'play') return; two = null; if (P.size) return; if (line) {
    const { a, end, l } = line; line = null; W.hints([]);
    if (e.type !== 'pointerup' || modal) return;
    if (zoneType(tool)) return zoneDialog(zoneType(tool), a, end);
    const locked = l.find(q => !S.unlocked(s, ...q));
    if (locked) return toast(t('lv_lock', { n: S.district(...locked).level }), 'bad');
    if (l.length === 1) return put('road', ...l[0]);
    // A drag is one action. Rebuild hints, save and award a milestone once.
    let changed = false;
    for (const q of l) {
      const r = S.place(s, 'road', ...q);
      if (r === 'busy') continue;
      if (r) { toast(t('t_' + r), 'bad'); break; }
      const id = S.key(...q);
      W.put(id, s.tiles[id], true); changed = true;
    }
    if (changed) { buzz(9); after(); }
    return;
  }
    if (moved > 7) { if (performance.now() - vel[2] < 60 && Math.hypot(vel[0], vel[1]) > 120) fling = { x: vel[0], y: vel[1] }; return; } if (e.type !== 'pointerup' || e.button !== 0) return; const n = performance.now(); if (!tool && n - lt < 300) { A().zoom(.62); lt = 0; return; } lt = n; if (view === 'city') tap(e.clientX, e.clientY); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); still = 0; if (mode === 'play') A().zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0032)); }, { passive: false });
  addEventListener('keydown', e => { if (mode !== 'play') return; still = 0; if (e.key === 'Escape') { if (modal && !busy && modal !== 'ev') close(); else pickTool(null); } if (modal) return; const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k && !e.target.closest?.('button,select')) A().pan(...k); if (e.key === 'q') A().turn(.2); if (e.key === 'e') A().turn(-.2); if (e.key === ' ' && e.target === document.body) { e.preventDefault(); speed = speed ? 0 : 1; hud(); } });
}
// families who wait for help are marked above their homes
function marks() {
  if (view !== 'city') { pins(); return; } const box = $('marks'); if (mode !== 'play' || modal || tool || busy) { if (box.firstChild) box.innerHTML = ''; return; } const hs = Object.keys(s.tiles).filter(k => s.tiles[k].t === 'home'); if (!hs.length) { box.innerHTML = ''; return; }
  const want = new Set(s.reqs.map(r => 'k' + r.id)); [...box.children].forEach(e => { if (!want.has(e.id)) e.remove(); });
  for (const r of s.reqs) { let e = $('k' + r.id); if (!e) { e = document.createElement('button'); e.id = 'k' + r.id; e.className = 'mk'; e.innerHTML = svg('need', 20); e.setAttribute('aria-label', t('zk')); e.onclick = zakat; box.append(e); } const k = hs[(r.id * 7919) % hs.length], [i, j] = S.coords(k), [x, y, on] = W.screen(i, j, (W.meta[k]?.h || 8) + 2); e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; e.hidden = !on || y < 150 || y > innerHeight - 150 || x < 10 || x > innerWidth - 66; }
}
// ——— prayer time and rest: the game steps aside
let prayed = '';
function pauseChecks() {
  if (mode !== 'play' && mode !== 'life' || modal || busy) return; const n = new Date(), day = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  try { const c = JSON.parse(LS.get('amn_today_tim') || 'null'); if (c && c.day === day) for (const p of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) { const m = /(\d{1,2}):(\d{2})/.exec(c.t[p] || ''); if (!m) continue; const d = n.getHours() * 60 + n.getMinutes() - (+m[1] * 60 + +m[2]); if (d >= 0 && d < 10 && prayed !== day + p) { prayed = day + p; save(); open('<h2>' + esc(t('pray', { p: t('p_' + p) })) + '</h2><p>' + esc(t('pray_t')) + '</p>', [[t('back'), close, 'gold']]); return; } } } catch (e) {}
  if (played > 1800) { played = 0; save(); open('<h2>' + esc(t('rest')) + '</h2><p>' + esc(t('rest_t')) + '</p>', [[t('back'), close, 'gold']]); }
}
const wind = new OpeningWind(() => A('snd/n_leaves.mp3'));
function enterLife(m) {
  // Only an explicit start from the title, never a flight or an arrival.
  if (mode === 'title' && !document.hidden && navigator.userActivation?.isActive !== false)
    wind.start(window.AudioContext || window.webkitAudioContext, LS.get('amn_city_snd') !== '0');
  mode = m;
  document.body.classList.add('life');
  $('hud').hidden = $('bar').hidden = $('sheet').hidden = true;
  if (!history.state?.g) history.pushState({ g: 1 }, '');
}
let odd = 0;
function paceOpening(street, dt) {
  // The initial street frame has populated the local shadow map. While the
  // far map covers the aerial view, reuse the local one on standard quality.
  if (!W.high && street.sky3 && street.cam.position.y > 200)
    street.sh = Math.max(street.sh, .1);
  // Life.photo synchronously reads back WebGL for a decorative card. Use
  // the existing city cover on sustained slow frames, never for a lone hitch.
  if (!life.pano && dt > 1 / 30 && life.intro.t >= .15 && life.intro.u < .2) {
    const a = W.frames.times, n = a.length, next = W.frames.pos || n;
    if (n >= 2 && a[next - 1] > 1000 / 30 && a[(next + n - 2) % n] > 1000 / 30)
      life.pano = life.view('capital');
  }
}
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { W.frames.pause(); last = now; return; }
  // a quiet screen needs fewer pictures: the phone stays cool
  const street = mode === 'life' && life.st;
  if (!street || !life.ready) W.frames.leave();
  else if (modal || kid.open) W.frames.pause();
  // The player can be stationary while the camera or a travel sequence moves.
  const travelling = mode === 'life' && (life.intro || life.ap || (life.inside && !life.ready));
  if (!modal && (travelling || (street && (street.ride || street.path || street.en || Math.abs(street.p.v) > .05)))) still = 0;
  if (still === 0) { loop.t = now; still = 1; } const quiet = !W.high && (modal || now - (loop.t || 0) > 4000) && !W.anim.length && W.rk === undefined; if (!W.bench && quiet && (odd ^= 1)) return;
  const raw = (now - last) / 1000 || .016, d1 = Math.min(.1, raw), /* uneven pictures would shake the car: the step of time is smoothed, the sum stays true */ dt = d1 > .06 ? d1 : Math.max(.004, Math.min(.06, (loop.d = (loop.d || d1) + (d1 - (loop.d || d1)) * .25) + (loop.e = Math.max(-.02, Math.min(.02, loop.e || 0))) * .2)); loop.e += d1 - dt; last = now;
  if (mode !== 'title' && kid.tick(raw)) { shutKid(); return; } if (W.bench) { W.bench.step(now); return; } if (kid.open && mode !== 'title') return;
  if (mode === 'title') { W.view.ta += dt * .035; W.frame(dt, 1, 30); W.pace(dt); return; }
  if (mode === 'life') {
    played += modal ? 0 : dt;
    // begin() can draw the intro itself before the first ready frame. Set the
    // street scale during loading so that Post.size allocates its targets once.
    if (!life.ap && !life.inside && street?.post && !street.post.c) W.preparePost(street.post);
    if (!life.ready && !life.ap) {
      // Ui.run owns the clock between landing and street readiness. The
      // boarding bus has no inn. Never run Life.prototype.frame while loading.
      if (life.inside && Object.prototype.hasOwnProperty.call(life, 'frame')) life.frame(dt);
      return;
    }
    if (life.intro && street && life.ready) paceOpening(street, dt);
    if (modal || !life.ready) life.frame(dt);
    else W.frames.measure(life, W.r.info, dt);
    if (life.ready && !life.intro && life.opening?.ctx) life.opening.stop();
    W.pace(dt, life.ap?.post || life.inn?.post || life.st?.post);
    if (W.pc?.slow && life.st?.post) { W.pc = null; life.st.lower(); }
    return;
  }
  const run = modal || busy ? 0 : speed; acc += dt * run; played += modal ? 0 : dt; if (acc >= MONTH) { acc = 0; month1(); }
  if (fling) { (W.active || W).pan(fling.x * dt, fling.y * dt); const k = Math.exp(-dt * 4.2); fling.x *= k; fling.y *= k; if (Math.hypot(fling.x, fling.y) < 12) fling = null; }
  if (W.active) W.active.frame(dt); else W.frame(dt, run || busy ? 1 : 0, Math.min(40, s.pop / 9)); marks(); if (!quiet) W.pace(dt); if (W.pc?.slow && W.high) { W.quality(false); W.pc = null; }
}
(async function init() {
  const cv = $('c'); try { const ok = document.createElement('canvas').getContext('webgl2'); if (!ok) throw 0; } catch (e) { await setLangSafe(); $('load').textContent = t('nogl'); return; }
  await setLangSafe(); $('load').querySelector('span').textContent = t('load'); await new Promise(r => setTimeout(r, 30));
  // the page was closed by the device in the middle of building a city (too little memory): the next start is lighter
  if (LS.get('amn_city_lv') !== VER) { LS.set('amn_city_lv', VER); LS.set('amn_city_lite', '0'); LS.set('amn_city_falls', '0'); } dev.lite = Math.min(2, +LS.get('amn_city_lite') || 0); try { const b = JSON.parse(LS.get('amn_city_boot') || 'null'); if (b && b.v === VER && !b.h && Date.now() - b.t < 864e5) { /* closing the game while it loads looks the same as a crash: only the second time in a row counts */ const n = (+LS.get('amn_city_falls') || 0) + 1; LS.set('amn_city_falls', String(n)); if (n > 1) { dev.lite = Math.min(2, dev.lite + 1); dev.fell = 1; LS.set('amn_city_lite', String(dev.lite)); LS.set('amn_city_falls', '0'); } } } catch (e) {} LS.set('amn_city_boot', ''); const away = () => { try { const b = JSON.parse(LS.get('amn_city_boot') || 'null'); if (b) LS.set('amn_city_boot', JSON.stringify({ ...b, h: 1 })); } catch (e) {} }; addEventListener('pagehide', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (mode === 'title' && !life?.on) return; const n = Date.now(); if (n - (+LS.get('amn_city_lost') || 0) < 60000) { toast(t('gl_lost'), 'bad'); return; } LS.set('amn_city_lost', String(n)); LS.set('amn_city_lite', String(Math.min(2, dev.lite + 1))); try { save(); life.save(); } catch (x) {} toast(t('gl_lost'), 'bad'); setTimeout(() => location.reload(), 1600); });
  const q = LS.get('amn_city_hq'), high = dev.lite ? false : q ? q === '1' : matchMedia('(pointer:fine)').matches && (navigator.hardwareConcurrency || 4) >= 8;
  try { W = new World(cv, high); } catch (e) { console.error(e); $('load').textContent = t('nogl'); return; }
  Object.assign(W.view, { x: -30, z: 0, tx: -30, tz: 0, d: 250, td: 230, a: .5, ta: .5 }); W.day = .32; show(); input(cv); life = new Life({ W, t, esc, num, sgn, LS, open, close, close0, toast, buzz, modal: () => modal, small: () => !!kid?.small(), lang: () => lang, langs: () => opts(), setLang: l => setLang(l), benchmarkButton, opening: wind, setMode: enterLife, toTitle: () => { wind.stop(); W.wake(); mode = 'title'; document.body.classList.remove('life'); title(); }, toRule: enterCity, keep: l => keepMore(l), shareShot: (u, n) => share(u, n) }); fetch(A('data/airports.json')).then(r => r.json()).then(a => { life.airs = a; }).catch(() => {}); kid = new Kid({ lang: () => lang, busy: () => !!modal || !!life?.busy?.() || !!life?.inn || !!life?.ap || !!life?.phone?.on,  LS, t, esc, buzz, after: () => { if (mode === 'title') title(); } }); lifeInput(cv); title(); addEventListener('resize', () => { W.resize(); W.active?.size(); life.st?.size(); life.ap?.size(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { W.frames.pause(); if (!W.bench) { save(); life.save(); } } }); setInterval(pauseChecks, 15000);
  document.addEventListener('click', e => {
    // Intro.skip normally just speeds up the clock. Finish even on a slow GPU.
    if (life.intro?.el.contains(e.target)) {
      wind.stop();
      life.intro.stop();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) wind.stop(); });
  addEventListener('pagehide', () => wind.stop());
  addEventListener('storage', e => { if (e.key === 'amn_city_snd' && e.newValue === '0') wind.stop(); });
  last = performance.now(); requestAnimationFrame(loop); setTimeout(() => { $('load').classList.add('out'); setTimeout(() => $('load').remove(), 700); }, 900); const small = () => { if (W.nap) return setTimeout(small, 3000); /* the hills sleep while a life is lived */ try { thumbs = W.thumbs(Object.keys(TALL).map(k => [k, k, 1, 0, TALL[k]])); if (mode === 'play') bar(); } catch (e) { console.warn(e); } }; setTimeout(small, 1500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); setTimeout(keep, 6000);
  history.replaceState({ g: 0 }, ''); addEventListener('popstate', () => { if (mode === 'life') { history.pushState({ g: 1 }, ''); if (W.bench) return W.bench.close(); if (!life.ready && !life.inside) return; if (modal === 'ev' || modal === 'day') return; if (modal) close(); else if (life.mk) life.make(); else { life.quit(); stay = 1; history.back(); setTimeout(() => { stay = 0; }, 400); } return; } if (mode !== 'play') { if (modal) { history.pushState({ g: 1 }, ''); close(); return; } if (!stay) history.back(); return; } history.pushState({ g: 1 }, ''); if (busy) return; if (modal && modal !== 'ev') close(); else if (modal) return; else if (tool) pickTool(null); else if (view !== 'city') go('city'); else { save(); W.clear(); s = null; show(); title(); stay = 1; history.back(); setTimeout(() => { stay = 0; }, 400); } });
  if (new URLSearchParams(location.search).get('mode') === 'build') enterCity();
  window.CITY = { get s() { return s; }, get kidd() { return kid; }, get life() { return life; }, get mode() { return mode; }, W, S, tree, start, tick: month1, put, go, hud, next, get view() { return view; } };
})();
// the time of the child is over: save, close, show when to come back
function shutKid() { W.bench?.close(); if (modal) close0(); if (mode === 'life') life.quit(); else { save(); W.clear(); s = null; show(); title(); } kid.lock(); }
// everything the game needs is kept on the device: it opens without a network, in the browser and in the app
async function keep() {
  if (!('caches' in window) || !navigator.onLine || navigator.connection?.saveData) return;
  try {
    const f = await (await fetch('/city/files.json', { cache: 'no-cache' })).json(), c = await caches.open('amn-game-v1'), want = [...f.files, '/city/i18n/' + lang + '.json?v=' + VER, '/city/i18n/en.json?v=' + VER], full = new Set(want.map(u => new URL(u, location.href).href));
    for (const u of want) if (!await c.match(u)) await c.add(u);
    for (const r of await c.keys()) { const u = new URL(r.url), p = u.pathname.slice(6); if (!full.has(r.url) && (/^(city\.(js|css)|i18n\/)/.test(p) ? !r.url.endsWith('v=' + VER) : /^(m|tex|img|data)\//.test(p) && !/^data\/my_/.test(p) && u.search !== '?h=' + HASH[p])) await c.delete(r); }
    document.documentElement.dataset.kept = '1';
  } catch (e) {}
}
async function keepMore(l) { try { const c = await caches.open('amn-game-v1'); for (const u of l) if (!await c.match(u)) await c.add(u); } catch (e) {} }
async function setLangSafe() { for (const l of [lang, 'en']) { try { const r = await fetch('/city/i18n/' + l + '.json?v=' + VER); if (!r.ok) throw 0; T = await r.json(); lang = l; document.documentElement.lang = l === 'tj' ? 'tg' : l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('title') + ' — AM Network'; return; } catch (e) {} } }
