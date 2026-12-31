/* AM Academy — "Learn to read the Quran" (Qaida-style primer, 19 lessons).
 *
 * Founder's rule: nothing about the Quran is invented here.
 *  - Every Quran word, its Uthmani text and its audio come from
 *    examples.json, which tools/build_examples.py builds from the Quran.com
 *    API (text_uthmani + word-by-word audio) and checks mechanically for the
 *    letter or mark each lesson teaches. Whole ayat play the Husary teaching
 *    recitation from everyayah.com. No audio is synthesised or recorded by us.
 *  - The names of the letters (abc/01.mp3 … 28.mp3) are a human recording of
 *    The Open University (CC BY-NC-SA 4.0, see abc/LICENSE.txt); no Quran there.
 *  - Lesson texts only describe what a sign looks like and how it changes the
 *    sound (what every standard primer says). Anything with tajweed detail
 *    stops at the basic definition and sends the learner to a teacher.
 *  - The only Arabic we compose ourselves are bare letters and letter+mark
 *    demonstrations (بَ بِ بُ), never Quran words.
 *
 * Loaded on demand by /academy/index.html, which passes its helpers to init().
 */
(function () {
'use strict';
const BASE = '/academy/quran-course/';
const VER = '20270101';
const MOD = 'quran-reading';
const LESSONS = ['letters','inwords','similar','forms','joined','fatha','kasra','damma','short','tanwin','sukun','shadda','madd','long','hamza','lam','waqf','fatiha','surahs'];
const CHAPS = [['letters',0,5],['vowels',5,9],['marks',9,12],['long',12,15],['reading',15,19]];
// Preview chips on the course path: bare letters / letter+mark only.
const DEMO = {letters:'ا ب ت ث', inwords:'ب ← بـ', similar:'ب ت ث', forms:'ع ـعـ ـع', joined:'ب + س + م', fatha:'بَ تَ ثَ', kasra:'بِ تِ ثِ', damma:'بُ تُ ثُ', short:'بَ بِ بُ',
  tanwin:'بً بٍ بٌ', sukun:'بْ', shadda:'بّ', madd:'بَا بُو بِي', long:'ا و ي', hamza:'ء أ إ ؤ ئ', lam:'ٱلْ ٱل', waqf:'مـ · لا · ج · صلى · قلى', fatiha:'1', surahs:'112 · 113 · 114'};

// The 28 letters: letter, standard transliterated name, Arabic name.
const LETTERS = [['ا','alif','ألف'],['ب','bāʾ','باء'],['ت','tāʾ','تاء'],['ث','thāʾ','ثاء'],['ج','jīm','جيم'],['ح','ḥāʾ','حاء'],['خ','khāʾ','خاء'],
  ['د','dāl','دال'],['ذ','dhāl','ذال'],['ر','rāʾ','راء'],['ز','zāy','زاي'],['س','sīn','سين'],['ش','shīn','شين'],['ص','ṣād','صاد'],['ض','ḍād','ضاد'],
  ['ط','ṭāʾ','طاء'],['ظ','ẓāʾ','ظاء'],['ع','ʿayn','عين'],['غ','ghayn','غين'],['ف','fāʾ','فاء'],['ق','qāf','قاف'],['ك','kāf','كاف'],['ل','lām','لام'],
  ['م','mīm','ميم'],['ن','nūn','نون'],['ه','hāʾ','هاء'],['و','wāw','واو'],['ي','yāʾ','ياء']];
// Letter names as they are usually written in these languages (same order).
const LOCAL = {
  ru:'алиф ба та са джим ха ха даль заль ра зай син шин сад дад та за айн гайн фа каф кяф лям мим нун ха вав йа'.split(' '),
  tj:'алиф бо то со ҷим ҳо хо дол зол ро зо син шин сод зод то зо айн ғайн фо қоф коф лом мим нун ҳо вов ё'.split(' '),
  tr:'elif be te se cim ha hı dal zel re ze sin şın sad dad tı zı ayın gayın fe kaf kef lam mim nun he vav ye'.split(' '),
  id:'alif ba ta tsa jim ha kha dal dzal ra zai sin syin shad dhad tha zha ʿain ghain fa qaf kaf lam mim nun ha wau ya'.split(' '),
  ms:'alif ba ta tha jim ha kha dal zal ra zai sin syin sad dad ta za ain ghain fa qaf kaf lam mim nun ha wau ya'.split(' '),
};
const NONJOIN = 'ادذرزو';
const GROUPS = [['ب','ت','ث'],['ج','ح','خ'],['د','ذ'],['ر','ز'],['س','ش'],['ص','ض'],['ط','ظ'],['ع','غ'],['ف','ق']];
const SUN = 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن'.split(' ');
const MOON = 'ا ب ج ح خ ع غ ف ق ك م ه و ي'.split(' ');
const SIGNS = ['06D8','06D9','06DA','06D6','06D7','06DB'];
// How primers name these marks in writing (a bare combining mark cannot stand alone);
// the real mark is always shown inside the Quran word under it.
const SIGN_TXT = {'06D8':'مـ','06D9':'لا','06DA':'ج','06D6':'صلى','06D7':'قلى','06DB':'∴ ∴'};
const ZWJ = '‍';
const AR_DIG = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

let H = null;                 // helpers from the host page
let EX = null, exP = null, cssP = null;
const L10N = {}, l10nP = {};
let lang = 'en', S = null;    // S = merged strings for the current language
let token = 0;                // guards async renders against newer ones

// ── loading ────────────────────────────────────────────────────────────────
function getJSON(url){ return fetch(url, {cache:'force-cache'}).then(r => { if (!r.ok) throw new Error(url); return r.json(); }); }
function loadCSS(){
  if (cssP) return cssP;
  cssP = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = BASE + 'qc.css?v=' + VER;
    l.onload = l.onerror = () => res();
    document.head.appendChild(l);
  });
  return cssP;
}
function loadL10n(l){
  if (L10N[l]) return Promise.resolve(L10N[l]);
  if (!l10nP[l]) l10nP[l] = getJSON(BASE + 'i18n/' + l + '.json?v=' + VER).then(j => (L10N[l] = j)).catch(e => { delete l10nP[l]; throw e; });
  return l10nP[l];
}
function ready(l){
  if (!exP) exP = getJSON(BASE + 'examples.json?v=' + VER).then(j => (EX = j)).catch(e => { exP = null; throw e; });
  const want = loadL10n(l).catch(() => null);
  return Promise.all([exP, loadL10n('en'), want, loadCSS()]).then(([, en, cur]) => {
    lang = cur ? l : 'en';
    S = merge(en, cur || {});
  });
}
function merge(a, b){
  const o = Array.isArray(a) ? a.slice() : Object.assign({}, a);
  Object.keys(b).forEach(k => {
    o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k];
  });
  return o;
}

