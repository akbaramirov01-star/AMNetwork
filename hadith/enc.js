/* AM Network — "Hadiths with explanation" (24 Dec 2026).
   Text, explanation and lessons come live from HadeethEnc.com in the reader's language (human translations,
   free to use with attribution, shown unchanged). /hadith/data/enc/<lang>.json holds only ids: how many
   there are and which of them are in al-Bukhari (b), Muslim (m), at-Tirmidhi (t); skip.json = ids whose
   explanation names a school or sect, which we leave out. Uses t(), lang, escapeHadithHtml(), classifyGrade()
   and renderGradeBadge() of hadith/index.html. */
(function () {
  const API = 'https://hadeethenc.com/api/v1/', PAGE = 15;
  const LC = { tj: 'tg' }, code = () => LC[lang] || lang;
  const S = {
    enc_title: 'Hadiths with explanation|Хадисы с объяснением|Ҳадисҳо бо шарҳ|أحاديث مع الشرح|Hadis dengan penjelasan|Açıklamalı hadisler|附解释的圣训|Hadis dengan penjelasan|Hadiths expliqués|Hadithe mit Erklärung',
    enc_sub: '{n} hadiths in English, each with a simple explanation|{n} хадисов на русском, каждый с простым объяснением|{n} ҳадис бо забони тоҷикӣ, ҳар кадом бо шарҳи содда|{n} حديثًا، لكل منها شرح ميسّر|{n} hadis dalam bahasa Indonesia, masing-masing dengan penjelasan sederhana|Türkçe {n} hadis, her biri sade açıklamasıyla|{n}段中文圣训，均附简明解释|{n} hadis dalam bahasa Melayu, setiap satu dengan penjelasan ringkas|{n} hadiths en français, chacun avec une explication simple|{n} Hadithe auf Deutsch, jeweils mit einfacher Erklärung',
    enc_search: 'Search: patience, neighbour, prayer…|Поиск: терпение, сосед, молитва…|Ҷустуҷӯ: сабр, ҳамсоя, намоз…|ابحث: الصبر، الجار، الصلاة…|Cari: sabar, tetangga, salat…|Ara: sabır, komşu, namaz…|搜索：忍耐、邻居、礼拜…|Cari: sabar, jiran, solat…|Rechercher : patience, voisin, prière…|Suche: Geduld, Nachbar, Gebet…',
    enc_find: 'Search|Найти|Ҷустан|بحث|Cari|Ara|搜索|Cari|Chercher|Suchen',
    enc_none: 'Nothing found. Try another word.|Ничего не нашлось. Попробуйте другое слово.|Чизе ёфт нашуд. Калимаи дигарро санҷед.|لا نتائج. جرّب كلمة أخرى.|Tidak ditemukan. Coba kata lain.|Sonuç yok. Başka bir kelime deneyin.|未找到，请换一个词。|Tiada hasil. Cuba perkataan lain.|Aucun résultat. Essayez un autre mot.|Nichts gefunden. Versuche ein anderes Wort.',
    enc_more: 'Show more|Показать ещё|Бештар нишон додан|عرض المزيد|Tampilkan lagi|Daha fazla göster|显示更多|Tunjuk lagi|Afficher plus|Mehr anzeigen',
    enc_expl: 'Explanation and lessons|Объяснение и уроки|Шарҳ ва дарсҳо|الشرح والفوائد|Penjelasan dan pelajaran|Açıklama ve dersler|解释与教益|Penjelasan dan pengajaran|Explication et enseignements|Erklärung und Lehren',
    enc_hod: 'Hadith of the day|Хадис дня|Ҳадиси рӯз|حديث اليوم|Hadis hari ini|Günün hadisi|今日圣训|Hadis hari ini|Hadith du jour|Hadith des Tages',
    enc_retry: 'Try again|Попробовать ещё раз|Бори дигар кӯшиш кунед|حاول مرة أخرى|Coba lagi|Tekrar dene|重试|Cuba lagi|Réessayer|Erneut versuchen',
    enc_source: 'Text, explanation and lessons: HadeethEnc.com, Encyclopedia of Translated Prophetic Hadiths, shown unchanged.|Текст, объяснение и уроки: HadeethEnc.com, Энциклопедия переводов пророческих хадисов, без изменений.|Матн, шарҳ ва дарсҳо: HadeethEnc.com, Энсиклопедияи тарҷумаи ҳадисҳои набавӣ, бе тағйир.|النص والشرح والفوائد: موسوعة الأحاديث النبوية HadeethEnc.com، دون تغيير.|Teks, penjelasan, dan pelajaran: HadeethEnc.com, Ensiklopedia Terjemahan Hadis Nabi, tanpa perubahan.|Metin, açıklama ve dersler: HadeethEnc.com, Tercüme Edilmiş Nebevî Hadisler Ansiklopedisi, değiştirilmeden.|文本、解释与教益：HadeethEnc.com 先知圣训翻译百科，原样展示。|Teks, penjelasan dan pengajaran: HadeethEnc.com, Ensiklopedia Terjemahan Hadis Nabi, tanpa perubahan.|Texte, explication et enseignements : HadeethEnc.com, Encyclopédie des hadiths prophétiques traduits, sans modification.|Text, Erklärung und Lehren: HadeethEnc.com, Enzyklopädie der übersetzten prophetischen Hadithe, unverändert.',
    enc_sunnah: 'Revive the Sunnah: 40 forgotten good habits|Возрождаем Сунну: 40 забытых добрых привычек|Эҳёи Суннат: 40 одати неки фаромӯшшуда|إحياء السنّة: ٤٠ سنّة منسيّة|Hidupkan Sunnah: 40 kebiasaan baik yang terlupakan|Sünneti yaşat: Unutulan 40 güzel alışkanlık|复兴圣行: 40个被遗忘的善行|Hidupkan Sunnah: 40 amalan baik yang dilupakan|Faire revivre la Sunna: 40 bonnes habitudes oubliées|Die Sunna beleben: 40 vergessene gute Gewohnheiten',
    enc_in_en: 'in English|на английском|бо англисӣ|بالإنجليزية|dalam bahasa Inggris|İngilizce|英文|dalam bahasa Inggeris|en anglais|auf Englisch',
    enc_book_note: 'This book has no full translation into your language yet, so the chapters below are in Arabic and English. But {n} hadiths from it are already in your language, with explanation.|Полного перевода этой книги на ваш язык пока нет, поэтому главы ниже на арабском и английском. Но {n} хадисов из неё уже есть на вашем языке, с объяснением.|Тарҷумаи пурраи ин китоб ба забони шумо ҳоло нест, бинобар ин бобҳои поён бо арабӣ ва англисианд. Вале {n} ҳадиси он аллакай бо забони шумо ва бо шарҳ ҳаст.|لا توجد بعد ترجمة كاملة لهذا الكتاب بلغتك.|Buku ini belum diterjemahkan lengkap ke bahasa Anda, jadi bab di bawah berbahasa Arab dan Inggris. Namun {n} hadis darinya sudah ada dalam bahasa Anda, dengan penjelasan.|Bu kitabın dilinizde henüz tam çevirisi yok; aşağıdaki bölümler Arapça ve İngilizcedir. Ancak {n} hadisi açıklamasıyla birlikte dilinizde mevcut.|本书尚无您语言的完整译本，以下各章为阿拉伯文和英文。但其中{n}段圣训已有您语言的译文和解释。|Kitab ini belum diterjemah sepenuhnya ke bahasa anda, jadi bab di bawah dalam bahasa Arab dan Inggeris. Namun {n} hadis daripadanya sudah ada dalam bahasa anda, dengan penjelasan.|Ce livre n\'a pas encore de traduction complète dans votre langue : les chapitres ci-dessous sont en arabe et en anglais. Mais {n} de ses hadiths existent déjà dans votre langue, avec explication.|Dieses Buch ist noch nicht vollständig in deine Sprache übersetzt, die Kapitel unten sind auf Arabisch und Englisch. Aber {n} Hadithe daraus gibt es schon in deiner Sprache, mit Erklärung.',
    enc_book_btn: 'Read them in my language|Читать на моём языке|Бо забони худ хондан|اقرأها بلغتي|Baca dalam bahasa saya|Kendi dilimde oku|用我的语言阅读|Baca dalam bahasa saya|Les lire dans ma langue|In meiner Sprache lesen'
  };
  'en ru tj ar id tr zh ms fr de'.split(' ').forEach((l, i) => { for (const k in S) translations[l][k] = S[k].split('|')[i]; });
  translations.tj.tj_full = 'Маҷмӯаи пурраи Бухорӣ (7563 ҳадис): арабӣ ва англисӣ';

  const BOOKS = [['البخاري', 'al-Bukhari|аль-Бухари|Бухорӣ|البخاري|al-Bukhari|Buhârî|布哈里|al-Bukhari|al-Boukhari|al-Buchari'], ['مسلم', 'Muslim|Муслим|Муслим|مسلم|Muslim|Müslim|穆斯林|Muslim|Mouslim|Muslim'], ['أبو داود', 'Abu Dawud|Абу Дауд|Абудовуд|أبو داود|Abu Dawud|Ebû Dâvûd|艾布·达乌德|Abu Dawud|Abou Daoud|Abu Dawud'], ['الترمذي', 'at-Tirmidhi|ат-Тирмизи|Тирмизӣ|الترمذي|at-Tirmidzi|Tirmizî|提尔米济|at-Tirmizi|at-Tirmidhi|at-Tirmidhi'], ['النسائي', "an-Nasa'i|ан-Насаи|Насоӣ|النسائي|an-Nasa'i|Nesâî|奈萨仪|an-Nasa'i|an-Nassaï|an-Nasa'i"], ['ابن ماجه', 'Ibn Majah|Ибн Маджа|Ибни Моҷа|ابن ماجه|Ibnu Majah|İbn Mâce|伊本·马哲|Ibnu Majah|Ibn Majah|Ibn Madscha'], ['أحمد', 'Ahmad|Ахмад|Аҳмад|أحمد|Ahmad|Ahmed|艾哈迈德|Ahmad|Ahmad|Ahmad'], ['الدارمي', 'ad-Darimi|ад-Дарими|Доримӣ|الدارمي|ad-Darimi|Dârimî|达里米|ad-Darimi|ad-Darimi|ad-Darimi']];
  const LI = { en: 0, ru: 1, tj: 2, ar: 3, id: 4, tr: 5, zh: 6, ms: 7, fr: 8, de: 9 };
  // The API leaves "who reported it" in Arabic for some languages (Tajik among them), so it is written out here.
  function source(x) {
    const a = x.attribution_ar || x.attribution || '', both = a.includes('متفق عليه');
    const n = BOOKS.filter(b => both ? b[0] === 'البخاري' || b[0] === 'مسلم' : a.includes(b[0])).map(b => b[1].split('|')[LI[lang]]);
    if (n.length) return n.join(lang === 'ar' ? '، ' : ', ');
    return lang !== 'ar' && /[\u0600-\u06ff]/.test(x.attribution || '') ? 'HadeethEnc.com' : (x.attribution || '');
  }
  const esc = s => escapeHadithHtml(s);
  const get = async u => {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 20000);
    try { const r = await fetch(u, { signal: c.signal }); if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); const s = await r.text(); return s ? JSON.parse(s) : null; }
    finally { clearTimeout(tm); }
  };
  const idx = {}; let skip = null;
  const index = l => idx[l] || (idx[l] = Promise.all([get('/hadith/data/enc/' + l + '.json?v=20261224'), skip || (skip = get('/hadith/data/enc/skip.json?v=20261224'))])
    .then(a => ({ n: a[0].n, b: a[0].b, m: a[0].m, t: a[0].t, skip: new Set(a[1] || []) })).catch(e => { delete idx[l]; skip = null; throw e; }));

  function card(x, open) {
    const ar = lang === 'ar' ? x.hadeeth : x.hadeeth_ar, g = classifyGrade(/^حسن/.test(x.grade_ar || x.grade || '') || /حديث حسن/.test(x.grade_ar || '') ? 'Hasan' : 'Sahih', 'enc');
    const hints = (x.hints || []).filter(h => h && h.trim());
    return '<div class="hadith-card" data-enc="' + esc(x.id) + '">' + (ar ? '<div class="hadith-arabic" lang="ar">' + esc(ar) + '</div>' : '') +
      (lang === 'ar' ? '' : '<div class="hadith-translation">' + esc(x.hadeeth) + '</div>') +
      (x.explanation || hints.length ? '<details class="enc-more"' + (open ? ' open' : '') + '><summary>' + esc(t('enc_expl')) + '</summary><p>' + esc(x.explanation) + '</p>' +
        (hints.length ? '<ul>' + hints.map(h => '<li>' + esc(h.trim()) + '</li>').join('') + '</ul>' : '') + '</details>' : '') +
      '<div class="hadith-meta"><span class="h-num">' + esc(source(x)) + ' ' + renderGradeBadge(g) + '</span><span class="h-actions">' +
      '<button type="button" class="h-act" data-act="copy"><span>' + esc(t('copy_btn')) + '</span></button>' +
      (navigator.share ? '<button type="button" class="h-act" data-act="share"><span>' + esc(t('share_btn')) + '</span></button>' : '') + '</span></div></div>';
  }
  const plain = c => [...c.querySelectorAll('.hadith-arabic,.hadith-translation')].map(e => e.textContent.trim()).concat('— ' + c.querySelector('.h-num').firstChild.textContent.trim() + ' (HadeethEnc.com ' + c.dataset.enc + ')', 'amnetwork.io/hadith/').join('\n\n');
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-enc] [data-act]'); if (!b) return;
    const txt = plain(b.closest('[data-enc]'));
    if (b.dataset.act === 'share') { navigator.share({ text: txt }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(txt); } catch (x) { return; }
    const s = b.querySelector('span'); s.textContent = t('copied_msg'); setTimeout(() => { s.textContent = t('copy_btn'); }, 1600);
  });

  // A list is one of: a topic (server pages), a search or a book filter (a known array of ids).
  let run = 0;
  const box = () => document.getElementById('content');
  const fail = again => { box().innerHTML = '<div class="state-msg">' + esc(t('error_generic')) + '<br><button type="button" class="hadith-retry-btn" id="encRetry">' + esc(t('enc_retry')) + '</button></div>'; document.getElementById('encRetry').onclick = again; };
  async function list(title, nextIds) {
    const my = ++run, l = lang; hadithChapterToken++;
    document.getElementById('crumb').style.display = 'flex';
    document.getElementById('crumbChapterName').textContent = title;
    const cr = document.getElementById('crumb'); window.scrollTo({ top: cr.getBoundingClientRect().top + window.scrollY - 78 });
    box().innerHTML = '<div id="encList"></div><div class="state-msg" id="encWait">' + esc(t('loading_hadiths')) + '</div><button type="button" class="enc-next" id="encNext" hidden>' + esc(t('enc_more')) + '</button>';
    const L = document.getElementById('encList'), w = document.getElementById('encWait'), nx = document.getElementById('encNext');
    const more = async () => {
      w.hidden = false; nx.hidden = true;
      try {
        const p = await nextIds(); if (my !== run) return;
        const d = p.ids.length ? await get(API + 'hadeeths/multiple/?ids=' + p.ids.join(',') + '&language=' + (LC[l] || l)) : []; if (my !== run) return;
        w.hidden = true; L.insertAdjacentHTML('beforeend', (d || []).map(x => card(x)).join(''));
        if (!L.children.length) L.innerHTML = '<div class="state-msg">' + esc(t('enc_none')) + '</div>';
        nx.hidden = !p.more;
      } catch (e) { if (my !== run) return; if (L.children.length) { w.hidden = true; nx.hidden = false; } else fail(() => list(title, nextIds)); }
    };
    nx.onclick = more; more();
  }
  const fromArray = a => { let i = 0; return async () => { const ids = a.slice(i, i + PAGE); i += PAGE; return { ids, more: i < a.length }; }; };
  const topic = (id, c) => { let p = 0; return async () => { const [ix, d] = await Promise.all([index(lang), get(API + 'hadeeths/list/?language=' + c + '&category_id=' + id + '&page=' + (++p) + '&per_page=' + PAGE)]); if (!d) return { ids: [], more: false }; return { ids: d.data.map(x => x.id).filter(x => !ix.skip.has(+x)), more: p < +d.meta.last_page }; }; };
  // The site's own search only finds some word forms (in German and Tajik often none), so titles that
  // contain the word are added to its answer.
  const titles = {};
  const allTitles = c => titles[c] || (titles[c] = Promise.all([1, 2, 3, 4, 5, 6, 7].map(k => get(API + 'hadeeths/list/?language=' + c + '&category_id=' + k + '&page=1&per_page=2000')))
    .then(a => { const m = {}; a.forEach(d => d && d.data.forEach(x => { m[x.id] = x.title.toLowerCase(); })); return m; }).catch(e => { delete titles[c]; throw e; }));
  const noMarks = w => w.replace(/[\u064b-\u0652\u0670\u0640]/g, '');
  function search(q) {
    q = q.trim(); if (q.length < 2) return; let ids = null; const c = code();
    list('«' + q + '»', async () => {
      if (!ids) {
        const w = noMarks(q.toLowerCase());
        const [ix, d, tt] = await Promise.all([index(lang), get(API + 'hadeeths/search/?phrase=' + encodeURIComponent(q) + '&language=' + c).catch(() => []), allTitles(c)]);
        const a = (Array.isArray(d) ? d : (d && d.data) || []).map(x => String(x.id)), more = Object.keys(tt).filter(k => noMarks(tt[k]).includes(w));
        ids = fromArray([...new Set(a.concat(more))].filter(x => !ix.skip.has(+x)));
      }
      return ids();
    });
  }
  async function home() {
    const my = ++run; box().innerHTML = '<div class="state-msg">' + esc(t('loading_chapters')) + '</div>';
    try {
      const c = code(), roots = await get(API + 'categories/roots/?language=' + c); if (my !== run) return;
      const order = ['5', '3', '4', '6', '1', '7', '2'];
      roots.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      box().innerHTML = '<form class="enc-search" id="encForm" role="search"><input id="encQ" type="search" enterkeyhint="search" autocomplete="off" aria-label="' + esc(t('enc_search')) + '" placeholder="' + esc(t('enc_search')) + '"><button type="submit">' + esc(t('enc_find')) + '</button></form>' +
        '<div class="chapter-grid">' + roots.map(r => '<button type="button" class="chapter-card" data-topic="' + esc(r.id) + '"><div class="chapter-num">' + esc(r.hadeeths_count) + '</div><div class="chapter-name">' + esc(r.title) + '</div></button>').join('') + '</div>';
      document.getElementById('encForm').onsubmit = e => { e.preventDefault(); search(document.getElementById('encQ').value); };
      box().querySelectorAll('[data-topic]').forEach(b => { b.onclick = () => list(b.querySelector('.chapter-name').textContent, topic(b.dataset.topic, c)); });
    } catch (e) { if (my === run) fail(home); }
  }
  // Books the open dataset does not have in the reader's language.
  const HAS = { ru: 'tirmidhi', tj: 'tirmidhi' };
  const missing = b => !(HADITH_LANG_PREFIX[b] || {})[lang] && HAS[lang] !== b;
  async function bookNote(book, el) {
    if (!missing(book)) return; const l = lang;
    try {
      const a = (await index(l))[book[0]]; if (l !== lang || !a.length || !el.isConnected) return;
      el.innerHTML = '<p>' + esc(t('enc_book_note').replace('{n}', a.length)) + '</p><button type="button">' + esc(t('enc_book_btn')) + '</button>'; el.hidden = false;
      el.querySelector('button').onclick = () => { document.getElementById('gradeLegendToggle').style.display = 'none'; list(t('book_' + book), fromArray(a)); };
    } catch (e) {}
  }
  async function hod() {
    const my = ++run, l = lang, el = box();
    try {
      const ix = await index(l), a = ix.b.filter(x => ix.m.includes(x)), d = new Date(), n = Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
      const r = await get(API + 'hadeeths/multiple/?ids=' + a[(n * 7) % a.length] + '&language=' + code()); if (my !== run || currentBook || l !== lang || !r || !r[0]) return;
      el.innerHTML = '<div class="enc-hod">' + esc(t('enc_hod')) + '</div>' + card(r[0], true) + '<a class="enc-next enc-link" href="/sunnah/">' + esc(t('enc_sunnah')) + '</a>';
    } catch (e) {}
  }
  function refresh() {
    const c = document.getElementById('encCard'), l = lang;
    c.querySelector('b').textContent = t('enc_title'); c.querySelector('small').textContent = '';
    index(l).then(i => { if (l === lang) c.querySelector('small').textContent = t('enc_sub').replace('{n}', i.n); }).catch(() => {});
    document.querySelectorAll('.book-tab[data-book]').forEach(b => {
      let p = b.querySelector('.bk-en'); const on = ['bukhari', 'muslim', 'tirmidhi'].includes(b.dataset.book) && missing(b.dataset.book);
      if (!p) { p = document.createElement('span'); p.className = 'bk-en'; b.appendChild(p); }
      // partly translated: the books of Zakat and Fasting of Sahih Muslim are in Tajik (data/ai/tj/muslim.json)
      p.textContent = !on ? '' : lang === 'tj' && b.dataset.book === 'muslim' ? 'закот ва рӯза — тоҷикӣ' : t('enc_in_en'); p.hidden = !on;
    });
    if (!currentBook) hod();
  }
  window.AMN_ENC = { home, bookNote, missing, refresh, stop: () => { run++; } };
})();
