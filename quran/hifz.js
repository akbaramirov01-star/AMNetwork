/* Memorising (hifz): choose ayahs, hear each one several times, hide the words and check yourself.
   Nothing here changes the Quran text: words are only covered with CSS, and the recitation is the same
   per-ayah file the reader plays. Marks ("I know it") stay on this device. */
'use strict';
const HIFZ = (() => {
  const X = {
    en: { g: 'Memorising', off: 'Reading', on: 'Memorise', t: 'Memorise ayahs', from: 'From ayah', to: 'To ayah', each: 'Repeat each ayah', all: 'Repeat the whole part', gap: 'Pause after each ayah, so you can say it yourself', words: 'Words', show: 'Shown', some: 'Some hidden', none: 'All hidden', tap: 'Tap a hidden word to see it.', start: 'Start', stop: 'Stop', st: 'Ayah {v} · {n} of {N} · round {r} of {R}', your: 'Your turn: say the ayah', done: 'Finished. Now hide the words and recite from memory.', know: 'I know it', known: 'You know {n} of {N} ayahs in this surah', next: 'Next part', note: 'The marks stay on this device. To correct your recitation, read to a teacher.', eye: 'Show or hide this ayah', err: 'The recitation did not load. Check the internet and press Start again.' },
    ru: { g: 'Заучивание', off: 'Чтение', on: 'Заучивать', t: 'Заучивать аяты', from: 'С аята', to: 'По аят', each: 'Повторять каждый аят', all: 'Повторять весь отрывок', gap: 'Пауза после каждого аята, чтобы повторить самому', words: 'Слова', show: 'Видны', some: 'Часть скрыта', none: 'Все скрыты', tap: 'Нажмите на скрытое слово, чтобы увидеть его.', start: 'Начать', stop: 'Стоп', st: 'Аят {v} · {n} из {N} · круг {r} из {R}', your: 'Теперь вы: прочитайте аят', done: 'Готово. Теперь скройте слова и прочитайте наизусть.', know: 'Знаю', known: 'Вы знаете {n} из {N} аятов этой суры', next: 'Следующий отрывок', note: 'Отметки остаются на этом устройстве. Чтобы исправить чтение, почитайте учителю.', eye: 'Показать или скрыть этот аят', err: 'Чтение не загрузилось. Проверьте интернет и нажмите «Начать» ещё раз.' },
    tj: { g: 'Азёдкунӣ', off: 'Хондан', on: 'Азёд кардан', t: 'Азёд кардани оятҳо', from: 'Аз ояти', to: 'То ояти', each: 'Такрори ҳар оят', all: 'Такрори ҳамаи порча', gap: 'Таваққуф пас аз ҳар оят, то худатон такрор кунед', words: 'Калимаҳо', show: 'Намоён', some: 'Қисман пинҳон', none: 'Ҳама пинҳон', tap: 'Барои дидани калимаи пинҳон онро пахш кунед.', start: 'Оғоз', stop: 'Ист', st: 'Ояти {v} · {n} аз {N} · даври {r} аз {R}', your: 'Навбати шумо: оятро хонед', done: 'Тайёр. Акнун калимаҳоро пинҳон кунед ва аз ёд хонед.', know: 'Медонам', known: 'Шумо {n} аз {N} ояти ин сураро медонед', next: 'Порчаи навбатӣ', note: 'Аломатҳо танҳо дар ҳамин дастгоҳ мемонанд. Барои ислоҳи қироат ба устод хонед.', eye: 'Ин оятро нишон додан ё пинҳон кардан', err: 'Қироат бор нашуд. Интернетро санҷед ва боз «Оғоз»-ро пахш кунед.' },
    ar: { g: 'الحفظ', off: 'قراءة', on: 'حفظ', t: 'حفظ الآيات', from: 'من الآية', to: 'إلى الآية', each: 'تكرار كل آية', all: 'تكرار المقطع كله', gap: 'توقّف بعد كل آية لتردّدها بنفسك', words: 'الكلمات', show: 'ظاهرة', some: 'بعضها مخفي', none: 'كلها مخفية', tap: 'اضغط على الكلمة المخفية لرؤيتها.', start: 'ابدأ', stop: 'إيقاف', st: 'الآية {v} · {n} من {N} · الجولة {r} من {R}', your: 'دورك الآن: اقرأ الآية', done: 'انتهى. الآن أخفِ الكلمات واقرأ من حفظك.', know: 'أحفظها', known: 'تحفظ {n} من {N} آية في هذه السورة', next: 'المقطع التالي', note: 'تبقى العلامات على هذا الجهاز. ولتصحيح تلاوتك اقرأ على معلّم.', eye: 'إظهار هذه الآية أو إخفاؤها', err: 'لم تُحمَّل التلاوة. تحقّق من الإنترنت ثم اضغط «ابدأ» مرة أخرى.' },
    id: { g: 'Hafalan', off: 'Membaca', on: 'Menghafal', t: 'Menghafal ayat', from: 'Dari ayat', to: 'Sampai ayat', each: 'Ulangi tiap ayat', all: 'Ulangi seluruh bagian', gap: 'Jeda setelah tiap ayat agar Anda bisa mengucapkannya', words: 'Kata', show: 'Terlihat', some: 'Sebagian ditutup', none: 'Semua ditutup', tap: 'Ketuk kata yang ditutup untuk melihatnya.', start: 'Mulai', stop: 'Berhenti', st: 'Ayat {v} · {n} dari {N} · putaran {r} dari {R}', your: 'Giliran Anda: bacalah ayat ini', done: 'Selesai. Sekarang tutup kata-katanya dan baca dari hafalan.', know: 'Sudah hafal', known: 'Anda hafal {n} dari {N} ayat surah ini', next: 'Bagian berikutnya', note: 'Tanda disimpan di perangkat ini. Untuk memperbaiki bacaan, bacalah di hadapan guru.', eye: 'Tampilkan atau tutup ayat ini', err: 'Bacaan tidak dapat dimuat. Periksa internet lalu tekan Mulai lagi.' },
    tr: { g: 'Ezber', off: 'Okuma', on: 'Ezberle', t: 'Ayet ezberleme', from: 'Başlangıç ayeti', to: 'Bitiş ayeti', each: 'Her ayeti tekrarla', all: 'Bölümün tamamını tekrarla', gap: 'Kendiniz okuyabilmeniz için her ayetten sonra ara ver', words: 'Kelimeler', show: 'Görünür', some: 'Bir kısmı gizli', none: 'Tümü gizli', tap: 'Gizli kelimeyi görmek için üzerine dokunun.', start: 'Başlat', stop: 'Durdur', st: '{v}. ayet · {n}/{N} · tur {r}/{R}', your: 'Sıra sizde: ayeti okuyun', done: 'Bitti. Şimdi kelimeleri gizleyip ezberden okuyun.', know: 'Biliyorum', known: 'Bu surenin {N} ayetinden {n} tanesini biliyorsunuz', next: 'Sonraki bölüm', note: 'İşaretler bu cihazda kalır. Okuyuşunuzu düzeltmek için bir hocaya okuyun.', eye: 'Bu ayeti göster veya gizle', err: 'Tilavet yüklenemedi. İnterneti kontrol edip yeniden Başlat’a basın.' },
    zh: { g: '背诵', off: '阅读', on: '背诵', t: '背诵经文', from: '从第几节', to: '到第几节', each: '每节重复', all: '整段重复', gap: '每节后暂停，让您自己诵读', words: '词语', show: '显示', some: '部分隐藏', none: '全部隐藏', tap: '点按隐藏的词即可查看。', start: '开始', stop: '停止', st: '第 {v} 节 · 第 {n}/{N} 遍 · 第 {r}/{R} 轮', your: '轮到您：请诵读这一节', done: '完成。现在隐藏词语，凭记忆诵读。', know: '已会背', known: '本章 {N} 节中您已会背 {n} 节', next: '下一段', note: '标记只保存在本设备上。如需纠正诵读，请向老师诵读。', eye: '显示或隐藏这一节', err: '诵读未能加载。请检查网络后再次点按“开始”。' },
    ms: { g: 'Hafazan', off: 'Membaca', on: 'Menghafaz', t: 'Menghafaz ayat', from: 'Dari ayat', to: 'Hingga ayat', each: 'Ulang setiap ayat', all: 'Ulang seluruh bahagian', gap: 'Jeda selepas setiap ayat supaya anda boleh membacanya', words: 'Perkataan', show: 'Kelihatan', some: 'Sebahagian ditutup', none: 'Semua ditutup', tap: 'Ketik perkataan yang ditutup untuk melihatnya.', start: 'Mula', stop: 'Berhenti', st: 'Ayat {v} · {n} daripada {N} · pusingan {r} daripada {R}', your: 'Giliran anda: bacalah ayat ini', done: 'Selesai. Sekarang tutup perkataan dan baca daripada ingatan.', know: 'Sudah hafal', known: 'Anda hafal {n} daripada {N} ayat surah ini', next: 'Bahagian seterusnya', note: 'Tanda disimpan pada peranti ini. Untuk membetulkan bacaan, bacalah di hadapan guru.', eye: 'Tunjuk atau tutup ayat ini', err: 'Bacaan tidak dapat dimuatkan. Semak internet dan tekan Mula sekali lagi.' },
    fr: { g: 'Mémorisation', off: 'Lecture', on: 'Mémoriser', t: 'Mémoriser des versets', from: 'Du verset', to: 'Au verset', each: 'Répéter chaque verset', all: 'Répéter tout le passage', gap: 'Pause après chaque verset, pour le dire vous-même', words: 'Mots', show: 'Visibles', some: 'En partie cachés', none: 'Tous cachés', tap: 'Touchez un mot caché pour le voir.', start: 'Commencer', stop: 'Arrêter', st: 'Verset {v} · {n} sur {N} · tour {r} sur {R}', your: 'À vous : récitez le verset', done: 'Terminé. Cachez maintenant les mots et récitez de mémoire.', know: 'Je le sais', known: 'Vous savez {n} versets sur {N} de cette sourate', next: 'Passage suivant', note: 'Les marques restent sur cet appareil. Pour corriger votre récitation, récitez devant un enseignant.', eye: 'Montrer ou cacher ce verset', err: 'La récitation ne s’est pas chargée. Vérifiez Internet et appuyez de nouveau sur Commencer.' },
    de: { g: 'Auswendig lernen', off: 'Lesen', on: 'Lernen', t: 'Verse auswendig lernen', from: 'Von Vers', to: 'Bis Vers', each: 'Jeden Vers wiederholen', all: 'Ganzen Abschnitt wiederholen', gap: 'Pause nach jedem Vers, damit Sie ihn selbst sprechen können', words: 'Wörter', show: 'Sichtbar', some: 'Teils verdeckt', none: 'Alle verdeckt', tap: 'Tippen Sie auf ein verdecktes Wort, um es zu sehen.', start: 'Start', stop: 'Stopp', st: 'Vers {v} · {n} von {N} · Runde {r} von {R}', your: 'Jetzt Sie: Sprechen Sie den Vers', done: 'Fertig. Verdecken Sie jetzt die Wörter und rezitieren Sie auswendig.', know: 'Kann ich', known: 'Sie können {n} von {N} Versen dieser Sure', next: 'Nächster Abschnitt', note: 'Die Markierungen bleiben auf diesem Gerät. Um Ihre Rezitation zu verbessern, lesen Sie einem Lehrer vor.', eye: 'Diesen Vers zeigen oder verdecken', err: 'Die Rezitation wurde nicht geladen. Prüfen Sie das Internet und tippen Sie erneut auf Start.' },
  };
  const KEY = 'amn_hifz', $ = id => document.getElementById(id);
  const x = (k, v) => { let s = (X[lang] || X.en)[k] || X.en[k]; if (v) Object.keys(v).forEach(n => { s = s.replace('{' + n + '}', v[n]); }); return s; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ known, set })); } catch (e) { /* private mode: marks last for this visit */ } };
  const saved = load(), known = saved.known || {}, set = Object.assign({ each: 5, all: 1, gap: false, hide: 0 }, saved.set);
  let on = false, chap = 0, from = 1, to = 5, run = null, gapTimer = 0, msg = '';
  const len = 5;
  const count = () => currentChapter ? currentChapter.verses_count : 1;
  const knows = v => (known[chap] || []).includes(v);
  const player = () => $('audioPlayer');

  function pick(start) {
    chap = currentChapter.id;
    if (!start) { start = 1; while (start < count() && knows(start)) start++; if (knows(start)) start = 1; }
    from = start; to = Math.min(count(), start + len - 1);
  }
  function setMode(v) {
    if (v === on) return;
    if (!v) { cancel(); on = false; msg = ''; if (currentChapter) loadSurahText(currentChapter.id).then(() => cueChapterAudio(currentChapter.id)); buttons(); return; }
    if (mushafMode) setMushafModeQuiet();
    player().pause();
    on = true; msg = '';
    pick(0); buttons();
    loadSurahText(currentChapter.id);
  }
  function setMushafModeQuiet() { mushafMode = false; updateViewButtons(); }
  function leave() { if (on) { cancel(); on = false; msg = ''; buttons(); } }
  function buttons() {
    const a = $('hzOff'), b = $('hzOn'); if (!a) return;
    a.classList.toggle('active', !on); b.classList.toggle('active', on);
    a.setAttribute('aria-pressed', String(!on)); b.setAttribute('aria-pressed', String(on));
    $('hzGroup').textContent = x('g'); a.querySelector('span').textContent = x('off'); b.querySelector('span').textContent = x('on');
    $('hifzPanel').hidden = !on;
  }

  const opts = (a, sel) => a.map(v => '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + v + '</option>').join('');
  const times = sel => [1, 2, 3, 5, 7, 10, 20].map(v => '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + v + ' ×</option>').join('');
  function panel() {
    const P = $('hifzPanel'); if (!P || !on) return;
    const N = count(), all = Array.from({ length: N }, (_, i) => i + 1);
    P.innerHTML = '<h3>' + escapeHtml(x('t')) + '</h3>' +
      '<div class="hz-grid">' +
      '<label><span>' + escapeHtml(x('from')) + '</span><select id="hzFrom">' + opts(all, from) + '</select></label>' +
      '<label><span>' + escapeHtml(x('to')) + '</span><select id="hzTo">' + opts(all.slice(from - 1), to) + '</select></label>' +
      '<label><span>' + escapeHtml(x('each')) + '</span><select id="hzEach">' + times(set.each) + '</select></label>' +
      '<label><span>' + escapeHtml(x('all')) + '</span><select id="hzAll">' + times(set.all) + '</select></label></div>' +
      '<label class="hz-chk"><input type="checkbox" id="hzGap"' + (set.gap ? ' checked' : '') + '><span>' + escapeHtml(x('gap')) + '</span></label>' +
      '<div class="hz-lab">' + escapeHtml(x('words')) + '</div><div class="mode-toggle" role="group" aria-label="' + escapeHtml(x('words')) + '">' +
      ['show', 'some', 'none'].map((k, i) => '<button type="button" class="mode-btn' + (set.hide === i ? ' active' : '') + '" data-hide="' + i + '" aria-pressed="' + (set.hide === i) + '">' + escapeHtml(x(k)) + '</button>').join('') + '</div>' +
      '<p class="hz-tip" id="hzTip"' + (set.hide ? '' : ' hidden') + '>' + escapeHtml(x('tap')) + '</p>' +
      '<div class="hz-row"><button type="button" class="hz-go" id="hzGo"></button><button type="button" class="hz-next" id="hzNext">' + escapeHtml(x('next')) + '</button></div>' +
      '<p class="hz-st" id="hzSt" role="status"></p>' +
      '<div class="hz-bar"><i id="hzBar"></i></div><p class="hz-known" id="hzKnown"></p><p class="hz-note">' + escapeHtml(x('note')) + '</p>';
    $('hzFrom').onchange = e => { cancel(); const d = to - from; from = +e.target.value; to = Math.min(count(), Math.max(from, from + d)); msg = ''; panel(); range(); };
    $('hzTo').onchange = e => { cancel(); to = +e.target.value; msg = ''; state(); range(); };
    $('hzEach').onchange = e => { set.each = +e.target.value; store(); state(); };
    $('hzAll').onchange = e => { set.all = +e.target.value; store(); state(); };
    $('hzGap').onchange = e => { set.gap = e.target.checked; store(); };
    P.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => { set.hide = +b.dataset.hide; store(); panel(); cover(); });
    $('hzGo').onclick = () => run ? (cancel(), state()) : start();
    $('hzNext').onclick = () => { cancel(); msg = ''; pick(to < count() ? to + 1 : 1); panel(); range(); };
    state();
  }
  function state() {
    if (!$('hzGo')) return;
    $('hzGo').textContent = run ? x('stop') : x('start'); $('hzGo').classList.toggle('on', !!run);
    $('hzSt').textContent = run ? (run.wait ? x('your') : x('st', { v: run.v, n: run.n, N: set.each, r: run.r, R: set.all })) : msg;
    const n = (known[chap] || []).length, N = count();
    $('hzKnown').textContent = x('known', { n, N }); $('hzBar').style.width = Math.round(n / N * 100) + '%';
  }

  /* ── the ayahs on the page ── */
  function range() {
    document.querySelectorAll('#versesList .verse').forEach(el => {
      const v = +el.dataset.verseKey.split(':')[1];
      el.classList.toggle('hz-out', v < from || v > to);
      if (el.querySelector('.hz-know')) return;
      const box = document.createElement('div'); box.className = 'hz-acts';
      box.innerHTML = '<button type="button" class="hz-eye"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button><button type="button" class="hz-know"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span></button>';
      box.querySelector('.hz-eye').title = x('eye'); box.querySelector('.hz-eye').setAttribute('aria-label', x('eye'));
      box.querySelector('.hz-know span').textContent = x('know');
      const k = box.querySelector('.hz-know'), paint = () => { k.classList.toggle('on', knows(v)); k.setAttribute('aria-pressed', String(knows(v))); };
      k.onclick = () => { const a = known[chap] || (known[chap] = []); knows(v) ? a.splice(a.indexOf(v), 1) : a.push(v); store(); paint(); state(); };
      box.querySelector('.hz-eye').onclick = () => { const w = el.querySelectorAll('.hz-c'), any = [...w].some(q => !q.classList.contains('hz-s')); if (w.length) w.forEach(q => q.classList.toggle('hz-s', any)); else el.querySelectorAll('.verse-ar span[data-widx]').forEach(q => q.classList.add('hz-c')); };
      paint(); el.appendChild(box);
    });
    cover();
  }
  function cover() {
    document.querySelectorAll('#versesList .verse-ar span[data-widx]').forEach(w => {
      w.classList.remove('hz-s');
      w.classList.toggle('hz-c', on && (set.hide === 2 || (set.hide === 1 && +w.dataset.widx % 2 === 1)));
    });
  }
  function rendered() {
    buttons(); if (!on || !currentChapter) return;
    if (chap !== currentChapter.id) { cancel(); msg = ''; pick(0); }
    panel(); range();
  }

  /* ── listening: each ayah `each` times, then the whole part `all` times ── */
  function say() {
    const p = player();
    run.wait = false;
    p.src = everyAyahUrl(currentReciterId, chap, run.v);
    highlightVerse(chap + ':' + run.v);
    state();
    p.play().catch(() => {});
  }
  function start() {
    if (!currentReciterId) return;
    clearTimeout(gapTimer);
    playQueue = null; msg = '';
    run = { v: from, n: 1, r: 1, wait: false };
    say();
  }
  function step() {
    if (!run) return;
    if (run.n < set.each) run.n++;
    else if (run.v < to) { run.v++; run.n = 1; }
    else if (run.r < set.all) { run.r++; run.v = from; run.n = 1; }
    else { run = null; msg = x('done'); clearVersePlaying(); state(); return; }
    say();
  }
  // The reader's own 'ended' handler asks here first. The next ayah starts straight from that event:
  // iOS lets sound go on by itself only then (a chosen pause is the listener's own wish).
  function ended() {
    if (!run) return false;
    if (!set.gap) { step(); return true; }
    run.wait = true; state();
    const d = player().duration;
    gapTimer = setTimeout(step, Math.max(2500, (isFinite(d) ? d : 4) * 1200));
    return true;
  }
  function error() { if (!run) return false; cancel(); msg = x('err'); state(); return true; }
  function cancel() { clearTimeout(gapTimer); if (!run) return; run = null; player().pause(); clearVersePlaying(); }
  function drop() { if (run) { clearTimeout(gapTimer); run = null; state(); } }   // the visitor started another ayah

  // A covered word shows itself on the first tap; the translation comes with the second.
  const open = e => {
    const w = e.target.closest && e.target.closest('.hz-c:not(.hz-s)');
    if (!w || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
    w.classList.add('hz-s'); e.preventDefault(); e.stopPropagation();
  };
  $('versesList').addEventListener('click', open, true); $('versesList').addEventListener('keydown', open, true);
  $('hzOff').onclick = () => setMode(false); $('hzOn').onclick = () => setMode(true);
  buttons();
  return { rendered, ended, error, leave, drop, buttons, close: leave, isOn: () => on, isRunning: () => !!run };
})();
window.HIFZ = HIFZ;