// ── small helpers ──────────────────────────────────────────────────────────
const esc = s => H.esc(s);
// Arabic inside a sentence of another language: isolate it so the order stays right.
const AR_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200D]+(?:[ +]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200D]+)*/g;
const escMix = s => lang === 'ar' ? esc(s) : esc(s).replace(AR_RUN, m => '<bdi class="qc-inl" lang="ar" dir="rtl">' + m + '</bdi>');
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));
const lessonText = id => (S.lessons && S.lessons[id]) || {};
const withN = s => String(s).replace(/\{n:(\w+)\}/g, (_, id) => LESSONS.indexOf(id) + 1);   // "lesson {n:hamza}"
function letterName(L){
  const i = LETTERS.findIndex(x => x[0] === L);
  const row = LETTERS[i], loc = LOCAL[lang];
  return {tr: row[1], ar: row[2], local: loc ? loc[i] : ''};
}
function nameLine(L){
  const n = letterName(L);
  if (lang === 'ar') return n.ar;
  return n.local && n.local.toLowerCase() !== n.tr.toLowerCase() ? n.tr + ' · ' + n.local : n.tr;
}
// Quran text exactly as Quran.com returns it; only wrapped, never changed.
function qword(e){
  const t = e.t;
  if (!e.hi) return esc(t);
  const [a, b] = e.hi;
  return esc(t.slice(0, a)) + '<span class="qc-hl">' + esc(t.slice(a, b)) + '</span>' + esc(t.slice(b));
}
const ref = k => `<small class="qc-ref">${esc(fmt(S.ui.ref, {k}))}</small>`;
function tile(e, label, extra){
  return `<button type="button" class="qc-tile${extra && extra.cls ? ' ' + extra.cls : ''}" data-a="${esc(e.a)}"${extra && extra.data ? ' ' + extra.data : ''}>
    <span class="qc-ar" lang="ar" dir="rtl">${qword(e)}</span>${label ? `<small class="qc-lbl">${extra && extra.mix ? escMix(label) : esc(label)}</small>` : ''}${ref(e.k)}</button>`;
}
function shuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pickOne = a => a[Math.floor(Math.random() * a.length)];

