/* AM Network — live "AI reads a request" demo (30 Nov 2026).
 * A fictional request is shown being read: contact details are masked, the text is translated,
 * the AI hint assembles itself, and a giver helps directly. Everything here is our own HTML —
 * no AI-generated text or video — so every word on screen is exactly what we mean.
 * Usage: <div data-amn-demo></div>. Language follows <html lang> (changes are watched).
 * Under prefers-reduced-motion the final state is shown without animation.
 */
(function () {
  'use strict';
  // Original request (fictional) is in Tajik; a Tajik reader sees it translated into English.
  const ORIG = {
    lang: 'tj',
    parts: ['Ассалому алайкум. Номам ', { k: 'name', v: 'Малика Раҳимова' },
      ', шавҳарам соли гузашта вафот кард. Се фарзанд дорам, ба иҷора 900 сомонӣ медиҳам ва кор надорам. Барои се моҳ ёрӣ лозим. Телефон: ',
      { k: 'phone', v: '+992 90 123 45 67' }]
  };
  const L = {
    en: {
      eyebrow: 'Live example', title: 'Watch the AI read a request',
      sub: 'A made-up request. Real ones go through exactly these steps.',
      st: ['Request', 'Privacy', 'Translation', 'AI hint', 'Direct help'],
      orig: 'Original · Tajik', masked: 'hidden', tr: 'Translated by AI', trFrom: 'Translated from Tajik',
      story: ['Assalamu alaikum. My name is ', { k: 'name' }, ', my husband died last year. I have three children, pay 900 somoni rent and have no work. I need help for three months. Phone: ', { k: 'phone' }],
      ai: 'AI review — a hint, not a fatwa', cat: 'May fit: the poor (al-fuqara, Quran 9:60)',
      need: 'Need', needV: 'high', chkH: 'What the giver should check',
      chk: ['Death certificate of the husband', 'Rent agreement or receipt', 'No savings above nisab'],
      flag: 'No red flags found', unv: 'Not verified by AM Network',
      give: 'A charity or donor checks it and helps directly', nothru: 'Money never passes through AM Network',
      family: 'Family', giver: 'Giver', replay: 'Replay'
    },
    ru: {
      eyebrow: 'Живой пример', title: 'Посмотрите, как ИИ читает заявку',
      sub: 'Заявка придумана. Настоящие проходят ровно эти шаги.',
      st: ['Заявка', 'Приватность', 'Перевод', 'Подсказка ИИ', 'Помощь напрямую'],
      orig: 'Оригинал · таджикский', masked: 'скрыто', tr: 'Перевёл ИИ', trFrom: 'Переведено с таджикского',
      story: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, ', мой муж умер в прошлом году. У меня трое детей, плачу 900 сомони за аренду и не имею работы. Нужна помощь на три месяца. Телефон: ', { k: 'phone' }],
      ai: 'Разбор ИИ — подсказка, не фетва', cat: 'Может подходить: бедные (аль-фукара, Коран 9:60)',
      need: 'Нужда', needV: 'высокая', chkH: 'Что дарителю проверить',
      chk: ['Свидетельство о смерти мужа', 'Договор или квитанция за аренду', 'Нет сбережений выше нисаба'],
      flag: 'Тревожных признаков нет', unv: 'Не проверено AM Network',
      give: 'Фонд или донор проверяет и помогает напрямую', nothru: 'Деньги никогда не проходят через AM Network',
      family: 'Семья', giver: 'Даритель', replay: 'Ещё раз'
    }
  };
  L.tj = {
    eyebrow: 'Намунаи зинда', title: 'Бубинед, ки ЗИ дархостро чӣ тавр мехонад',
    sub: 'Дархост сохта шудааст. Дархостҳои воқеӣ маҳз ҳамин қадамҳоро мегузаранд.',
    st: ['Дархост', 'Махфият', 'Тарҷума', 'Маслиҳати ЗИ', 'Ёрии мустақим'],
    orig: 'Аслӣ · тоҷикӣ', masked: 'пинҳон', tr: 'ЗИ тарҷума кард', trFrom: 'Аз тоҷикӣ тарҷума шуд',
    story: ['Ассалому алайкум. Номам ', { k: 'name' }, ', шавҳарам соли гузашта вафот кард. Се фарзанд дорам, ба иҷора 900 сомонӣ медиҳам ва кор надорам. Барои се моҳ ёрӣ лозим. Телефон: ', { k: 'phone' }],
    ai: 'Таҳлили ЗИ — маслиҳат, на фатво', cat: 'Шояд мувофиқ бошад: фақирон (ал-фуқаро, Қуръон 9:60)',
    need: 'Ниёз', needV: 'баланд', chkH: 'Хайрхоҳ чиро тафтиш кунад',
    chk: ['Шаҳодатномаи вафоти шавҳар', 'Шартнома ё квитансияи иҷора', 'Пасандоз аз нисоб зиёд нест'],
    flag: 'Аломатҳои хатар ёфт нашуд', unv: 'Аз ҷониби AM Network тафтиш нашудааст',
    give: 'Бунёд ё хайрхоҳ тафтиш мекунад ва мустақиман кӯмак мерасонад', nothru: 'Пул ҳеҷ гоҳ аз AM Network намегузарад',
    family: 'Оила', giver: 'Хайрхоҳ', replay: 'Боз як бор'
  };
  L.ar = {
    eyebrow: 'مثال حي', title: 'شاهد الذكاء الاصطناعي يقرأ طلبًا',
    sub: 'طلب متخيَّل. الطلبات الحقيقية تمر بهذه الخطوات نفسها.',
    st: ['الطلب', 'الخصوصية', 'الترجمة', 'تلميح الذكاء', 'مساعدة مباشرة'],
    orig: 'الأصل · الطاجيكية', masked: 'مخفي', tr: 'ترجمه الذكاء الاصطناعي', trFrom: 'مترجم من الطاجيكية',
    story: ['السلام عليكم. اسمي ', { k: 'name' }, '، توفي زوجي العام الماضي. لديّ ثلاثة أطفال، أدفع 900 سوموني إيجارًا ولا عمل لي. أحتاج إلى مساعدة لمدة ثلاثة أشهر. الهاتف: ', { k: 'phone' }],
    ai: 'مراجعة الذكاء الاصطناعي — تلميح، لا فتوى', cat: 'قد ينطبق: الفقراء (القرآن 9:60)',
    need: 'الحاجة', needV: 'عالية', chkH: 'ما ينبغي للمانح التحقق منه',
    chk: ['شهادة وفاة الزوج', 'عقد الإيجار أو إيصاله', 'لا مدخرات فوق النصاب'],
    flag: 'لم تُرصد علامات تحذير', unv: 'لم تتحقق منه AM Network',
    give: 'جمعية خيرية أو متبرع يتحقق ويساعد مباشرة', nothru: 'المال لا يمر أبدًا عبر AM Network',
    family: 'الأسرة', giver: 'المانح', replay: 'إعادة'
  };
  L.id = {
    eyebrow: 'Contoh langsung', title: 'Lihat AI membaca sebuah permohonan',
    sub: 'Permohonan rekaan. Yang asli melalui langkah yang persis sama.',
    st: ['Permohonan', 'Privasi', 'Terjemahan', 'Petunjuk AI', 'Bantu langsung'],
    orig: 'Asli · bahasa Tajik', masked: 'disembunyikan', tr: 'Diterjemahkan AI', trFrom: 'Diterjemahkan dari bahasa Tajik',
    story: ['Assalamu alaikum. Nama saya ', { k: 'name' }, ', suami saya meninggal tahun lalu. Saya punya tiga anak, membayar sewa 900 somoni dan tidak bekerja. Saya butuh bantuan selama tiga bulan. Telepon: ', { k: 'phone' }],
    ai: 'Tinjauan AI — petunjuk, bukan fatwa', cat: 'Mungkin cocok: fakir (al-fuqara, Al-Qur\'an 9:60)',
    need: 'Kebutuhan', needV: 'tinggi', chkH: 'Yang perlu diperiksa pemberi',
    chk: ['Akta kematian suami', 'Perjanjian atau kuitansi sewa', 'Tidak ada tabungan di atas nisab'],
    flag: 'Tidak ada tanda bahaya', unv: 'Tidak diverifikasi oleh AM Network',
    give: 'Lembaga amal atau donatur memeriksa dan membantu langsung', nothru: 'Uang tidak pernah melewati AM Network',
    family: 'Keluarga', giver: 'Pemberi', replay: 'Ulangi'
  };
  L.tr = {
    eyebrow: 'Canlı örnek', title: 'Yapay zekânın bir başvuruyu okuyuşunu izleyin',
    sub: 'Uydurma bir başvuru. Gerçekleri de tam olarak bu adımlardan geçer.',
    st: ['Başvuru', 'Gizlilik', 'Çeviri', 'YZ ipucu', 'Doğrudan yardım'],
    orig: 'Orijinal · Tacikçe', masked: 'gizli', tr: 'YZ tarafından çevrildi', trFrom: 'Tacikçeden çevrildi',
    story: ['Esselamu aleyküm. Adım ', { k: 'name' }, ', eşim geçen yıl vefat etti. Üç çocuğum var, 900 somoni kira ödüyorum ve işim yok. Üç ay için yardıma ihtiyacım var. Telefon: ', { k: 'phone' }],
    ai: 'YZ değerlendirmesi — ipucu, fetva değil', cat: 'Uygun olabilir: fakirler (el-fukara, Kur\'an 9:60)',
    need: 'İhtiyaç', needV: 'yüksek', chkH: 'Bağışçının kontrol etmesi gerekenler',
    chk: ['Eşin ölüm belgesi', 'Kira sözleşmesi veya makbuzu', 'Nisabı aşan birikim yok'],
    flag: 'Uyarı işareti bulunmadı', unv: 'AM Network tarafından doğrulanmadı',
    give: 'Bir hayır kurumu veya bağışçı kontrol eder ve doğrudan yardım eder', nothru: 'Para asla AM Network üzerinden geçmez',
    family: 'Aile', giver: 'Bağışçı', replay: 'Tekrar'
  };
  L.zh = {
    eyebrow: '实时示例', title: '看 AI 如何阅读一份求助申请',
    sub: '这是一份虚构的申请。真实申请也经过完全相同的步骤。',
    st: ['申请', '隐私', '翻译', 'AI 提示', '直接帮助'],
    orig: '原文 · 塔吉克语', masked: '已隐藏', tr: 'AI 翻译', trFrom: '译自塔吉克语',
    story: ['愿主赐你平安。我叫', { k: 'name' }, '，我丈夫去年去世了。我有三个孩子，每月房租 900 索莫尼，没有工作。我需要三个月的帮助。电话：', { k: 'phone' }],
    ai: 'AI 审阅——仅为提示，不是教法裁决', cat: '可能符合：贫困者（al-fuqara，《古兰经》9:60）',
    need: '需求', needV: '高', chkH: '捐助者应核实的事项',
    chk: ['丈夫的死亡证明', '租房合同或收据', '没有超过尼萨布的积蓄'],
    flag: '未发现危险信号', unv: '未经 AM Network 核实',
    give: '慈善机构或捐助者核实后直接帮助', nothru: '资金从不经过 AM Network',
    family: '家庭', giver: '捐助者', replay: '重播'
  };
  L.ms = {
    eyebrow: 'Contoh langsung', title: 'Lihat AI membaca satu permohonan',
    sub: 'Permohonan rekaan. Permohonan sebenar melalui langkah yang sama.',
    st: ['Permohonan', 'Privasi', 'Terjemahan', 'Petunjuk AI', 'Bantuan terus'],
    orig: 'Asal · bahasa Tajik', masked: 'disembunyikan', tr: 'Diterjemah oleh AI', trFrom: 'Diterjemah daripada bahasa Tajik',
    story: ['Assalamualaikum. Nama saya ', { k: 'name' }, ', suami saya meninggal dunia tahun lepas. Saya ada tiga orang anak, membayar sewa 900 somoni dan tidak bekerja. Saya perlukan bantuan selama tiga bulan. Telefon: ', { k: 'phone' }],
    ai: 'Semakan AI — petunjuk, bukan fatwa', cat: 'Mungkin layak: fakir (al-fuqara, Al-Quran 9:60)',
    need: 'Keperluan', needV: 'tinggi', chkH: 'Perkara yang perlu disemak pemberi',
    chk: ['Sijil kematian suami', 'Perjanjian atau resit sewa', 'Tiada simpanan melebihi nisab'],
    flag: 'Tiada tanda amaran ditemui', unv: 'Tidak disahkan oleh AM Network',
    give: 'Badan amal atau penderma menyemak dan membantu terus', nothru: 'Wang tidak pernah melalui AM Network',
    family: 'Keluarga', giver: 'Pemberi', replay: 'Ulang'
  };
  L.fr = {
    eyebrow: 'Exemple en direct', title: 'Regardez l\'IA lire une demande',
    sub: 'Une demande inventée. Les vraies suivent exactement ces étapes.',
    st: ['Demande', 'Vie privée', 'Traduction', 'Indice IA', 'Aide directe'],
    orig: 'Original · tadjik', masked: 'masqué', tr: 'Traduit par l\'IA', trFrom: 'Traduit du tadjik',
    story: ['Assalamou alaykoum. Je m\'appelle ', { k: 'name' }, ', mon mari est décédé l\'an dernier. J\'ai trois enfants, je paie 900 somonis de loyer et je n\'ai pas de travail. J\'ai besoin d\'aide pendant trois mois. Téléphone : ', { k: 'phone' }],
    ai: 'Analyse IA — un indice, pas une fatwa', cat: 'Peut correspondre : les pauvres (al-fuqara, Coran 9:60)',
    need: 'Besoin', needV: 'élevé', chkH: 'Ce que le donateur doit vérifier',
    chk: ['Acte de décès du mari', 'Bail ou quittance de loyer', 'Pas d\'épargne au-dessus du nisab'],
    flag: 'Aucun signal d\'alerte', unv: 'Non vérifié par AM Network',
    give: 'Une association ou un donateur vérifie et aide directement', nothru: 'L\'argent ne passe jamais par AM Network',
    family: 'Famille', giver: 'Donateur', replay: 'Rejouer'
  };
  L.de = {
    eyebrow: 'Live-Beispiel', title: 'Sehen Sie, wie die KI eine Anfrage liest',
    sub: 'Eine erfundene Anfrage. Echte durchlaufen genau diese Schritte.',
    st: ['Anfrage', 'Datenschutz', 'Übersetzung', 'KI-Hinweis', 'Direkte Hilfe'],
    orig: 'Original · Tadschikisch', masked: 'verborgen', tr: 'Von KI übersetzt', trFrom: 'Aus dem Tadschikischen übersetzt',
    story: ['Assalamu alaikum. Mein Name ist ', { k: 'name' }, ', mein Mann ist letztes Jahr gestorben. Ich habe drei Kinder, zahle 900 Somoni Miete und habe keine Arbeit. Ich brauche Hilfe für drei Monate. Telefon: ', { k: 'phone' }],
    ai: 'KI-Prüfung — ein Hinweis, keine Fatwa', cat: 'Könnte passen: die Armen (al-fuqara, Koran 9:60)',
    need: 'Bedarf', needV: 'hoch', chkH: 'Was der Geber prüfen sollte',
    chk: ['Sterbeurkunde des Mannes', 'Mietvertrag oder Mietquittung', 'Keine Ersparnisse über dem Nisab'],
    flag: 'Keine Warnzeichen gefunden', unv: 'Nicht von AM Network geprüft',
    give: 'Eine Hilfsorganisation oder ein Spender prüft und hilft direkt', nothru: 'Geld läuft nie über AM Network',
    family: 'Familie', giver: 'Geber', replay: 'Nochmal'
  };

  const css = `
.amd{position:relative;max-width:980px;margin:34px auto 0;border-radius:28px;padding:22px 20px 20px;text-align:left;
  background:radial-gradient(120% 80% at 0% 0%,rgba(201,168,76,.16),transparent 55%),radial-gradient(90% 70% at 100% 100%,rgba(42,157,116,.14),transparent 60%),linear-gradient(160deg,#0F2A1D,#0A1A11);
  border:1px solid rgba(201,168,76,.32);box-shadow:0 30px 80px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06);color:#F3EEDF;overflow:hidden;isolation:isolate}
.amd::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 70%,rgba(232,200,122,.10) 80%,transparent 90%);animation:amdSpin 14s linear infinite}
@keyframes amdSpin{to{transform:rotate(1turn)}}
.amd-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.amd-eye{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#E8C87A;display:flex;align-items:center;gap:8px}
.amd-eye i{width:8px;height:8px;border-radius:50%;background:#5FD39A;box-shadow:0 0 0 0 rgba(95,211,154,.6);animation:amdPulse 1.8s infinite}
@keyframes amdPulse{70%{box-shadow:0 0 0 10px rgba(95,211,154,0)}100%{box-shadow:0 0 0 0 rgba(95,211,154,0)}}
.amd-title{font-family:'Cormorant Garamond',serif;font-size:clamp(24px,4.4vw,34px);font-weight:700;line-height:1.15;margin-top:6px;color:#fff}
.amd-sub{font-size:12.5px;color:rgba(243,238,223,.6);margin-top:4px}
.amd-replay{border:1px solid rgba(232,200,122,.4);background:rgba(255,255,255,.04);color:#E8C87A;border-radius:999px;padding:8px 14px;font:600 12.5px 'DM Sans',sans-serif;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s}
.amd.done .amd-replay{opacity:1;pointer-events:auto}
.amd-steps{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0 16px;position:relative}
.amd-steps div{font-size:10.5px;font-weight:600;color:rgba(243,238,223,.42);text-align:center;transition:color .4s;position:relative;padding-top:12px}
.amd-steps div::before{content:"";position:absolute;top:0;left:8%;right:8%;height:3px;border-radius:3px;background:rgba(255,255,255,.1)}
.amd-steps div::after{content:"";position:absolute;top:0;left:8%;height:3px;border-radius:3px;width:0;background:linear-gradient(90deg,#C9A84C,#F3DC97);transition:width .9s cubic-bezier(.2,.8,.2,1)}
.amd-steps div.on{color:#F3DC97}.amd-steps div.on::after{width:84%}
.amd-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:stretch}
@media (max-width:760px){.amd-grid{grid-template-columns:1fr}.amd-steps div{font-size:9.5px}.amd{padding:18px 14px 16px;border-radius:24px}}
.amd-pane{position:relative;border-radius:20px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);padding:16px;min-height:220px;overflow:hidden}
.amd-lbl{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:rgba(243,238,223,.5);margin-bottom:10px}
.amd-lbl b{color:#E8C87A;font-weight:700}
.amd-num{font:600 11px 'DM Sans',sans-serif;color:rgba(243,238,223,.45);letter-spacing:.04em}
.amd-text{font-size:14.5px;line-height:1.7;color:#F3EEDF;min-height:120px}
.amd-text .w{opacity:0;transition:opacity .25s}
.amd-text .w.in{opacity:1}
.amd-pii{display:inline-block;border-radius:6px;padding:0 4px;margin:0 1px;transition:filter .5s,background .5s,color .5s}
.amd-pii.mask{filter:blur(0);background:rgba(232,200,122,.16);color:#E8C87A;font-size:12.5px;font-weight:700}
.amd-pii.mask::before{content:"🔒 "}
.amd-pii.blur{filter:blur(5px)}
.amd-scan{position:absolute;left:0;right:0;top:-10%;height:46px;background:linear-gradient(180deg,transparent,rgba(232,200,122,.22),transparent);border-bottom:1px solid rgba(243,220,151,.6);opacity:0;pointer-events:none}
.amd-scan.go{animation:amdScan 1.3s cubic-bezier(.4,0,.2,1) both}
@keyframes amdScan{0%{top:-12%;opacity:0}12%{opacity:1}88%{opacity:1}100%{top:100%;opacity:0}}
.amd-swap{transition:opacity .45s,transform .45s}
.amd-swap.out{opacity:0;transform:translateY(6px)}
.amd-trb{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#9FE3C4;background:rgba(95,211,154,.12);border:1px solid rgba(95,211,154,.3);border-radius:999px;padding:3px 10px;margin-top:10px;opacity:0;transform:translateY(4px);transition:all .5s}
.amd-trb.in{opacity:1;transform:none}
.amd-ai .amd-it{opacity:0;transform:translateY(10px) scale(.98);transition:opacity .5s,transform .6s cubic-bezier(.2,.9,.3,1.2)}
.amd-ai .amd-it.in{opacity:1;transform:none}
.amd-cat{display:inline-block;font-size:13px;font-weight:700;color:#1a1408;background:linear-gradient(135deg,#F3DC97,#C9A84C);border-radius:12px;padding:8px 12px;line-height:1.35}
.amd-need{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12.5px;color:rgba(243,238,223,.7)}
.amd-bar{flex:1;height:8px;border-radius:8px;background:rgba(255,255,255,.08);overflow:hidden}
.amd-bar i{display:block;height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,#E8C87A,#E07A5F);transition:width 1.1s cubic-bezier(.2,.8,.2,1)}
.amd-need b{color:#F3B38F}
.amd-chkh{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:rgba(243,238,223,.5);margin:14px 0 6px}
.amd-chk{list-style:none;margin:0;padding:0}
.amd-chk li{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;margin:6px 0;color:#F3EEDF}
.amd-chk li::before{content:"";flex:0 0 18px;height:18px;border-radius:6px;border:1.5px solid rgba(232,200,122,.6);margin-top:1px;background:center/12px no-repeat}
.amd-chk li.in::before{background-color:rgba(232,200,122,.18);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23F3DC97' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5L20 7'/%3E%3C/svg%3E")}
.amd-flag{font-size:12.5px;color:#9FE3C4;margin-top:10px}
.amd-stamp{position:relative;display:inline-block;margin-top:14px;border:2px solid #E8A04A;color:#E8A04A;border-radius:10px;padding:6px 10px;font:800 11px 'DM Sans',sans-serif;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-3deg) scale(1.6);opacity:0;transition:all .45s cubic-bezier(.2,1.4,.4,1)}
.amd-stamp.in{opacity:.92;transform:rotate(-3deg) scale(1)}
[dir="rtl"] .amd-stamp{transform:rotate(8deg) scale(1.6)}[dir="rtl"] .amd-stamp.in{transform:rotate(8deg) scale(1)}
.amd-flow{position:relative;margin-top:14px;border-radius:20px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);padding:14px 16px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;opacity:.35;transition:opacity .6s}
.amd-flow.on{opacity:1}
.amd-node{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:rgba(243,238,223,.65)}
.amd-node span{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;background:rgba(232,200,122,.12);border:1px solid rgba(232,200,122,.4)}
.amd-path{position:relative;height:44px}
.amd-path svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.amd-path path{fill:none;stroke:rgba(232,200,122,.35);stroke-width:2;stroke-dasharray:4 6}
.amd-coin{position:absolute;top:50%;left:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFF3C4,#E8C87A 45%,#A8812C);box-shadow:0 0 16px rgba(243,220,151,.8);opacity:0}
.amd-flow.on .amd-coin{animation:amdCoin 2.2s cubic-bezier(.45,0,.2,1) .2s both}
@keyframes amdCoin{0%{left:0;opacity:0;transform:translateY(0)}10%{opacity:1}50%{transform:translateY(-14px)}90%{opacity:1}100%{left:100%;opacity:0;transform:translateY(0)}}
[dir="rtl"] .amd-flow.on .amd-coin{animation-name:amdCoinR}
@keyframes amdCoinR{0%{left:100%;opacity:0}10%{opacity:1}50%{transform:translateY(-14px)}90%{opacity:1}100%{left:0;opacity:0;transform:translateY(0)}}
.amd-flowt{grid-column:1/-1;text-align:center;font-size:13px;color:#F3EEDF}
.amd-flowt small{display:block;font-size:11.5px;color:#9FE3C4;margin-top:3px}
[dir="rtl"] .amd{text-align:right}
@media (prefers-reduced-motion:reduce){.amd::before,.amd-eye i{animation:none}}
`;
  let styled = false;
  function addStyle() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const langNow = () => { const l = (document.documentElement.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2); return l === 'tg' ? 'tj' : l; };
  const T = () => L[langNow()] || L.en;

  function partsHTML(parts, pii, words) {
    // pii: 'raw' | 'blur' | 'mask'; words: wrap plain text in word spans for the typing reveal.
    return parts.map(p => {
      if (typeof p === 'string') return words ? p.split(/(\s+)/).map(w => w.trim() ? '<span class="w">' + esc(w) + '</span>' : w).join('') : esc(p);
      const raw = (ORIG.parts.find(x => typeof x === 'object' && x.k === p.k) || {}).v || '';
      const cls = 'amd-pii' + (pii === 'mask' ? ' mask' : pii === 'blur' ? ' blur' : '');
      return '<span class="' + cls + '" data-k="' + p.k + '">' + esc(pii === 'mask' ? T().masked : raw) + '</span>';
    }).join('');
  }

  function build(host) {
    const t = T();
    const tjReader = langNow() === 'tj';
    const target = tjReader ? L.en : t;
    host.innerHTML = `
<div class="amd" role="group" aria-label="${esc(t.title)}">
  <div class="amd-head">
    <div><div class="amd-eye"><i></i>${esc(t.eyebrow)}</div><div class="amd-title">${esc(t.title)}</div><div class="amd-sub">${esc(t.sub)}</div></div>
    <button type="button" class="amd-replay">↻ ${esc(t.replay)}</button>
  </div>
  <div class="amd-steps">${t.st.map(s => '<div>' + esc(s) + '</div>').join('')}</div>
  <div class="amd-grid">
    <div class="amd-pane">
      <div class="amd-lbl"><span class="amd-l1">${esc(t.orig)}</span><span class="amd-num" dir="ltr">AMN-2026-0042</span></div>
      <div class="amd-text amd-swap" lang="tg">${partsHTML(ORIG.parts, 'raw', true)}</div>
      <div class="amd-trb">✦ ${esc(tjReader ? 'Translated from Tajik' : t.trFrom)}</div>
      <div class="amd-scan"></div>
    </div>
    <div class="amd-pane amd-ai">
      <div class="amd-lbl"><b>✦ ${esc(t.ai)}</b></div>
      <div class="amd-it"><span class="amd-cat">${esc(t.cat)}</span></div>
      <div class="amd-it amd-need">${esc(t.need)} <div class="amd-bar"><i></i></div> <b>${esc(t.needV)}</b></div>
      <div class="amd-it"><div class="amd-chkh">${esc(t.chkH)}</div><ul class="amd-chk">${t.chk.map(c => '<li>' + esc(c) + '</li>').join('')}</ul></div>
      <div class="amd-it amd-flag">✓ ${esc(t.flag)}</div>
      <div class="amd-stamp">${esc(t.unv)}</div>
    </div>
  </div>
  <div class="amd-flow">
    <div class="amd-node"><span>🤝</span>${esc(t.giver)}</div>
    <div class="amd-path"><svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0,22 C30,0 70,0 100,22"/></svg><i class="amd-coin"></i></div>
    <div class="amd-node"><span>🏠</span>${esc(t.family)}</div>
    <div class="amd-flowt">${esc(t.give)}<small>${esc(t.nothru)}</small></div>
  </div>
</div>`;
    const root = host.querySelector('.amd');
    root.__target = target;
    host.querySelector('.amd-replay').onclick = () => play(host, true);
    return root;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function play(host, force) {
    const run = (host.__run = (host.__run || 0) + 1);
    const root = build(host);
    const alive = () => host.__run === run;
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const steps = $$('.amd-steps div');
    const step = i => steps.forEach((d, k) => d.classList.toggle('on', k <= i));
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = T();
    const finalState = () => {
      step(4);
      const tx = $('.amd-text'); tx.removeAttribute('lang'); tx.innerHTML = partsHTML(root.__target.story, 'mask', false);
      $('.amd-l1').textContent = t.tr; $('.amd-trb').classList.add('in');
      $$('.amd-ai .amd-it').forEach(e => e.classList.add('in')); $('.amd-bar i').style.width = '82%';
      $$('.amd-chk li').forEach(e => e.classList.add('in')); $('.amd-stamp').classList.add('in');
      $('.amd-flow').classList.add('on'); root.classList.add('done');
    };
    if (reduce) { finalState(); return; }
    (async () => {
      step(0);
      const words = $$('.amd-text .w');
      for (let i = 0; i < words.length; i++) { if (!alive()) return; words[i].classList.add('in'); await sleep(55); }
      await sleep(500); if (!alive()) return;
      step(1); $('.amd-scan').classList.add('go');
      await sleep(450); $$('.amd-pii').forEach(e => e.classList.add('blur'));
      await sleep(650); if (!alive()) return;
      $$('.amd-pii').forEach(e => { e.classList.remove('blur'); e.classList.add('mask'); e.textContent = t.masked; });
      await sleep(900); if (!alive()) return;
      step(2); const tx = $('.amd-text'); tx.classList.add('out');
      await sleep(450); if (!alive()) return;
      tx.removeAttribute('lang'); tx.innerHTML = partsHTML(root.__target.story, 'mask', false); $('.amd-l1').textContent = t.tr;
      tx.classList.remove('out'); $('.amd-trb').classList.add('in');
      await sleep(1100); if (!alive()) return;
      step(3); const its = $$('.amd-ai .amd-it');
      its[0].classList.add('in'); await sleep(500);
      its[1].classList.add('in'); await sleep(150); $('.amd-bar i').style.width = '82%'; await sleep(700);
      its[2].classList.add('in');
      for (const li of $$('.amd-chk li')) { await sleep(380); if (!alive()) return; li.classList.add('in'); }
      await sleep(350); its[3].classList.add('in'); await sleep(500); $('.amd-stamp').classList.add('in');
      await sleep(1100); if (!alive()) return;
      step(4); $('.amd-flow').classList.add('on');
      await sleep(2600); if (!alive()) return;
      root.classList.add('done');
    })();
  }

  function mount(host) {
    addStyle();
    let started = false;
    const start = () => { if (started) return; started = true; play(host); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { start(); io.disconnect(); } }), { threshold: 0.25 });
      io.observe(host);
    } else start();
    // Re-render in the new language when the page language changes.
    let last = langNow();
    new MutationObserver(() => { const l = langNow(); if (l !== last) { last = l; if (started) play(host); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
  }
  function init() { document.querySelectorAll('[data-amn-demo]').forEach(mount); }
  window.AMN_DEMO_STRINGS = L;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
