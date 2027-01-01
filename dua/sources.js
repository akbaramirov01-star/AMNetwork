/* Sources of the duas: the references of the fitrahive/dua-dhikr dataset, written in the reader's language.
   The numbers of the six collections were compared with their Arabic text in January 2027. Corrected there:
   waking up = al-Bukhari 6324 (dataset: 6327), debt = at-Tirmidhi 3563 (2563), farewell to a traveller = Abu Dawud 2600 (2601);
   missing numbers were added only where the text of the dua, or the command it rests on, stands in that hadith.
   One line per dua, in the order of the dataset: "book numbers; book numbers; =grade". '' = keep the dataset's own line. */
(function (root) {
  'use strict';
  const QULS = 'abudawud 5082; tirmidhi 3575', SAYYID = 'bukhari 6306, 6323; ahmad IV/122–125; nasai VIII/279–280';
  const AFTER = 'abudawud 1523; nasai 1336; =hasan';
  const BOTH = [   // shared by morning and evening
    'tirmidhi 2879', QULS, QULS, QULS,
    'muslim 2723; abudawud 5071; tirmidhi 3390; =sahih',
    'adab 1199; tirmidhi 3391; abudawud 5068; ahmad XI/354; ibnmajah 3868', SAYYID,
    'adab 701; abudawud 5090; ahmad V/42; =hasan',
    'adab 1200; abudawud 5074; nasai VII/282; ibnmajah 3871; hakim 1/517–518',
    'adab 1202; tirmidhi 3392; abudawud 5067',
    'tirmidhi 3388; abudawud 5088; ibnmajah 3869; hakim 1/514; ahmad 446, 474',
    'ahmad IV/337; abudawud 5072; tirmidhi 3389; ibnmajah 3870; amal 4; ibnsunni 68',
    'amal 575; hakim 1/545; targhib 661; sahihah 227; =hasan',
    'ahmad III/406, 407; darimi II/292; ibnsunni 34; mishkat 2415; jami 4674; =sahih',
    'bukhari 3293, 6403; muslim 2691; tirmidhi 3468; ibnmajah 3798',
    'muslim 2726'];
  const SRC = {
    'daily-dua': ['bukhari 6324', 'bukhari 6324, 6312, 6314', 'bukhari 142; muslim 375', 'tirmidhi 7', 'bukhari 5376; muslim 2022',
      'abudawud 3767', 'tirmidhi 3458', 'muslim 713', 'muslim 713', 'tirmidhi 25; bayhaqi', 'muslim 234; tirmidhi 55; nasai 148',
      'abudawud 2357; bayhaqi IV/239; hakim 1484', 'tirmidhi 2698', 'tirmidhi', 'abudawud 5095; tirmidhi 3426',
      'abudawud 5094; tirmidhi 3427; ibnmajah 3884; nasai', 'muslim 1342', 'abudawud 2600', 'tirmidhi 3444',
      'ahmad; abudawud 4020; tirmidhi; hakim', 'abudawud 4023; tirmidhi; ibnmajah', 'abudawud 2602; tirmidhi 3446', 'bukhari 1032', 'bukhari 1014',
      'bukhari 846; muslim 71', 'abudawud 5097; ibnmajah 3727', SAYYID, 'ibnhibban', 'muslim 918', 'tirmidhi 3563', 'abudawud 1555',
      'bukhari 6224', 'bukhari 6224', 'bukhari 6224', 'ahmad; irwa 1/115; =sahih', 'quran 23:97–98',
      'abudawud 529; tirmidhi 211; nasai 680; ibnmajah 722', 'quran 14:41'],
    'dhikr-after-salah': ['muslim 591', 'muslim 591', 'bukhari 844; muslim 593', 'muslim 594', '', '', '', 'muslim 597', 'kubra 9/44; ibnhibban; =sahih',
      AFTER, AFTER, AFTER, 'ibnmajah 925; ahmad VI/305, 322; =sahih'],
    'evening-dhikr': BOTH.concat(['muslim 2691, 2692; targhib 653', 'muslim 2702; bukhari 6307', 'ahmad XI/290; amal 596; targhib 652; jami 6427']),
    'morning-dhikr': BOTH.concat(['ibnmajah 925; ibnsunni 54, 110; ahmad VI/294, 305, 318, 322; =sahih', 'muslim 2691, 2692; targhib 653', 'muslim 2702; bukhari 6307']),
    'selected-dua': ['quran 2:201; bukhari 6389; muslim 2690', 'tirmidhi 3522; ahmad VI/315', 'muslim 2654', 'quran 3:8', 'muslim 2739',
      'bukhari 6616; muslim 2707', 'abudawud 1555', 'ibnmajah 3803; hakim 1/499']
  };
  const K = 'bukhari adab muslim tirmidhi abudawud nasai kubra amal ibnmajah ahmad hakim darimi bayhaqi ibnsunni ibnhibban targhib jami sahihah mishkat irwa quran'.split(' ');
  const LAT = ['al-Bukhari', 'al-Bukhari, al-Adab al-Mufrad', 'Muslim', 'at-Tirmidhi', 'Abu Dawud', "an-Nasa'i", "an-Nasa'i, as-Sunan al-Kubra", "an-Nasa'i, Amal al-Yawm wal-Laylah", 'Ibn Majah', 'Ahmad', 'al-Hakim', 'ad-Darimi', 'al-Bayhaqi', 'Ibn as-Sunni', 'Ibn Hibban', 'Sahih at-Targhib', 'Sahih al-Jami', 'as-Silsilah as-Sahihah', 'Mishkat al-Masabih', 'al-Irwa', 'Quran'];
  const N = {
    en: LAT,
    ru: ['аль-Бухари', 'аль-Бухари, «аль-Адаб аль-муфрад»', 'Муслим', 'ат-Тирмизи', 'Абу Дауд', 'ан-Насаи', 'ан-Насаи, «ас-Сунан аль-кубра»', 'ан-Насаи, «Амаль аль-яум ва-ль-лейля»', 'Ибн Маджа', 'Ахмад', 'аль-Хаким', 'ад-Дарими', 'аль-Байхаки', 'Ибн ас-Сунни', 'Ибн Хиббан', '«Сахих ат-Таргиб»', '«Сахих аль-Джами»', '«ас-Сильсиля ас-сахиха»', '«Мишкат аль-масабих»', '«аль-Ирва»', 'Коран'],
    tj: ['ал-Бухорӣ', 'ал-Бухорӣ, «ал-Адаб ал-муфрад»', 'Муслим', 'ат-Тирмизӣ', 'Абӯ Довуд', 'ан-Насоӣ', 'ан-Насоӣ, «ас-Сунан ал-кубро»', 'ан-Насоӣ, «Амал ал-явм ва-л-лайла»', 'Ибни Моҷа', 'Аҳмад', 'ал-Ҳоким', 'ад-Доримӣ', 'ал-Байҳақӣ', 'Ибни ас-Суннӣ', 'Ибни Ҳиббон', '«Саҳеҳ ат-Тарғиб»', '«Саҳеҳ ал-Ҷомеъ»', '«ас-Силсила ас-саҳиҳа»', '«Мишкот ал-масобиҳ»', '«ал-Ирво»', 'Қуръон'],
    ar: ['البخاري', 'البخاري في الأدب المفرد', 'مسلم', 'الترمذي', 'أبو داود', 'النسائي', 'النسائي في السنن الكبرى', 'النسائي في عمل اليوم والليلة', 'ابن ماجه', 'أحمد', 'الحاكم', 'الدارمي', 'البيهقي', 'ابن السني', 'ابن حبان', 'صحيح الترغيب', 'صحيح الجامع', 'السلسلة الصحيحة', 'مشكاة المصابيح', 'الإرواء', 'القرآن'],
    tr: ['Buhârî', 'Buhârî, el-Edebü\'l-müfred', 'Müslim', 'Tirmizî', 'Ebû Dâvûd', 'Nesâî', 'Nesâî, es-Sünenü\'l-kübrâ', 'Nesâî, Amelü\'l-yevm ve\'l-leyle', 'İbn Mâce', 'Ahmed', 'Hâkim', 'Dârimî', 'Beyhakî', 'İbnü\'s-Sünnî', 'İbn Hibbân', 'Sahîhu\'t-Terğîb', 'Sahîhu\'l-Câmi', 'es-Silsiletü\'s-sahîha', 'Mişkâtü\'l-Mesâbîh', 'el-İrvâ', 'Kur\'an'],
    zh: ['布哈里', '布哈里《单独的礼仪》', '穆斯林', '提尔米济', '艾卜·达乌德', '奈萨仪', '奈萨仪《大圣训集》', '奈萨仪《昼夜功修》', '伊本·马哲', '艾哈迈德', '哈基姆', '达里米', '白哈基', '伊本·逊尼', '伊本·希班', 'Sahih at-Targhib', 'Sahih al-Jami', 'as-Silsilah as-Sahihah', 'Mishkat al-Masabih', 'al-Irwa', '古兰经'],
    fr: LAT.map(x => x.replace('al-Bukhari', 'al-Boukhari').replace('Abu Dawud', 'Abou Dawoud').replace('Quran', 'Coran')),
    de: LAT.map(x => x.replace('al-Bukhari', 'al-Buchari').replace('Quran', 'Koran')),
    id: LAT.map(x => x.replace('at-Tirmidhi', 'at-Tirmidzi').replace('Quran', 'Al-Qur\'an')),
    ms: LAT.map(x => x.replace('at-Tirmidhi', 'at-Tirmizi').replace('Quran', 'Al-Quran'))
  };
  const G = { sahih: { ru: 'достоверный', tj: 'саҳеҳ', ar: 'صحيح', tr: 'sahih', zh: '正确', en: 'sahih' }, hasan: { ru: 'хороший', tj: 'ҳасан', ar: 'حسن', tr: 'hasen', zh: '良好', en: 'hasan' } };
  const SITE = ['bukhari', 'muslim', 'tirmidhi', 'abudawud', 'nasai', 'ibnmajah'];
  // What the dataset said when this list was made: if its order ever changes, its own line is shown instead of a wrong one.
  const LEN = { 'daily-dua': 38, 'dhikr-after-salah': 13, 'evening-dhikr': 19, 'morning-dhikr': 19, 'selected-dua': 8 };
  function parts(cat, i, n) { const s = n === LEN[cat] && SRC[cat] && SRC[cat][i]; return s ? s.split('; ').map(p => p[0] === '=' ? { g: p.slice(1) } : { b: p.split(' ')[0], n: p.slice(p.split(' ')[0].length + 1) }) : null; }
  function html(cat, i, n, lang) {
    const P = parts(cat, i, n); if (!P) return '';
    const L = N[lang] || N.en, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return P.map(p => {
      if (p.g) return esc(G[p.g][lang] || G[p.g].en);
      const t = esc(L[K.indexOf(p.b)]) + (p.n ? ' ' + esc(p.n) : ''), m = /^\d+/.exec(p.n);
      const url = p.b === 'quran' ? 'https://quran.com/' + p.n.replace(':', '/').replace('–', '-') : m && !/^\d+\//.test(p.n) && SITE.includes(p.b) ? 'https://sunnah.com/' + p.b + ':' + m[0] : '';
      return url ? '<a href="' + url + '" target="_blank" rel="noopener">' + t + '</a>' : t;
    }).join(lang === 'ar' ? '؛ ' : '; ');
  }
  const api = { html, parts, SRC, N, K, LEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AMDuaSources = api;
})(typeof window !== 'undefined' ? window : globalThis);