// ── audio: one shared element, one thing plays at a time ───────────────────
const audio = new Audio();
audio.preload = 'none';
let settle = null, playingEl = null, seqId = 0;
function stopAudio(){
  seqId++;
  try { audio.pause(); } catch (e) {}
  if (settle) { const s = settle; settle = null; s(false); }
  if (playingEl) { playingEl.classList.remove('playing'); playingEl = null; }
  document.querySelectorAll('.qc-turn').forEach(x => x.classList.remove('qc-turn'));
  document.querySelectorAll('[data-seq].on').forEach(b => { b.classList.remove('on'); b.textContent = b.dataset.label; });
}
function play(el){
  const url = el.dataset.a;
  try { audio.pause(); } catch (e) {}
  if (settle) { const s = settle; settle = null; s(false); }
  if (playingEl) playingEl.classList.remove('playing');
  playingEl = el; el.classList.add('playing'); el.classList.remove('qc-err');
  return new Promise(res => {
    settle = res;
    const done = ok => {
      if (settle !== res) return;
      settle = null;
      el.classList.remove('playing'); if (playingEl === el) playingEl = null;
      if (!ok) { el.classList.add('qc-err'); toast(S.ui.audioErr); }
      res(ok);
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.src = url;
    const p = audio.play();
    if (p && p.catch) p.catch(err => { if (err && err.name === 'AbortError') return; done(false); });
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
// Play a list one after another; with `pause`, leave room for the learner.
async function runSeq(btn, els, pause){
  if (btn.classList.contains('on')) { stopAudio(); return; }
  stopAudio();
  const id = seqId;
  btn.classList.add('on'); btn.textContent = S.ui.stop;
  for (const el of els) {
    if (id !== seqId) return;
    el.scrollIntoView({block:'nearest', behavior: H.motion ? 'smooth' : 'auto'});
    const t0 = Date.now();
    const ok = await play(el);
    if (id !== seqId || !ok) break;
    if (pause) {
      el.classList.add('qc-turn');
      await wait(Math.max(1600, Math.min(12000, (Date.now() - t0) * 1.15)));
      el.classList.remove('qc-turn');
    } else await wait(350);
  }
  if (id === seqId) { btn.classList.remove('on'); btn.textContent = btn.dataset.label; }
}
let toastT = 0;
function toast(msg){
  let t = document.getElementById('qcToast');
  if (!t) { t = document.createElement('div'); t.id = 'qcToast'; t.className = 'qc-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
}

// ── course path ────────────────────────────────────────────────────────────
function lessonTitle(i){ return lessonText(LESSONS[i]).title || LESSONS[i]; }
async function renderPath(pathEl, l){
  const my = ++token;
  await ready(l);
  if (my !== token) return;
  const t = H.T(), d = (H.store.done[MOD] || []);
  const next = LESSONS.findIndex(id => !d.includes(id));
  let html = `<div class="track"><i></i></div><p class="qc-note rise">${H.SVG(H.icons.book, 18)}<span>${esc(S.ui.note)}</span></p>`, k = 0;
  CHAPS.forEach(([cid, a, b]) => {
    html += `<div class="chap rise"><h2>${esc(S.ui.chap[cid])}</h2><p>${esc(S.ui.chapSub[cid])}</p></div>`;
    for (let i = a; i < b; i++) {
      const id = LESSONS[i], isDone = d.includes(id), isNext = i === next;
      html += `<div class="node rise ${isDone ? 'done' : isNext ? 'next' : ''}" style="--d:${(k++ % 6) * 50}ms">
        <span class="ndot">${isDone ? H.SVG(H.icons.check, 20) : (i + 1)}</span>
        <button class="nbtn" aria-expanded="false"><span><b>${esc(lessonTitle(i))}</b>
          <small>${isNext ? esc(t.upNext) + ' · ' : ''}~5 ${esc(t.min)}</small></span>
          ${isDone ? `<span class="tagn">✓ ${esc(t.doneL)}</span>` : ''}<span class="chev">${H.SVG(H.icons.chev, 18)}</span></button>
        <div class="nmore"><div><div class="nmore-in">
          <div class="prev-chips"><span class="qc-chip" lang="ar" dir="rtl">${esc(DEMO[id])}</span></div>
          <div class="btnrow"><button class="btn btn-p" data-go="#l/${MOD}/${id}">${esc(isDone ? t.review : (isNext && d.length ? t.cont : t.open))} ${H.ARW()}</button></div>
        </div></div></div></div>`;
    }
  });
  html += `<p class="qc-attr">${esc(S.ui.attr)}<br>${esc(S.ui.attrAbc)}</p>`;
  pathEl.classList.remove('in'); pathEl.classList.add('rise');
  pathEl.innerHTML = html;
  pathEl.querySelectorAll('.nbtn').forEach(b => b.onclick = () => H.toggleNode(b.closest('.node')));
  pathEl.querySelectorAll('[data-go]').forEach(b => b.onclick = () => H.go(b.dataset.go));
  H.fillTrack();
  H.reveal(pathEl.parentNode);
  const n = pathEl.querySelector('.node.next');
  if (n) H.toggleNode(n, true);
}

// ── lesson builders: each returns HTML for the practice area ───────────────
const sec = (title, body, sub) => `<section class="qc-sec">${title ? `<h2>${escMix(title)}</h2>` : ''}${sub ? `<p class="qc-sub">${escMix(sub)}</p>` : ''}${body}</section>`;
const grid = (inner, cls) => `<div class="qc-grid${cls ? ' ' + cls : ''}">${inner}</div>`;
const demo = s => `<div class="qc-demo" lang="ar" dir="rtl" aria-hidden="true">${esc(s)}</div>`;
const letterEx = L => (EX.letters.find(x => x.l === L) || {}).ex;
const nameUrl = L => BASE + 'abc/' + String(LETTERS.findIndex(x => x[0] === L) + 1).padStart(2, '0') + '.mp3';
// The bare letter with the recording of its name.
function abcTile(L){
  return `<button type="button" class="qc-tile qc-letter qc-abc" data-a="${nameUrl(L)}" data-l="${esc(L)}">
    <span class="qc-big" lang="ar" dir="rtl">${esc(L)}</span><small class="qc-lbl" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(nameLine(L))}</small></button>`;
}
// The letter with a Quran word that has it.
function letterTile(L){
  const e = letterEx(L);
  return `<button type="button" class="qc-tile qc-letter" data-a="${esc(e.a)}" data-l="${esc(L)}">
    <span class="qc-big" lang="ar" dir="rtl">${esc(L)}</span><small class="qc-lbl">${esc(nameLine(L))}</small>
    <span class="qc-mini" lang="ar" dir="rtl">${qword(e)}</span>${ref(e.k)}</button>`;
}
function formsOf(L){
  if (NONJOIN.includes(L)) return {iso: L, fin: ZWJ + L};
  return {iso: L, ini: L + ZWJ, med: ZWJ + L + ZWJ, fin: ZWJ + L};
}
const B = {
  letters(){
    return sec('', `<div dir="rtl">${grid(LETTERS.map(x => abcTile(x[0])).join(''), 'qc-letters')}</div>`);
  },
  inwords(){
    const muq = EX.muqattaat.map(m => `<button type="button" class="qc-tile" data-a="${esc(m.a)}">
      <span class="qc-ar" lang="ar" dir="rtl">${esc(m.t)}</span><small class="qc-lbl">${esc(m.letters.map(nameShort).join(' · '))}</small>${ref(m.k)}</button>`).join('');
    return sec('', `<div dir="rtl">${grid(LETTERS.map(x => letterTile(x[0])).join(''), 'qc-letters')}</div>`)
      + sec(S.ui.muqH, grid(muq), S.ui.muqP);
  },
  similar(){
    return GROUPS.map(g => `<div class="qc-group" dir="rtl">${grid(g.map(abcTile).join(''), 'qc-letters')}</div>`).join('');
  },
  forms(){
    const f = S.ui.forms;
    const head = `<div class="qc-frow qc-fhead"><span>${esc(f.iso)}</span><span>${esc(f.ini)}</span><span>${esc(f.med)}</span><span>${esc(f.fin)}</span></div>`;
    const rows = LETTERS.map(([L]) => {
      const o = formsOf(L);
      const cell = k => `<span lang="ar" dir="rtl">${o[k] ? esc(o[k]) : '<i class="qc-none">—</i>'}</span>`;
      return `<button type="button" class="qc-frow" data-a="${nameUrl(L)}" title="${esc(nameLine(L))}">${cell('iso')}${cell('ini')}${cell('med')}${cell('fin')}<small dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(nameLine(L))}</small></button>`;
    }).join('');
    return sec('', `<div class="qc-forms" dir="rtl">${head}${rows}</div>`, S.ui.formsHint);
  },
  joined(){
    return sec('', grid(EX.joined.map(e => tile(e, '', {cls: 'qc-wide'}).replace('<small class="qc-ref">',
      `<span class="qc-parts" lang="ar" dir="rtl">${e.letters.map(esc).join(' + ')}</span><small class="qc-ref">`)).join(''), 'qc-words'));
  },
  fatha(){ return demo('بَ تَ ثَ') + sec('', grid(EX.fatha.map(e => tile(e)).join(''), 'qc-words')); },
  kasra(){ return demo('بِ تِ ثِ') + sec('', grid(EX.kasra.map(e => tile(e)).join(''), 'qc-words')); },
  damma(){ return demo('بُ تُ ثُ') + sec('', grid(EX.damma.map(e => tile(e)).join(''), 'qc-words')); },
  short(){ return demo('بَ بِ بُ') + sec('', grid(EX.shortonly.map(e => tile(e)).join(''), 'qc-words')); },
  tanwin(){
    return demo('بً بٍ بٌ') + ['an','in','un'].map(k => sec(S.ui.tan[k], grid(EX.tanwin[k].map(e => tile(e)).join(''), 'qc-words'))).join('');
  },
  sukun(){ return demo('بْ') + sec('', grid(EX.sukun.map(e => tile(e)).join(''), 'qc-words')); },
  shadda(){ return demo('بّ') + sec('', grid(EX.shadda.map(e => tile(e)).join(''), 'qc-words')); },
  madd(){
    return demo('بَا بُو بِي') + ['a','u','i'].map(k => sec(S.ui.madd[k], grid(EX.madd[k].map(e => tile(e)).join(''), 'qc-words'))).join('')
      + sec(S.ui.smallAlifH, grid(EX.smallalif.map(e => tile(e)).join(''), 'qc-words'))
      + sec(S.ui.maddahH, grid(EX.maddah.map(e => tile(e)).join(''), 'qc-words'), S.ui.teacher);
  },
  long(){
    const all = shuffle([].concat(EX.madd.a, EX.madd.u, EX.madd.i));
    return sec('', grid(all.map(e => tile(e, '', {cls: 'qc-reveal', data: `data-reveal="${esc(S.ui.madd[e.madd])}"`})).join(''), 'qc-words'), S.ui.revealHint);
  },
  hamza(){
    const w = EX.surahs['112'][1];   // 112:2 — the second word begins with hamzat al-waṣl
    return demo('ء أ إ ؤ ئ') + sec('', grid(EX.hamza.map(e => tile(e)).join(''), 'qc-words'))
      + sec(S.ui.waslH, ayahCard(w, 112));
  },
  lam(){
    const lst = a => `<p class="qc-set" lang="ar" dir="rtl">${a.map(esc).join(' ')}</p>`;
    return sec(S.ui.moon, lst(MOON) + grid(EX.lam.moon.map(e => tile(e)).join(''), 'qc-words'))
      + sec(S.ui.sun, lst(SUN) + grid(EX.lam.sun.map(e => tile(e)).join(''), 'qc-words'));
  },
  waqf(){
    const stops = EX.stops.map(e => tile(e, S.ui.stop_[e.stop], {mix: true})).join('');
    const signs = SIGNS.filter(c => EX.waqf[c]).map(c => {
      const e = EX.waqf[c], ch = SIGN_TXT[c];
      return `<button type="button" class="qc-tile qc-sign" data-a="${esc(e.a)}" data-sign="${c}">
        <span class="qc-big" lang="ar" dir="rtl">${esc(ch)}</span><small class="qc-lbl">${escMix(S.ui.signs[c])}</small>
        <span class="qc-mini" lang="ar" dir="rtl">${esc(e.t)}</span>${ref(e.k)}</button>`;
    }).join('');
    return sec(S.ui.stopsH, grid(stops, 'qc-words'), S.ui.listenAyah)
      + sec(S.ui.signsH, grid(signs, 'qc-signs'), S.ui.listenAyah);
  },
  fatiha(){ return reader(['1']); },
  surahs(){ return reader(['112','113','114'], true); },
};
function nameShort(L){ const n = letterName(L); return lang === 'ar' ? n.ar : n.tr; }

// ── ayah reader (lessons 14, 17, 18) ───────────────────────────────────────
function ayahCard(v, s){
  const n = +v.k.split(':')[1];
  return `<div class="qc-ayah" data-a="${esc(v.a)}" data-k="${esc(v.k)}">
    <div class="qc-aw" lang="ar" dir="rtl">${v.w.map(w => `<button type="button" class="qc-w" data-a="${esc(w.a)}">${esc(w.t)}</button>`).join(' ')}
      <span class="qc-num" aria-hidden="true">${AR_DIG(n)}</span></div>
    <button type="button" class="qc-pa" data-a="${esc(v.a)}">${H.SVG(H.icons.play, 16)}<span>${esc(fmt(S.ui.ayahN, {n: s + ':' + n}))}</span></button>
  </div>`;
}
function reader(list, basmala){
  return list.map(s => {
    const vs = EX.surahs[s];
    const bas = basmala ? `<div class="qc-ayah qc-bas" data-a="${esc(EX.surahs['1'][0].a)}">
      <div class="qc-aw" lang="ar" dir="rtl">${EX.surahs['1'][0].w.map(w => `<button type="button" class="qc-w" data-a="${esc(w.a)}">${esc(w.t)}</button>`).join(' ')}</div>
      <button type="button" class="qc-pa" data-a="${esc(EX.surahs['1'][0].a)}">${H.SVG(H.icons.play, 16)}<span>${esc(S.ui.basmala)}</span></button></div>` : '';
    return `<section class="qc-sec qc-surah" data-s="${s}"><div class="qc-sh"><h2>${esc(S.ui.surahNames[s])}</h2>
      <div class="qc-bar">${seqBtn(S.ui.playSurah, 'surah')}${seqBtn(S.ui.repeat, 'surahRepeat')}</div></div>
      ${bas}${vs.map(v => ayahCard(v, +s)).join('')}</section>`;
  }).join('') + (basmala ? `<p class="qc-sub">${esc(S.ui.basNote)}</p>` : '');
}
const seqBtn = (label, kind) => `<button type="button" class="btn qc-seq" data-seq="${kind}" data-label="${esc(label)}">${esc(label)}</button>`;

// ── self-check: questions built only from validated example properties ─────
function letterQ(pool, n){
  const qs = [];
  shuffle(pool).slice(0, n).forEach(L => {
    const others = shuffle(pool.filter(x => x !== L)).slice(0, 3);
    qs.push({q: fmt(S.ui.q.letter, {x: nameLine(L)}), opts: shuffle([L].concat(others)).map(x => ({ar: x, ok: x === L}))});
  });
  return qs;
}
// "Which letter do you hear?": the recording is the question.
function hearQ(sets){
  return sets.map(([L, others]) => ({q: S.ui.q.hear, a: nameUrl(L), opts: shuffle([L].concat(others)).map(x => ({ar: x, ok: x === L}))}));
}
function wordQ(qText, right, wrongPool, n){
  const qs = [];
  shuffle(right).slice(0, n).forEach(r => {
    const wr = shuffle(wrongPool.filter(w => w.t !== r.t)).slice(0, 2);
    if (wr.length < 2) return;
    qs.push({q: qText, opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))});
  });
  return qs;
}
const HAMZA = /[ءأإؤئآ]/;
function questions(id){
  const L = LETTERS.map(x => x[0]);
  const v = S.ui.vowel, q = S.ui.q;
  switch (id) {
    case 'letters': {
      const T = shuffle(L);
      return hearQ([0, 1].map(i => [T[i], shuffle(L.filter(x => x !== T[i])).slice(0, 3)])).concat(letterQ(L, 1));
    }
    case 'inwords': return shuffle(EX.letters).slice(0, 2).map(r => ({q: fmt(q.has, {x: nameLine(r.l)}),
      opts: shuffle([r.ex].concat(shuffle(EX.letters.filter(e => !e.ex.t.includes(r.l) && !(r.l === 'ا' && /[أإآٱ]/.test(e.ex.t)))).slice(0, 2).map(e => e.ex))).map(e => ({ar: e.t, ok: e === r.ex}))}));
    case 'similar': {
      return shuffle(GROUPS.filter(g => g.length === 3).concat(shuffle(GROUPS.filter(g => g.length === 2)).slice(0, 1))).slice(0, 3).map(g => {
        const T = pickOne(g);
        return hearQ([[T, g.filter(x => x !== T)]])[0];
      });
    }
    case 'forms': {
      const joiners = L.filter(x => !NONJOIN.includes(x));
      return shuffle(joiners).slice(0, 2).map(T => {
        const others = shuffle(joiners.filter(x => x !== T)).slice(0, 3);
        return {q: fmt(q.medial, {x: nameLine(T)}), opts: shuffle([T].concat(others)).map(x => ({ar: ZWJ + x + ZWJ, ok: x === T}))};
      });
    }
    case 'joined': return shuffle(EX.joined).slice(0, 2).map(r => {
      const wr = shuffle(EX.joined.filter(w => w.t !== r.t)).slice(0, 2);
      return {q: fmt(q.joined, {x: r.letters.join(' + ')}), qar: true, opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))};
    });
    case 'fatha': case 'kasra': case 'damma': {
      const others = ['fatha','kasra','damma'].filter(x => x !== id).flatMap(x => EX[x]);
      return wordQ(fmt(q.first, {x: v[id]}), EX[id], others, 2);
    }
    case 'short': {
      // every option's first vowel was checked by build_examples.py
      const pool = k => EX[k].concat(EX.shortonly.filter(e => e.first === k));
      return shuffle(['fatha','kasra','damma']).map(k => {
        const r = pickOne(pool(k)), wr = ['fatha','kasra','damma'].filter(x => x !== k).map(x => pickOne(pool(x)));
        return {q: fmt(q.first, {x: v[k]}), opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))};
      });
    }
    case 'tanwin': return shuffle(['an','un','in']).slice(0, 2).map(k => {
      const r = pickOne(EX.tanwin[k]), wr = ['an','un','in'].filter(x => x !== k).map(x => pickOne(EX.tanwin[x]));
      return {q: fmt(q.tan, {x: S.ui.tan[k]}), opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))};
    });
    case 'sukun': return wordQ(fmt(q.has, {x: S.ui.terms.sukun}), EX.sukun, EX.shortonly, 2);
    case 'shadda': return wordQ(fmt(q.has, {x: S.ui.terms.shadda}), EX.shadda, EX.shortonly, 2);
    case 'madd': case 'long': return shuffle(['a','u','i']).slice(0, id === 'long' ? 3 : 2).map(k => {
      const r = pickOne(EX.madd[k]), wr = ['a','u','i'].filter(x => x !== k).map(x => pickOne(EX.madd[x]));
      return {q: fmt(q.madd, {x: S.ui.madd[k]}), opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))};
    });
    case 'hamza': return wordQ(fmt(q.has, {x: S.ui.terms.hamza}), EX.hamza, EX.shortonly.filter(e => !HAMZA.test(e.t)), 2);
    case 'lam': return [0, 1].map(() => {
      const r = pickOne(EX.lam.sun), wr = shuffle(EX.lam.moon).slice(0, 2);
      return {q: q.lam, opts: shuffle([r].concat(wr)).map(e => ({ar: e.t, ok: e === r}))};
    });
    case 'waqf': {
      const avail = SIGNS.filter(c => EX.waqf[c]);
      const T = pickOne(['06D8','06D9'].filter(c => EX.waqf[c]));
      const out = [];
      if (T) out.push({q: fmt(q.sign, {x: S.ui.signs[T]}), opts: shuffle([T].concat(shuffle(avail.filter(c => c !== T)).slice(0, 2))).map(c => ({ar: SIGN_TXT[c], ok: c === T}))});
      out.push({q: q.ta, opts: shuffle([['h', true], ['t', false], ['n', false]]).map(([x, ok]) => ({tx: x, ok}))});
      return out;
    }
    case 'fatiha': {
      const vs = EX.surahs['1'], r = pickOne(vs.slice(1)), n = +r.k.split(':')[1];
      const nums = shuffle([n].concat(shuffle([1,2,3,4,5,6,7].filter(x => x !== n)).slice(0, 2)));
      return [{q: q.ayah, show: r.w.map(w => w.t).join(' '), opts: nums.map(x => ({tx: AR_DIG(x) + ' · ' + x, ok: x === n}))}];
    }
    case 'surahs': return shuffle(['112','113','114']).slice(0, 2).map(s => {
      const first = EX.surahs[s][0];
      return {q: q.surah, show: first.w.map(w => w.t).join(' '), opts: ['112','113','114'].map(x => ({tx: S.ui.surahNames[x], ok: x === s}))};
    });
  }
  return [];
}
function renderQuiz(box, id){
  const qs = questions(id);
  if (!qs.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="qh">${esc(S.ui.check)}</div>` + qs.map((x, i) => `<div class="q qc-q" data-i="${i}">
    <p>${escMix(x.q)}</p>${x.a ? `<button type="button" class="btn qc-hear" data-a="${esc(x.a)}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg><span>${esc(S.ui.listen)}</span></button>` : ''}${x.show ? `<p class="qc-show" lang="ar" dir="rtl">${esc(x.show)}</p>` : ''}
    <div class="opts qc-opts">${x.opts.map((o, j) => `<button type="button" class="opt${o.ar ? ' qc-optar' : ''}" data-j="${j}"${o.ar ? ' lang="ar" dir="rtl"' : ''}>${esc(o.ar || o.tx)}</button>`).join('')}</div>
    <p class="why qc-fb" aria-live="polite"></p></div>`).join('');
  box.querySelectorAll('.qc-q').forEach(qe => {
    const x = qs[+qe.dataset.i], hb = qe.querySelector('.qc-hear');
    if (hb) hb.onclick = () => { stopAudio(); play(hb); };
    qe.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const o = x.opts[+b.dataset.j], fb = qe.querySelector('.qc-fb');
      if (o.ok) {
        b.classList.add('right'); qe.querySelectorAll('.opt').forEach(z => z.disabled = true);
        fb.textContent = S.ui.right; fb.className = 'why qc-fb ok';
      } else {
        b.classList.add('wrong'); b.disabled = true;
        fb.textContent = S.ui.wrong; fb.className = 'why qc-fb no';
      }
    });
  });
}

// ── lesson page ────────────────────────────────────────────────────────────
async function openLesson(idx, l, root){
  stopAudio();
  const my = ++token;
  root.innerHTML = `<p class="ltext loading">${esc(H.T().loading)} <span class="dots"><i></i><i></i><i></i></span></p>`;
  try { await ready(l); } catch (e) { if (my === token) root.innerHTML = `<p class="err">${esc(H.T().offErr)}</p>`; return; }
  if (my !== token) return;
  const t = H.T(), id = LESSONS[idx], lt = lessonText(id), d = H.store.done[MOD] || [];
  H.store.last = MOD + '__' + id;
  const body = (lt.body || []).map(p => `<p>${escMix(withN(p))}</p>`).join('');
  const tip = lt.tip ? `<p class="qc-tip">${H.SVG(H.icons.book, 18)}<span>${escMix(lt.tip)}${lt.teacher === false ? '' : ' ' + esc(S.ui.teacher)}</span></p>` : '';
  const isReader = id === 'fatiha' || id === 'surahs';
  const bar = isReader ? '' : `<div class="qc-bar qc-top">${seqBtn(S.ui.repeat, 'repeat')}${seqBtn(S.ui.playAll, 'all')}<span class="qc-hint">${esc(S.ui.tapHint)}</span></div>`;
  root.innerHTML = `
    <button class="backlink" id="qcBack">${H.SVG(H.icons.prev, 18)}<span>${esc(t.c_quran_t)}</span></button>
    <div class="lstep"><span class="sdots" aria-hidden="true">${LESSONS.map((x, i) => `<i class="${i === idx ? 'c' : ''}${d.includes(x) ? ' d' : ''}"></i>`).join('')}</span>
      <span>${esc(fmt(S.ui.lessonN, {n: idx + 1, m: LESSONS.length}))} · ~5 ${esc(t.min)}</span></div>
    <h1>${esc(lt.title || id)}</h1>
    <article class="ltext qc-text">${body}</article>${tip}
    ${bar}
    <div class="qc-practice" id="qcPractice">${B[id]()}</div>
    <section class="lquiz" id="qcQuiz"></section>
    <div class="lactions" id="qcActions"></div>
    <p class="qc-attr">${esc(['letters','similar','forms'].includes(id) ? S.ui.attrAbc : S.ui.attr)}</p>`;
  root.querySelector('#qcBack').onclick = () => H.go('#c/quran');
  wire(root, id);
  renderQuiz(root.querySelector('#qcQuiz'), id);
  actions(root, idx, false);
  H.track('quran_lesson_open', {lesson: id, language: lang});
}
function wire(root, id){
  const practice = root.querySelector('#qcPractice');
  practice.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b || !practice.contains(b) || b.classList.contains('qc-ayah')) return;
    if (b.classList.contains('playing')) { stopAudio(); return; }
    stopAudio();
    if (b.classList.contains('qc-reveal')) { b.classList.add('shown'); if (!b.querySelector('.qc-lbl')) b.querySelector('.qc-ar').insertAdjacentHTML('afterend', `<small class="qc-lbl">${esc(b.dataset.reveal)}</small>`); }
    play(b);
  });
  root.querySelectorAll('[data-seq]').forEach(btn => btn.onclick = () => {
    const kind = btn.dataset.seq;
    if (kind === 'surah' || kind === 'surahRepeat') {
      const s = btn.closest('.qc-surah');
      runSeq(btn, [...s.querySelectorAll('.qc-pa')], kind === 'surahRepeat');
      return;
    }
    const els = [...practice.querySelectorAll('.qc-tile, .qc-frow, .qc-pa')];
    runSeq(btn, els, kind === 'repeat');
  });
  // mark the ayah card while its play button runs inside a sequence
  const obs = new MutationObserver(() => practice.querySelectorAll('.qc-ayah').forEach(c => {
    const pa = c.querySelector('.qc-pa');
    c.classList.toggle('playing', !!(pa && pa.classList.contains('playing')));
    c.classList.toggle('qc-turn', !!(pa && pa.classList.contains('qc-turn')));
  }));
  obs.observe(practice, {subtree: true, attributes: true, attributeFilter: ['class']});
}
function actions(root, idx, animate){
  const t = H.T(), id = LESSONS[idx], box = root.querySelector('#qcActions');
  const isDone = (H.store.done[MOD] || []).includes(id), last = idx === LESSONS.length - 1;
  const ck = H.icons.check.replace('<path', '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"');
  const prev = idx > 0 ? `<button class="iconbtn" id="qcPrev" aria-label="${esc(t.prevL)}" title="${esc(t.prevL)}">${H.SVG(H.icons.prev, 22)}</button>` : '';
  box.innerHTML = isDone
    ? `${prev}<span class="donechip${animate ? ' pop' : ''}">${H.SVG(ck, 18)} ${esc(t.doneL)}</span>
       <button class="bigbtn${animate ? ' pop' : ''}" id="qcNext">${esc(last ? t.allCourses : t.nextL)} ${H.SVG(H.icons.arr, 20)}</button>`
    : `${prev}<button class="bigbtn" id="qcDone">${H.SVG(ck, 20)} ${esc(t.markDone)}</button>`;
  const p = box.querySelector('#qcPrev'); if (p) p.onclick = () => H.go('#l/' + MOD + '/' + LESSONS[idx - 1]);
  const dn = box.querySelector('#qcDone');
  if (dn) dn.onclick = () => {
    H.track('lesson_complete', {module: MOD, lesson: id, language: lang});
    H.store.mark(MOD, id);
    actions(root, idx, true);
    const dots = root.querySelectorAll('.sdots i'); if (dots[idx]) dots[idx].classList.add('d');
  };
  const nx = box.querySelector('#qcNext');
  if (nx) nx.onclick = () => H.go(last ? '#c/quran' : '#l/' + MOD + '/' + LESSONS[idx + 1]);
}

window.AMQuranCourse = {
  MOD, LESSONS,
  init(h){ H = h; return this; },
  renderPath, openLesson, stop: stopAudio,
};
})();
