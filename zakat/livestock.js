/* Zakat on livestock that grazes freely most of the year.
   Camels and sheep: al-Bukhari 1454 (the letter of Abu Bakr). Cattle: at-Tirmidhi 622, Abu Dawud 1576.
   Returns for each kind a list of options; an option is a list of [count, animal]:
   sheep · bm / bl / hq / jd = she-camel that has completed 1 / 2 / 3 / 4 years · tb = one-year calf · ms = two-year cow */
(function (root) {
  'use strict';
  const mixes = (n, a, A, b, B) => {           // every way to write the tens of n as a·x + b·y
    const t = Math.floor(n / 10) * 10, out = [];
    for (let y = Math.floor(t / b); y >= 0; y--) if ((t - b * y) % a === 0) out.push([[(t - b * y) / a, A], [y, B]].filter(p => p[0]));
    return out;
  };
  function camels(n) {
    n = Math.floor(n); if (n < 5) return [];
    if (n < 25) return [[[Math.floor(n / 5), 'sheep']]];
    const T = [[35, 1, 'bm'], [45, 1, 'bl'], [60, 1, 'hq'], [75, 1, 'jd'], [90, 2, 'bl'], [120, 2, 'hq']];
    for (const [max, c, k] of T) if (n <= max) return [[[c, k]]];
    return mixes(n, 40, 'bl', 50, 'hq');
  }
  function cows(n) {
    n = Math.floor(n); if (n < 30) return [];
    if (n < 40) return [[[1, 'tb']]];
    if (n < 60) return [[[1, 'ms']]];
    return mixes(n, 30, 'tb', 40, 'ms');
  }
  function sheep(n) {
    n = Math.floor(n); if (n < 40) return [];
    return [[[n <= 120 ? 1 : n <= 200 ? 2 : n < 400 ? 3 : Math.floor(n / 100), 'sheep']]];
  }
  const MIN = { camels: 5, cows: 30, sheep: 40 };
  const W = {
    en: { sheep: 'sheep or goat', bm: 'she-camel (1 year completed)', bl: 'she-camel (2 years completed)', hq: 'she-camel (3 years completed)', jd: 'she-camel (4 years completed)', tb: 'calf (1 year completed)', ms: 'cow (2 years completed)', or: 'or', none: 'no Zakat, it starts from {n}', note: 'Counts animals that graze freely most of the year, after a full lunar year. Scholars differ on some details; before giving, ask a scholar you trust.', src: 'al-Bukhari 1454, at-Tirmidhi 622', crop: 'Due only if the harvest reached 653 kg (five wasqs, al-Bukhari 1484).' },
    ru: { sheep: 'овца или коза', bm: 'верблюдица (исполнился 1 год)', bl: 'верблюдица (исполнилось 2 года)', hq: 'верблюдица (исполнилось 3 года)', jd: 'верблюдица (исполнилось 4 года)', tb: 'телёнок (исполнился 1 год)', ms: 'корова (исполнилось 2 года)', or: 'или', none: 'закята нет, он начинается с {n}', note: 'Считаются животные, которые большую часть года свободно пасутся, когда прошёл полный лунный год. В некоторых деталях учёные расходятся; перед выплатой спросите учёного, которому доверяете.', src: 'аль-Бухари 1454, ат-Тирмизи 622', crop: 'Обязателен, только если урожай достиг 653 кг (пять васков, аль-Бухари 1484).' },
    tj: { sheep: 'гӯсфанд ё буз', bm: 'модашутур (1-сола шудааст)', bl: 'модашутур (2-сола шудааст)', hq: 'модашутур (3-сола шудааст)', jd: 'модашутур (4-сола шудааст)', tb: 'гӯсола (1-сола шудааст)', ms: 'гов (2-сола шудааст)', or: 'ё', none: 'закот нест, он аз {n} оғоз мешавад', note: 'Ҳайвонҳое ҳисоб мешаванд, ки бештари сол озод мечаранд ва як соли пурраи қамарӣ гузаштааст. Дар баъзе ҷузъиёт олимон ихтилоф доранд; пеш аз додан аз олими боэътимод пурсед.', src: 'ал-Бухорӣ 1454, ат-Тирмизӣ 622', crop: 'Танҳо вақте воҷиб аст, ки ҳосил ба 653 кг расад (панҷ васқ, ал-Бухорӣ 1484).' },
    ar: { sheep: 'شاة', bm: 'بنت مخاض (أتمّت سنة)', bl: 'بنت لبون (أتمّت سنتين)', hq: 'حِقّة (أتمّت ثلاث سنين)', jd: 'جَذَعة (أتمّت أربع سنين)', tb: 'تبيع أو تبيعة (أتمّ سنة)', ms: 'مُسنّة (أتمّت سنتين)', or: 'أو', none: 'لا زكاة، ويبدأ النصاب من {n}', note: 'تُحسب السائمة التي ترعى أكثر السنة بعد تمام الحول. وقد اختلف العلماء في بعض التفاصيل؛ فاسأل عالماً تثق به قبل الإخراج.', src: 'البخاري 1454، الترمذي 622', crop: 'لا تجب إلا إذا بلغ المحصول 653 كغ (خمسة أوسق، البخاري 1484).' },
    id: { sheep: 'domba atau kambing', bm: 'unta betina (genap 1 tahun)', bl: 'unta betina (genap 2 tahun)', hq: 'unta betina (genap 3 tahun)', jd: 'unta betina (genap 4 tahun)', tb: 'anak sapi (genap 1 tahun)', ms: 'sapi betina (genap 2 tahun)', or: 'atau', none: 'tidak ada zakat, dimulai dari {n}', note: 'Yang dihitung adalah hewan yang digembalakan bebas hampir sepanjang tahun setelah genap satu tahun hijriah. Ulama berbeda pendapat dalam beberapa rincian; sebelum menunaikan, tanyakan kepada ulama yang Anda percaya.', src: 'al-Bukhari 1454, at-Tirmidzi 622', crop: 'Wajib hanya jika panen mencapai 653 kg (lima wasaq, al-Bukhari 1484).' },
    tr: { sheep: 'koyun veya keçi', bm: 'dişi deve (1 yaşını doldurmuş)', bl: 'dişi deve (2 yaşını doldurmuş)', hq: 'dişi deve (3 yaşını doldurmuş)', jd: 'dişi deve (4 yaşını doldurmuş)', tb: 'buzağı (1 yaşını doldurmuş)', ms: 'inek (2 yaşını doldurmuş)', or: 'veya', none: 'zekât yok, {n} hayvandan başlar', note: 'Yılın çoğunda serbestçe otlayan ve üzerinden bir kamerî yıl geçen hayvanlar hesaplanır. Âlimler bazı ayrıntılarda farklı görüştedir; vermeden önce güvendiğiniz bir âlime sorun.', src: 'Buhârî 1454, Tirmizî 622', crop: 'Yalnızca ürün 653 kg\'a ulaşırsa gerekir (beş vesk, Buhârî 1484).' },
    zh: { sheep: '只绵羊或山羊', bm: '头母驼（满 1 岁）', bl: '头母驼（满 2 岁）', hq: '头母驼（满 3 岁）', jd: '头母驼（满 4 岁）', tb: '头牛犊（满 1 岁）', ms: '头母牛（满 2 岁）', or: '或', none: '无需缴纳天课，从 {n} 头起征', note: '仅计算一年中大部分时间自由放牧、且满一个伊历年的牲畜。学者对部分细节有不同意见；缴纳前请咨询您信任的学者。', src: '布哈里 1454，提尔米济 622', crop: '收成达到 653 公斤时才须缴纳（五韦斯格，布哈里 1484）。' },
    ms: { sheep: 'biri-biri atau kambing', bm: 'unta betina (genap 1 tahun)', bl: 'unta betina (genap 2 tahun)', hq: 'unta betina (genap 3 tahun)', jd: 'unta betina (genap 4 tahun)', tb: 'anak lembu (genap 1 tahun)', ms: 'lembu betina (genap 2 tahun)', or: 'atau', none: 'tiada zakat, bermula daripada {n}', note: 'Yang dikira ialah haiwan yang meragut bebas hampir sepanjang tahun selepas genap setahun hijrah. Ulama berbeza pendapat dalam beberapa perincian; sebelum menunaikan, tanya ulama yang anda percayai.', src: 'al-Bukhari 1454, at-Tirmizi 622', crop: 'Wajib hanya jika hasil mencapai 653 kg (lima wasaq, al-Bukhari 1484).' },
    fr: { sheep: 'mouton ou chèvre', bm: 'chamelle (1 an révolu)', bl: 'chamelle (2 ans révolus)', hq: 'chamelle (3 ans révolus)', jd: 'chamelle (4 ans révolus)', tb: 'veau (1 an révolu)', ms: 'vache (2 ans révolus)', or: 'ou', none: 'pas de zakat, elle commence à {n}', note: 'On compte les bêtes qui paissent librement la plus grande partie de l\'année, après une année lunaire complète. Les savants divergent sur certains détails ; avant de donner, interrogez un savant de confiance.', src: 'al-Boukhari 1454, at-Tirmidhi 622', crop: 'Due seulement si la récolte atteint 653 kg (cinq wasqs, al-Boukhari 1484).' },
    de: { sheep: 'Schaf oder Ziege', bm: 'Kamelstute (1 Jahr vollendet)', bl: 'Kamelstute (2 Jahre vollendet)', hq: 'Kamelstute (3 Jahre vollendet)', jd: 'Kamelstute (4 Jahre vollendet)', tb: 'Kalb (1 Jahr vollendet)', ms: 'Kuh (2 Jahre vollendet)', or: 'oder', none: 'keine Zakat, sie beginnt ab {n}', note: 'Gezählt werden Tiere, die den größten Teil des Jahres frei weiden, nach einem vollen Mondjahr. In einigen Einzelheiten sind die Gelehrten verschiedener Ansicht; fragen Sie vor dem Geben einen Gelehrten, dem Sie vertrauen.', src: 'al-Buchari 1454, at-Tirmidhi 622', crop: 'Nur fällig, wenn die Ernte 653 kg erreicht (fünf Wasq, al-Buchari 1484).' }
  };
  function line(kind, n, lang) {
    const w = W[lang] || W.en, o = { camels, cows, sheep }[kind](n);
    if (!o.length) return w.none.replace('{n}', MIN[kind]);
    return o.map(m => m.map(([c, k]) => lang === 'zh' ? c + ' ' + w[k] : c + ' × ' + w[k]).join(' + ')).join(' ' + w.or + ' ');
  }
  const api = { camels, cows, sheep, line, words: l => W[l] || W.en, W };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AMLivestock = api;
})(typeof window !== 'undefined' ? window : globalThis);
