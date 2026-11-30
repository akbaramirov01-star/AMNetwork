/* AM Network — live "AI reads a request" demo (30 Nov 2026).
 * A fictional request is shown being read: contact details are masked, the text is translated,
 * the AI hint assembles itself, and a giver helps directly. Everything here is our own HTML —
 * no AI-generated text or video — so every word on screen is exactly what we mean.
 * Usage: <div data-amn-demo></div>. Language follows <html lang> (changes are watched).
 * Under prefers-reduced-motion the final state is shown without animation.
 */
(function () {
  'use strict';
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

  // Six made-up requests from different countries (a mock-up: no real person). Each is written in
  // its own language; the reader always gets one in a language other than their own, so the
  // translation step is visible. story/chk/place per reader language; '…' entries are filled per language.
  const EX = [
    { id: '0042', cc: 'YE', ol: 'ar', cat: 'masakin', need: 'high',
      orig: ['السلام عليكم. اسمي ', { k: 'name', v: 'أحمد سعيد' }, '، أب لخمسة أطفال. فقدت عملي بسبب الحرب، وعلينا ديون لصاحب البقالة، ولم ندفع الإيجار منذ ثلاثة أشهر. نحتاج مساعدة للإيجار والطعام. هاتفي: ', { k: 'phone', v: '+967 77 123 4567' }],
      place: { en: 'Taiz', ru: 'Таиз' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, ', I am a father of five. I lost my job because of the war, we owe the grocer and have not paid rent for three months. We need help with rent and food. My phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, ', я отец пятерых детей. Из-за войны я потерял работу, мы должны лавочнику и три месяца не платили за аренду. Нужна помощь с арендой и едой. Мой телефон: ', { k: 'phone' }] },
      chk: { en: ['A letter from the local mosque or community leader', 'The rent agreement and what is owed', 'How much is owed to the grocer'],
             ru: ['Письмо от местной мечети или старейшины', 'Договор аренды и сумма долга', 'Сколько должны лавочнику'] } },
    { id: '0057', cc: 'BD', ol: 'bn', cat: 'fuqara', need: 'high',
      orig: ['আসসালামু আলাইকুম। আমার নাম ', { k: 'name', v: 'রহিম উদ্দিন' }, '। আমি একজন জেলে। ঘূর্ণিঝড়ে আমার নৌকা ভেঙে গেছে, এখন কোনো আয় নেই। চার সন্তানের খাবার জোগাতে পারছি না। নৌকা মেরামতের জন্য সাহায্য চাই। ফোন: ', { k: 'phone', v: '+880 1712 345678' }],
      place: { en: "Cox's Bazar", ru: 'Кокс-Базар' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, '. I am a fisherman. The cyclone broke my boat and now I have no income. I cannot feed my four children. I ask for help to repair the boat. Phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, '. Я рыбак. Циклон разбил мою лодку, и теперь у меня нет дохода. Не могу прокормить четверых детей. Прошу помочь отремонтировать лодку. Телефон: ', { k: 'phone' }] },
      chk: { en: ['Photos of the damaged boat', 'A repair estimate from a boatyard', 'Confirmation from the local council or mosque'],
             ru: ['Фото повреждённой лодки', 'Смета ремонта от мастерской', 'Подтверждение местного совета или мечети'] } },
    { id: '0063', cc: 'NE', ol: 'fr', cat: 'masakin', need: 'medium',
      orig: ['Assalamou alaykoum. Je m’appelle ', { k: 'name', v: 'Aïcha Moussa' }, ', j’ai 17 ans et je suis orpheline. Je vis chez ma tante, qui a six enfants. Je veux finir le lycée, mais je ne peux pas payer les frais et les livres. Téléphone : ', { k: 'phone', v: '+227 90 12 34 56' }],
      place: { en: 'Niamey', ru: 'Ниамей' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, ', I am 17 and an orphan. I live with my aunt, who has six children. I want to finish high school but cannot pay the fees and books. Phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, ', мне 17 лет, я сирота. Живу у тёти, у которой шестеро детей. Хочу окончить школу, но не могу оплатить учёбу и учебники. Телефон: ', { k: 'phone' }] },
      chk: { en: ['A letter from the school with the fees', 'Who supports her and what they earn', 'Whether the fees can be paid to the school directly'],
             ru: ['Справка из школы с суммой оплаты', 'Кто её содержит и какой у них доход', 'Можно ли оплатить школе напрямую'] } },
    { id: '0071', cc: 'TJ', ol: 'tg', cat: 'fuqara', need: 'high',
      orig: ['Ассалому алайкум. Номам ', { k: 'name', v: 'Малика Раҳимова' }, ', шавҳарам соли гузашта вафот кард. Се фарзанд дорам, ба иҷора 900 сомонӣ медиҳам ва кор надорам. Барои се моҳ ёрӣ лозим. Телефон: ', { k: 'phone', v: '+992 90 123 45 67' }],
      place: { en: 'Bokhtar', ru: 'Бохтар' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, ', my husband died last year. I have three children, pay 900 somoni rent and have no work. I need help for three months. Phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, ', мой муж умер в прошлом году. У меня трое детей, плачу 900 сомони за аренду и не имею работы. Нужна помощь на три месяца. Телефон: ', { k: 'phone' }] },
      chk: { en: ['Death certificate of the husband', 'Rent agreement or receipt', 'No savings above nisab'],
             ru: ['Свидетельство о смерти мужа', 'Договор или квитанция за аренду', 'Нет сбережений выше нисаба'] } },
    { id: '0078', cc: 'PK', ol: 'ur', cat: 'fuqara', need: 'high',
      orig: ['السلام علیکم۔ میرا نام ', { k: 'name', v: 'غلام رسول' }, ' ہے۔ ہمارے گاؤں میں دو سال سے بارش نہیں ہوئی اور فصل ختم ہو گئی۔ میری والدہ بیمار ہیں اور گھر میں کھانا کم ہے۔ ہمیں کھانے اور دوا کے لیے مدد چاہیے۔ فون: ', { k: 'phone', v: '+92 300 1234567' }],
      place: { en: 'Tharparkar', ru: 'Тхарпаркар' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, '. There has been no rain in our village for two years and the harvest is gone. My mother is ill and there is little food at home. We need help with food and medicine. Phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, '. В нашей деревне два года нет дождей, урожай погиб. Мама больна, дома мало еды. Нужна помощь с едой и лекарствами. Телефон: ', { k: 'phone' }] },
      chk: { en: ['Confirmation from the village mosque or elder', 'A doctor’s prescription for the mother', 'Whether anyone in the family earns'],
             ru: ['Подтверждение мечети или старейшины деревни', 'Рецепт врача для матери', 'Есть ли доход у кого-то в семье'] } },
    { id: '0085', cc: 'ID', ol: 'id', cat: 'gharimin', need: 'medium',
      orig: ['Assalamualaikum. Nama saya ', { k: 'name', v: 'Siti Rahma' }, '. Tahun lalu ayah saya dirawat di rumah sakit dan kami berutang 9 juta rupiah. Pemberi utang terus menagih, sedangkan suami saya hanya buruh harian. Kami mohon bantuan untuk melunasi utang. Telepon: ', { k: 'phone', v: '+62 812 3456 7890' }],
      place: { en: 'Kupang', ru: 'Купанг' },
      story: {
        en: ['Assalamu alaikum. My name is ', { k: 'name' }, '. Last year my father was in hospital and we owe 9 million rupiah. The lender keeps demanding it, and my husband is only a day labourer. We ask for help to pay off the debt. Phone: ', { k: 'phone' }],
        ru: ['Ассаламу алейкум. Меня зовут ', { k: 'name' }, '. В прошлом году отец лежал в больнице, и мы должны 9 миллионов рупий. Кредитор требует долг, а муж работает подёнщиком. Просим помочь погасить долг. Телефон: ', { k: 'phone' }] },
      chk: { en: ['The hospital bill', 'A document showing the debt', 'Whether the debt carries interest — if unsure, ask a scholar'],
             ru: ['Счёт из больницы', 'Документ о долге', 'Есть ли проценты по долгу — если не уверены, спросите учёного'] } },
  ];
  const CAT = {
    en: { fuqara: 'May fit: the poor (al-fuqara, Quran 9:60)', masakin: 'May fit: the needy (al-masakin, Quran 9:60)', gharimin: 'May fit: debtors (al-gharimin, Quran 9:60)' },
    ru: { fuqara: 'Может подходить: бедные (аль-фукара, Коран 9:60)', masakin: 'Может подходить: нуждающиеся (аль-масакин, Коран 9:60)', gharimin: 'Может подходить: должники (аль-гаримин, Коран 9:60)' } };
  const NEED = { en: { high: 'high', medium: 'medium' }, ru: { high: 'высокая', medium: 'средняя' } };
  Object.assign(L.en, { mock: 'Mock-up · a made-up request', exOf: 'Example {n} of {m}', next: 'Next example', origL: 'Original · {lang}', trL: 'Translated from {lang}',
    sub: 'Six made-up requests from different countries. Real ones go through exactly these steps.' });
  Object.assign(L.ru, { mock: 'Макет · вымышленная заявка', exOf: 'Пример {n} из {m}', next: 'Следующий пример', origL: 'Оригинал · {lang}', trL: 'Переведено: {lang}',
    sub: 'Шесть вымышленных заявок из разных стран. Настоящие проходят ровно эти шаги.' });
  // Other 8 languages for the six examples. Story = [greeting + "my name is", name, rest, phone], same shape as en.
  // The Tajik example (EX[3]) reuses each language's L.<lang>.story / .chk above.
  const EXL = {
    tj: { hi: 'Ассалому алайкум. Номам ',
      place: ['Таиз', 'Кокс-Бозор', 'Ниамей', 'Бохтар', 'Тхарпаркар', 'Купанг'],
      rest: [', падари панҷ фарзанд ҳастам. Аз сабаби ҷанг корамро гум кардам, аз дӯкондор қарздорем ва се моҳ боз иҷораро напардохтаем. Барои иҷора ва хӯрок ёрӣ лозим. Телефонам: ',
        '. Ман моҳигир ҳастам. Тӯфон қаиқамро шикаст ва ҳоло ҳеҷ даромад надорам. Чор фарзандамро сер карда наметавонам. Барои таъмири қаиқ ёрӣ мепурсам. Телефон: ',
        ', 17-сола ва ятим ҳастам. Дар хонаи холаам зиндагӣ мекунам, ки худаш шаш фарзанд дорад. Мехоҳам мактабро хатм кунам, вале пули таҳсил ва китобҳоро пардохта наметавонам. Телефон: ',
        null,
        '. Дар деҳаи мо ду сол боз борон наборидааст ва ҳосил нобуд шуд. Модарам бемор аст ва дар хона хӯрок кам аст. Барои хӯрок ва дору ёрӣ лозим. Телефон: ',
        '. Соли гузашта падарам дар беморхона буд ва мо 9 миллион рупия қарздорем. Қарздиҳанда пайваста талаб мекунад, шавҳарам бошад, танҳо мардикор аст. Барои пардохти қарз ёрӣ мепурсем. Телефон: '],
      chk: [['Мактуб аз масҷиди маҳаллӣ ё пешвои ҷамоат', 'Шартномаи иҷора ва маблағи қарз', 'Чӣ қадар ба дӯкондор қарздоранд'],
        ['Аксҳои қаиқи осебдида', 'Сметаи таъмир аз устохона', 'Тасдиқи шӯрои маҳаллӣ ё масҷид'],
        ['Маълумотнома аз мактаб бо маблағи пардохт', 'Кӣ ӯро таъмин мекунад ва даромадашон чӣ қадар аст', 'Оё пулро мустақиман ба мактаб пардохтан мумкин аст'],
        null,
        ['Тасдиқи масҷид ё мӯйсафеди деҳа', 'Дорухати духтур барои модар', 'Оё касе дар оила даромад дорад'],
        ['Ҳисобнома аз беморхона', 'Ҳуҷҷати қарз', 'Оё қарз фоиз дорад — агар боварӣ надошта бошед, аз олим пурсед']] },
    ar: { hi: 'السلام عليكم. اسمي ',
      place: ['تعز', 'كوكس بازار', 'نيامي', 'بختر', 'ثاربركر', 'كوبانغ'],
      rest: ['، أب لخمسة أطفال. فقدت عملي بسبب الحرب، وعلينا ديون للبقّال، ولم ندفع الإيجار منذ ثلاثة أشهر. نحتاج إلى مساعدة في الإيجار والطعام. هاتفي: ',
        '. أنا صياد. حطّم الإعصار قاربي، ولا دخل لي الآن. لا أستطيع إطعام أطفالي الأربعة. أطلب المساعدة لإصلاح القارب. الهاتف: ',
        '، عمري 17 عامًا وأنا يتيمة. أعيش عند خالتي، ولديها ستة أطفال. أريد إكمال المرحلة الثانوية، لكنني لا أستطيع دفع الرسوم وثمن الكتب. الهاتف: ',
        null,
        '. لم تمطر في قريتنا منذ عامين وضاع المحصول. والدتي مريضة والطعام في البيت قليل. نحتاج إلى مساعدة في الطعام والدواء. الهاتف: ',
        '. في العام الماضي دخل والدي المستشفى، وعلينا دين قدره 9 ملايين روبية. الدائن يطالب به باستمرار، وزوجي مجرد عامل باليومية. نرجو المساعدة في سداد الدين. الهاتف: '],
      chk: [['رسالة من المسجد المحلي أو أحد وجهاء المجتمع', 'عقد الإيجار والمبلغ المستحق', 'مقدار الدين للبقّال'],
        ['صور القارب المتضرر', 'تقدير لتكلفة الإصلاح من ورشة قوارب', 'تأكيد من المجلس المحلي أو المسجد'],
        ['رسالة من المدرسة تبيّن الرسوم', 'من يعيلها وكم دخله', 'هل يمكن دفع الرسوم للمدرسة مباشرة'],
        null,
        ['تأكيد من مسجد القرية أو أحد شيوخها', 'وصفة طبية للأم', 'هل لأحد في الأسرة دخل'],
        ['فاتورة المستشفى', 'وثيقة تثبت الدين', 'هل على الدين فائدة — إن لم تكن متأكدًا فاسأل عالمًا']] },
    id: { hi: 'Assalamu alaikum. Nama saya ',
      place: ['Taiz', "Cox's Bazar", 'Niamey', 'Bokhtar', 'Tharparkar', 'Kupang'],
      rest: [', ayah dari lima anak. Saya kehilangan pekerjaan karena perang, kami berutang kepada pemilik warung dan belum membayar sewa selama tiga bulan. Kami butuh bantuan untuk sewa dan makanan. Telepon saya: ',
        '. Saya nelayan. Badai siklon menghancurkan perahu saya dan kini saya tidak punya penghasilan. Saya tidak bisa memberi makan keempat anak saya. Saya mohon bantuan untuk memperbaiki perahu. Telepon: ',
        ', saya berusia 17 tahun dan yatim piatu. Saya tinggal bersama bibi saya yang punya enam anak. Saya ingin menamatkan SMA, tetapi tidak mampu membayar biaya sekolah dan buku. Telepon: ',
        null,
        '. Sudah dua tahun tidak turun hujan di desa kami dan panen gagal. Ibu saya sakit dan makanan di rumah sedikit. Kami butuh bantuan makanan dan obat. Telepon: ',
        '. Tahun lalu ayah saya dirawat di rumah sakit dan kami berutang 9 juta rupiah. Pemberi utang terus menagih, sedangkan suami saya hanya buruh harian. Kami mohon bantuan untuk melunasi utang. Telepon: '],
      chk: [['Surat dari masjid setempat atau tokoh masyarakat', 'Perjanjian sewa dan jumlah tunggakan', 'Berapa utang kepada pemilik warung'],
        ['Foto perahu yang rusak', 'Perkiraan biaya perbaikan dari bengkel perahu', 'Konfirmasi dari pemerintah desa atau masjid setempat'],
        ['Surat dari sekolah berisi rincian biaya', 'Siapa yang menanggungnya dan berapa penghasilannya', 'Apakah biaya bisa dibayarkan langsung ke sekolah'],
        null,
        ['Konfirmasi dari masjid atau tetua desa', 'Resep dokter untuk sang ibu', 'Apakah ada anggota keluarga yang berpenghasilan'],
        ['Tagihan rumah sakit', 'Dokumen yang menunjukkan utang', 'Apakah utang itu berbunga — jika ragu, tanyakan kepada ulama']] },
    tr: { hi: 'Esselamu aleyküm. Adım ',
      place: ['Taiz', "Cox's Bazar", 'Niamey', 'Bohtar', 'Tharparkar', 'Kupang'],
      rest: [', beş çocuk babasıyım. Savaş yüzünden işimi kaybettim, bakkala borcumuz var ve üç aydır kirayı ödeyemedik. Kira ve yiyecek için yardıma ihtiyacımız var. Telefonum: ',
        '. Balıkçıyım. Kasırga teknemi parçaladı ve şimdi hiç gelirim yok. Dört çocuğumu doyuramıyorum. Teknenin tamiri için yardım istiyorum. Telefon: ',
        ', 17 yaşındayım ve yetimim. Altı çocuğu olan teyzemin yanında yaşıyorum. Liseyi bitirmek istiyorum ama okul ücretini ve kitapları ödeyemiyorum. Telefon: ',
        null,
        '. Köyümüze iki yıldır yağmur yağmadı ve hasat yok oldu. Annem hasta ve evde yiyecek az. Yiyecek ve ilaç için yardıma ihtiyacımız var. Telefon: ',
        '. Geçen yıl babam hastanede yattı ve 9 milyon rupi borcumuz var. Alacaklı sürekli istiyor, eşim ise sadece gündelikçi. Borcu kapatmak için yardım istiyoruz. Telefon: '],
      chk: [['Yerel camiden veya toplumun önde gelenlerinden bir mektup', 'Kira sözleşmesi ve borç tutarı', 'Bakkala ne kadar borç olduğu'],
        ['Hasarlı teknenin fotoğrafları', 'Bir tekne tamircisinden fiyat teklifi', 'Yerel meclisten veya camiden teyit'],
        ['Okuldan ücretleri gösteren bir yazı', 'Onu kimin geçindirdiği ve gelirinin ne olduğu', 'Ücretin doğrudan okula ödenip ödenemeyeceği'],
        null,
        ['Köy camisinden veya köyün büyüklerinden teyit', 'Anne için doktor reçetesi', 'Ailede gelir getiren biri olup olmadığı'],
        ['Hastane faturası', 'Borcu gösteren bir belge', 'Borcun faizli olup olmadığı — emin değilseniz bir âlime danışın']] },
    zh: { hi: '愿主赐你平安。我叫',
      place: ['塔伊兹', '科克斯巴扎尔', '尼亚美', '博赫塔尔', '塔尔帕卡尔', '古邦'],
      rest: ['，是五个孩子的父亲。因为战争我失去了工作，我们欠杂货店的钱，已经三个月没交房租了。我们需要房租和食物方面的帮助。我的电话：',
        '。我是一名渔民。气旋毁坏了我的船，现在我没有任何收入，养不活四个孩子。恳请帮助修船。电话：',
        '，今年 17 岁，是个孤儿。我住在姨妈家，她自己有六个孩子。我想读完高中，但付不起学费和书本费。电话：',
        null,
        '。我们村已经两年没下雨了，庄稼全没了。我母亲生病了，家里粮食很少。我们需要食物和药品方面的帮助。电话：',
        '。去年我父亲住院，我们欠了 900 万印尼盾。债主一直催还，而我丈夫只是打零工的。恳请帮助我们还清债务。电话：'],
      chk: [['当地清真寺或社区长者的证明信', '租房合同及欠款金额', '欠杂货店多少钱'],
        ['受损渔船的照片', '船厂的维修报价', '当地委员会或清真寺的确认'],
        ['学校出具的费用证明', '谁在抚养她，收入多少', '费用能否直接付给学校'],
        null,
        ['村清真寺或村中长者的确认', '医生给母亲开的处方', '家中是否有人有收入'],
        ['医院账单', '证明债务的文件', '这笔债务是否带利息——如不确定，请询问学者']] },
    ms: { hi: 'Assalamualaikum. Nama saya ',
      place: ['Taiz', "Cox's Bazar", 'Niamey', 'Bokhtar', 'Tharparkar', 'Kupang'],
      rest: [', bapa kepada lima orang anak. Saya kehilangan kerja kerana perang, kami berhutang dengan kedai runcit dan belum membayar sewa selama tiga bulan. Kami perlukan bantuan untuk sewa dan makanan. Telefon saya: ',
        '. Saya seorang nelayan. Taufan memusnahkan bot saya dan kini saya tiada pendapatan. Saya tidak mampu memberi makan empat orang anak saya. Saya memohon bantuan untuk membaiki bot. Telefon: ',
        ', saya berumur 17 tahun dan seorang anak yatim piatu. Saya tinggal bersama mak cik saya yang mempunyai enam orang anak. Saya ingin menamatkan sekolah menengah, tetapi tidak mampu membayar yuran dan buku. Telefon: ',
        null,
        '. Sudah dua tahun hujan tidak turun di kampung kami dan tuaian musnah. Ibu saya sakit dan makanan di rumah sedikit. Kami perlukan bantuan makanan dan ubat. Telefon: ',
        '. Tahun lepas bapa saya dimasukkan ke hospital dan kami berhutang 9 juta rupiah. Pemberi hutang terus menuntut, sedangkan suami saya hanya buruh harian. Kami memohon bantuan untuk melangsaikan hutang. Telefon: '],
      chk: [['Surat daripada masjid tempatan atau pemimpin masyarakat', 'Perjanjian sewa dan jumlah tunggakan', 'Berapa banyak hutang kepada kedai runcit'],
        ['Gambar bot yang rosak', 'Anggaran kos pembaikan daripada limbungan bot', 'Pengesahan daripada majlis tempatan atau masjid'],
        ['Surat daripada sekolah dengan jumlah yuran', 'Siapa yang menanggungnya dan berapa pendapatan mereka', 'Sama ada yuran boleh dibayar terus kepada sekolah'],
        null,
        ['Pengesahan daripada masjid atau ketua kampung', 'Preskripsi doktor untuk ibu', 'Sama ada sesiapa dalam keluarga berpendapatan'],
        ['Bil hospital', 'Dokumen yang menunjukkan hutang', 'Sama ada hutang itu melibatkan faedah — jika tidak pasti, tanyalah ulama']] },
    fr: { hi: 'Assalamou alaykoum. Je m\'appelle ',
      place: ['Taëz', "Cox's Bazar", 'Niamey', 'Bokhtar', 'Tharparkar', 'Kupang'],
      rest: [', je suis père de cinq enfants. J\'ai perdu mon travail à cause de la guerre, nous avons des dettes chez l\'épicier et nous n\'avons pas payé le loyer depuis trois mois. Nous avons besoin d\'aide pour le loyer et la nourriture. Mon téléphone : ',
        '. Je suis pêcheur. Le cyclone a brisé mon bateau et je n\'ai plus aucun revenu. Je ne peux pas nourrir mes quatre enfants. Je demande de l\'aide pour réparer le bateau. Téléphone : ',
        ', j\'ai 17 ans et je suis orpheline. Je vis chez ma tante, qui a six enfants. Je veux finir le lycée, mais je ne peux pas payer les frais et les livres. Téléphone : ',
        null,
        '. Il n\'a pas plu dans notre village depuis deux ans et la récolte est perdue. Ma mère est malade et il y a peu à manger à la maison. Nous avons besoin d\'aide pour la nourriture et les médicaments. Téléphone : ',
        '. L\'an dernier, mon père a été hospitalisé et nous devons 9 millions de roupies. Le prêteur ne cesse de réclamer, et mon mari n\'est que journalier. Nous demandons de l\'aide pour rembourser la dette. Téléphone : '],
      chk: [['Une lettre de la mosquée locale ou d\'un responsable de la communauté', 'Le bail et le montant dû', 'Combien est dû à l\'épicier'],
        ['Photos du bateau endommagé', 'Un devis de réparation d\'un chantier naval', 'Une confirmation du conseil local ou de la mosquée'],
        ['Une lettre de l\'école indiquant les frais', 'Qui subvient à ses besoins et ce qu\'ils gagnent', 'Si les frais peuvent être payés directement à l\'école'],
        null,
        ['Une confirmation de la mosquée ou d\'un ancien du village', 'Une ordonnance médicale pour la mère', 'Si quelqu\'un dans la famille a un revenu'],
        ['La facture de l\'hôpital', 'Un document attestant la dette', 'Si la dette comporte des intérêts — en cas de doute, demandez à un savant']] },
    de: { hi: 'Assalamu alaikum. Mein Name ist ',
      place: ['Taizz', "Cox's Bazar", 'Niamey', 'Bochtar', 'Tharparkar', 'Kupang'],
      rest: [', ich bin Vater von fünf Kindern. Wegen des Krieges habe ich meine Arbeit verloren, wir haben Schulden beim Lebensmittelhändler und seit drei Monaten keine Miete bezahlt. Wir brauchen Hilfe für Miete und Essen. Mein Telefon: ',
        '. Ich bin Fischer. Der Zyklon hat mein Boot zerstört, und jetzt habe ich kein Einkommen. Ich kann meine vier Kinder nicht ernähren. Ich bitte um Hilfe, das Boot zu reparieren. Telefon: ',
        ', ich bin 17 und Waise. Ich lebe bei meiner Tante, die sechs Kinder hat. Ich möchte die Oberschule abschließen, kann aber die Gebühren und Bücher nicht bezahlen. Telefon: ',
        null,
        '. In unserem Dorf hat es seit zwei Jahren nicht geregnet, und die Ernte ist verloren. Meine Mutter ist krank, und zu Hause gibt es wenig zu essen. Wir brauchen Hilfe für Essen und Medikamente. Telefon: ',
        '. Letztes Jahr lag mein Vater im Krankenhaus, und wir schulden 9 Millionen Rupiah. Der Gläubiger fordert das Geld immer wieder, und mein Mann ist nur Tagelöhner. Wir bitten um Hilfe, die Schulden zu begleichen. Telefon: '],
      chk: [['Ein Schreiben der örtlichen Moschee oder einer Vertrauensperson der Gemeinde', 'Der Mietvertrag und der offene Betrag', 'Wie viel beim Lebensmittelhändler offen ist'],
        ['Fotos des beschädigten Boots', 'Ein Kostenvoranschlag einer Bootswerft', 'Eine Bestätigung des Gemeinderats oder der Moschee'],
        ['Ein Schreiben der Schule mit den Gebühren', 'Wer sie versorgt und was diese Person verdient', 'Ob die Gebühren direkt an die Schule gezahlt werden können'],
        null,
        ['Eine Bestätigung der Dorfmoschee oder eines Dorfältesten', 'Ein ärztliches Rezept für die Mutter', 'Ob jemand in der Familie ein Einkommen hat'],
        ['Die Krankenhausrechnung', 'Ein Dokument über die Schuld', 'Ob die Schuld Zinsen trägt — im Zweifel einen Gelehrten fragen']] }
  };
  Object.keys(EXL).forEach(lg => {
    const d = EXL[lg];
    EX.forEach((ex, i) => {
      ex.place[lg] = d.place[i];
      ex.story[lg] = d.rest[i] ? [d.hi, { k: 'name' }, d.rest[i], { k: 'phone' }] : L[lg].story.map(p => (typeof p === 'string' ? p : { k: p.k }));
      ex.chk[lg] = (d.chk[i] || L[lg].chk).slice();
    });
  });
  Object.assign(CAT, {
    tj: { fuqara: 'Шояд мувофиқ бошад: фақирон (ал-фуқаро, Қуръон 9:60)', masakin: 'Шояд мувофиқ бошад: мискинон (ал-масокин, Қуръон 9:60)', gharimin: 'Шояд мувофиқ бошад: қарздорон (ал-ғоримин, Қуръон 9:60)' },
    ar: { fuqara: 'قد ينطبق: الفقراء (القرآن 9:60)', masakin: 'قد ينطبق: المساكين (القرآن 9:60)', gharimin: 'قد ينطبق: الغارمون (القرآن 9:60)' },
    id: { fuqara: 'Mungkin cocok: fakir (al-fuqara, Al-Qur\'an 9:60)', masakin: 'Mungkin cocok: miskin (al-masakin, Al-Qur\'an 9:60)', gharimin: 'Mungkin cocok: orang yang berutang (al-gharimin, Al-Qur\'an 9:60)' },
    tr: { fuqara: 'Uygun olabilir: fakirler (el-fukara, Kur\'an 9:60)', masakin: 'Uygun olabilir: miskinler (el-mesakin, Kur\'an 9:60)', gharimin: 'Uygun olabilir: borçlular (el-garimin, Kur\'an 9:60)' },
    zh: { fuqara: '可能符合：贫困者（al-fuqara，《古兰经》9:60）', masakin: '可能符合：赤贫者（al-masakin，《古兰经》9:60）', gharimin: '可能符合：负债者（al-gharimin，《古兰经》9:60）' },
    ms: { fuqara: 'Mungkin layak: fakir (al-fuqara, Al-Quran 9:60)', masakin: 'Mungkin layak: miskin (al-masakin, Al-Quran 9:60)', gharimin: 'Mungkin layak: orang berhutang (al-gharimin, Al-Quran 9:60)' },
    fr: { fuqara: 'Peut correspondre : les pauvres (al-fuqara, Coran 9:60)', masakin: 'Peut correspondre : les nécessiteux (al-masakin, Coran 9:60)', gharimin: 'Peut correspondre : les endettés (al-gharimin, Coran 9:60)' },
    de: { fuqara: 'Könnte passen: die Armen (al-fuqara, Koran 9:60)', masakin: 'Könnte passen: die Bedürftigen (al-masakin, Koran 9:60)', gharimin: 'Könnte passen: die Verschuldeten (al-gharimin, Koran 9:60)' } });
  Object.assign(NEED, {
    tj: { high: 'баланд', medium: 'миёна' }, ar: { high: 'عالية', medium: 'متوسطة' }, id: { high: 'tinggi', medium: 'sedang' },
    tr: { high: 'yüksek', medium: 'orta' }, zh: { high: '高', medium: '中' }, ms: { high: 'tinggi', medium: 'sederhana' },
    fr: { high: 'élevé', medium: 'moyen' }, de: { high: 'hoch', medium: 'mittel' } });
  Object.assign(L.tj, { mock: 'Макет · дархости сохта', exOf: 'Намунаи {n} аз {m}', next: 'Намунаи навбатӣ', origL: 'Аслӣ · {lang}', trL: 'Аз забони {lang} тарҷума шуд',
    sub: 'Шаш дархости сохта аз кишварҳои гуногун. Дархостҳои воқеӣ маҳз ҳамин қадамҳоро мегузаранд.' });
  Object.assign(L.ar, { mock: 'نموذج توضيحي · طلب متخيَّل', exOf: 'المثال {n} من {m}', next: 'المثال التالي', origL: 'الأصل · {lang}', trL: 'مترجم من {lang}',
    sub: 'ستة طلبات متخيَّلة من بلدان مختلفة. الطلبات الحقيقية تمر بهذه الخطوات نفسها.' });
  Object.assign(L.id, { mock: 'Contoh tampilan · permohonan rekaan', exOf: 'Contoh {n} dari {m}', next: 'Contoh berikutnya', origL: 'Asli · bahasa {lang}', trL: 'Diterjemahkan dari bahasa {lang}',
    sub: 'Enam permohonan rekaan dari berbagai negara. Yang asli melalui langkah yang persis sama.' });
  Object.assign(L.tr, { mock: 'Taslak · uydurma bir başvuru', exOf: 'Örnek {n} / {m}', next: 'Sonraki örnek', origL: 'Orijinal · {lang}', trL: '{lang} aslından çevrildi',
    sub: 'Farklı ülkelerden altı uydurma başvuru. Gerçekleri de tam olarak bu adımlardan geçer.' });
  Object.assign(L.zh, { mock: '示意 · 虚构的申请', exOf: '示例 {n} / {m}', next: '下一个示例', origL: '原文 · {lang}', trL: '译自{lang}',
    sub: '来自不同国家的六份虚构申请。真实申请也经过完全相同的步骤。' });
  Object.assign(L.ms, { mock: 'Contoh paparan · permohonan rekaan', exOf: 'Contoh {n} daripada {m}', next: 'Contoh seterusnya', origL: 'Asal · bahasa {lang}', trL: 'Diterjemah daripada bahasa {lang}',
    sub: 'Enam permohonan rekaan dari negara berbeza. Permohonan sebenar melalui langkah yang sama.' });
  Object.assign(L.fr, { mock: 'Maquette · une demande inventée', exOf: 'Exemple {n} sur {m}', next: 'Exemple suivant', origL: 'Original · {lang}', trL: 'Traduit · original en {lang}',
    sub: 'Six demandes inventées venant de différents pays. Les vraies suivent exactement ces étapes.' });
  Object.assign(L.de, { mock: 'Mock-up · eine erfundene Anfrage', exOf: 'Beispiel {n} von {m}', next: 'Nächstes Beispiel', origL: 'Original · {lang}', trL: 'Übersetzt · Original auf {lang}',
    sub: 'Sechs erfundene Anfragen aus verschiedenen Ländern. Echte durchlaufen genau diese Schritte.' });

  const css = `
.amd{position:relative;max-width:980px;margin:34px auto 0;border-radius:28px;padding:22px 20px 20px;text-align:left;
  background:radial-gradient(120% 80% at 0% 0%,rgba(201,168,76,.16),transparent 55%),radial-gradient(90% 70% at 100% 100%,rgba(42,157,116,.14),transparent 60%),linear-gradient(160deg,#0F2A1D,#0A1A11);
  border:1px solid rgba(201,168,76,.32);box-shadow:0 30px 80px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06);color:#F3EEDF;overflow:hidden;isolation:isolate}
.amd::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 70%,rgba(232,200,122,.10) 80%,transparent 90%);animation:amdSpin 14s linear infinite}
@keyframes amdSpin{to{transform:rotate(1turn)}}
.amd-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.amd-eye{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#E8C87A;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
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
.amd-mock{white-space:nowrap;margin-inline-start:8px;padding:2px 8px;border-radius:999px;border:1px dashed rgba(232,200,122,.55);color:#F3DC97;letter-spacing:.06em;font-size:10px}
.amd-place{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#F3EEDF;margin:-2px 0 10px}
.amd-flag-e{font-size:18px;line-height:1}
.amd-of{margin-inline-start:auto;font-size:11px;font-weight:600;color:rgba(243,238,223,.45)}
.amd-text[lang="ur"]{font-family:'Noto Naskh Arabic',serif;line-height:2}
.amd-text[lang="ar"]{font-family:'Noto Naskh Arabic',serif;line-height:1.9}
[dir="rtl"] .amd{text-align:right}
@media (prefers-reduced-motion:reduce){.amd::before,.amd-eye i{animation:none}}
`;
  let styled = false;
  function addStyle() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const langNow = () => { const l = (document.documentElement.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2); return l === 'tg' ? 'tj' : l; };
  const T = () => L[langNow()] || L.en;
  const pick = (o, l) => (o && (o[l] || o.en)) || '';
  const TJ_LANG = { ar: 'арабӣ', bn: 'бенгалӣ', fr: 'фаронсавӣ', tg: 'тоҷикӣ', ur: 'урду', id: 'индонезӣ', en: 'англисӣ' };
  const TJ_CC = { YE: 'Яман', BD: 'Бангладеш', NE: 'Нигер', TJ: 'Тоҷикистон', PK: 'Покистон', ID: 'Индонезия' };
  const loc = l => (l === 'tj' ? 'tg' : l === 'zh' ? 'zh-CN' : l);
  function langName(code, l) {
    if (l === 'tj') return TJ_LANG[code] || code;
    try { return new Intl.DisplayNames([loc(l)], { type: 'language' }).of(code); } catch (e) { return code; }
  }
  function countryName(cc, l) {
    if (l === 'tj') return TJ_CC[cc] || cc;
    try { return new Intl.DisplayNames([loc(l)], { type: 'region' }).of(cc); } catch (e) { return cc; }
  }
  const flag = cc => cc.replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
  // Examples in a language other than the reader's, in a stable order.
  const pool = l => EX.filter(x => x.ol !== (l === 'tj' ? 'tg' : l));

  function partsHTML(parts, pii, words, ex) {
    // pii: 'raw' | 'blur' | 'mask'; words: wrap plain text in word spans for the typing reveal.
    return parts.map(p => {
      if (typeof p === 'string') return words ? p.split(/(\s+)/).map(w => w.trim() ? '<span class="w">' + esc(w) + '</span>' : w).join('') : esc(p);
      const raw = p.v || ((ex.orig.find(x => typeof x === 'object' && x.k === p.k) || {}).v) || '';
      const cls = 'amd-pii' + (pii === 'mask' ? ' mask' : pii === 'blur' ? ' blur' : '');
      return '<span class="' + cls + '" data-k="' + p.k + '">' + esc(pii === 'mask' ? T().masked : raw) + '</span>';
    }).join('');
  }

  function build(host, ex, n, m) {
    const l = langNow(), t = T();
    const tjReader = l === 'tj';
    const story = tjReader ? (ex.story.tj || ex.story.en) : pick(ex.story, l);
    const chk = pick(ex.chk, l), cat = pick(CAT, l)[ex.cat] || CAT.en[ex.cat], needV = (pick(NEED, l) || NEED.en)[ex.need];
    const lname = langName(ex.ol, l);
    const place = pick(ex.place, l) + ', ' + countryName(ex.cc, l);
    host.innerHTML = `
<div class="amd" role="group" aria-label="${esc(t.title)}">
  <div class="amd-head">
    <div><div class="amd-eye"><i></i>${esc(t.eyebrow)}<span class="amd-mock">${esc(t.mock || L.en.mock)}</span></div><div class="amd-title">${esc(t.title)}</div><div class="amd-sub">${esc(t.sub)}</div></div>
    <button type="button" class="amd-replay">${esc(t.next || L.en.next)} →</button>
  </div>
  <div class="amd-steps">${t.st.map(s => '<div>' + esc(s) + '</div>').join('')}</div>
  <div class="amd-grid">
    <div class="amd-pane">
      <div class="amd-lbl"><span class="amd-l1">${esc((t.origL || L.en.origL).replace('{lang}', lname))}</span><span class="amd-num" dir="ltr">AMN-2026-${ex.id}</span></div>
      <div class="amd-place"><span class="amd-flag-e">${flag(ex.cc)}</span>${esc(place)}<span class="amd-of">${esc((t.exOf || L.en.exOf).replace('{n}', n).replace('{m}', m))}</span></div>
      <div class="amd-text amd-swap" lang="${ex.ol}" dir="${ex.ol === 'ar' || ex.ol === 'ur' ? 'rtl' : 'ltr'}">${partsHTML(ex.orig, 'raw', true, ex)}</div>
      <div class="amd-trb">✦ ${esc((t.trL || L.en.trL).replace('{lang}', lname))}</div>
      <div class="amd-scan"></div>
    </div>
    <div class="amd-pane amd-ai">
      <div class="amd-lbl"><b>✦ ${esc(t.ai)}</b></div>
      <div class="amd-it"><span class="amd-cat">${esc(cat)}</span></div>
      <div class="amd-it amd-need">${esc(t.need)} <div class="amd-bar"><i></i></div> <b>${esc(needV)}</b></div>
      <div class="amd-it"><div class="amd-chkh">${esc(t.chkH)}</div><ul class="amd-chk">${chk.map(c => '<li>' + esc(c) + '</li>').join('')}</ul></div>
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
    root.__story = story; root.__need = ex.need === 'high' ? '82%' : '55%';
    host.querySelector('.amd-replay').onclick = () => { host.__idx = (host.__idx || 0) + 1; play(host); };
    return root;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function play(host) {
    const run = (host.__run = (host.__run || 0) + 1);
    const list = pool(langNow());
    const idx = (host.__idx || 0) % list.length;
    const root = build(host, list[idx], idx + 1, list.length);
    const alive = () => host.__run === run;
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const steps = $$('.amd-steps div');
    const step = i => steps.forEach((d, k) => d.classList.toggle('on', k <= i));
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = T();
    const finalState = () => {
      step(4);
      const tx = $('.amd-text'); tx.removeAttribute('lang'); tx.innerHTML = partsHTML(root.__story, 'mask', false, list[idx]); tx.dir = (document.documentElement.dir || 'ltr');
      $('.amd-l1').textContent = t.tr; $('.amd-trb').classList.add('in');
      $$('.amd-ai .amd-it').forEach(e => e.classList.add('in')); $('.amd-bar i').style.width = root.__need;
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
      tx.removeAttribute('lang'); tx.innerHTML = partsHTML(root.__story, 'mask', false, list[idx]); tx.dir = (document.documentElement.dir || 'ltr'); $('.amd-l1').textContent = t.tr;
      tx.classList.remove('out'); $('.amd-trb').classList.add('in');
      await sleep(1100); if (!alive()) return;
      step(3); const its = $$('.amd-ai .amd-it');
      its[0].classList.add('in'); await sleep(500);
      its[1].classList.add('in'); await sleep(150); $('.amd-bar i').style.width = root.__need; await sleep(700);
      its[2].classList.add('in');
      for (const li of $$('.amd-chk li')) { await sleep(380); if (!alive()) return; li.classList.add('in'); }
      await sleep(350); its[3].classList.add('in'); await sleep(500); $('.amd-stamp').classList.add('in');
      await sleep(1100); if (!alive()) return;
      step(4); $('.amd-flow').classList.add('on');
      await sleep(2600); if (!alive()) return;
      root.classList.add('done');
      await sleep(5200); if (!alive() || !host.__visible) return;
      host.__idx = idx + 1; play(host);
    })();
  }

  function mount(host) {
    addStyle();
    let started = false;
    const start = () => { if (started) return; started = true; play(host); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { host.__visible = e.isIntersecting; if (e.isIntersecting) start(); }), { threshold: 0.25 });
      io.observe(host);
    } else { host.__visible = true; start(); }
    // Re-render in the new language when the page language changes.
    let last = langNow();
    new MutationObserver(() => { const l = langNow(); if (l !== last) { last = l; if (started) play(host); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
  }
  function init() { document.querySelectorAll('[data-amn-demo]').forEach(mount); }
  window.AMN_DEMO_STRINGS = L;
  window.AMN_DEMO = { EX, CAT, NEED, L, flag, countryName, pick };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
