/* AM Network — one site: shared navigation between the cabinet and every other page (24 Nov 2026).
 *  • on any page: a "Cabinet" link in the tools menu, and the cabinet button shows "My account"
 *    when the visitor is signed in (read from the saved session key only — no network call)
 *  • in the cabinet: a "All tools" sheet in the nav and a tools strip under the content
 */
(function () {
  const L = {"tj": {"quran": "Қуръони Карим", "hadith": "Маҷмӯаи ҳадисҳо", "dua": "Дуо ва Зикр", "tasbeeh": "Зикрҳои худро шуморед (тасбеҳ)", "prayertimes": "Вақти намоз", "qibla": "Самти Қибла", "calendar": "Тақвими исломӣ", "calc": "Ҳисобкунаки закот", "names": "99 номи Аллоҳ", "live": "Пахши Зинда: Макка ва Мадина", "academy": "AM Academy", "help": "Барои кӯмак аризадиҳӣ", "cabinet": "Кабинет", "home": "Асосӣ", "menu": "Ҳамаи бахшҳо", "mycab": "Кабинети ман", "faq": "Саволу ҷавоб", "today": "Имрӯз"}, "tr": {"quran": "Kur'an-ı Kerim", "hadith": "Hadis Koleksiyonu", "dua": "Dua & Zikir", "tasbeeh": "Zikrinizi Sayın (Tesbih)", "prayertimes": "Namaz Vakitleri", "qibla": "Kıble Yönü", "calendar": "İslami Takvim", "calc": "Zekât Hesaplayıcı", "names": "Allah'ın 99 İsmi", "live": "Canlı: Mekke ve Medine", "academy": "AM Academy", "help": "Yardım Başvurusu Yapın", "cabinet": "Hesabım", "home": "Ana sayfa", "menu": "Tüm bölümler", "mycab": "Hesabım", "faq": "Sorular", "today": "Bugün"}, "ms": {"quran": "Al-Quran Al-Karim", "hadith": "Koleksi Hadis", "dua": "Doa & Zikir", "tasbeeh": "Kira Zikir Anda (Tasbih)", "prayertimes": "Waktu Solat", "qibla": "Arah Kiblat", "calendar": "Kalendar Islam", "calc": "Kalkulator Zakat", "names": "99 Nama Allah", "live": "Langsung: Makkah & Madinah", "academy": "AM Academy", "help": "Mohon Bantuan", "cabinet": "Akaun", "home": "Utama", "menu": "Semua menu", "mycab": "Akaun saya", "faq": "Soalan", "today": "Hari ini"}, "ar": {"quran": "القرآن الكريم", "hadith": "مجموعة الأحاديث", "dua": "الدعاء والذكر", "tasbeeh": "عدّ أذكارك (التسبيح)", "prayertimes": "مواقيت الصلاة", "qibla": "اتجاه القبلة", "calendar": "التقويم الإسلامي", "calc": "حاسبة الزكاة", "names": "أسماء الله الحسنى", "live": "مباشر: مكة والمدينة", "academy": "AM Academy", "help": "تقدم بطلب للحصول على المساعدة", "cabinet": "حسابي", "home": "الرئيسية", "menu": "كل الأقسام", "mycab": "حسابي", "faq": "الأسئلة", "today": "اليوم"}, "id": {"quran": "Al-Qur'an Al-Karim", "hadith": "Koleksi Hadits", "dua": "Doa & Dzikir", "tasbeeh": "Hitung Dzikir Anda (Tasbih)", "prayertimes": "Waktu Sholat", "qibla": "Arah Kiblat", "calendar": "Kalender Islam", "calc": "Kalkulator Zakat", "names": "99 Nama Allah", "live": "Langsung: Makkah & Madinah", "academy": "AM Academy", "help": "Ajukan Bantuan", "cabinet": "Akun", "home": "Beranda", "menu": "Semua menu", "mycab": "Akun saya", "faq": "Tanya jawab", "today": "Hari ini"}, "zh": {"quran": "尊贵的古兰经", "hadith": "圣训集", "dua": "祈祷与赞念", "tasbeeh": "记录您的赞念（Tasbih）", "prayertimes": "礼拜时间", "qibla": "朝拜方向", "calendar": "伊斯兰历法", "calc": "天课计算器", "names": "安拉的99个尊名", "live": "直播：麦加与麦地那", "academy": "AM Academy", "help": "申请援助", "cabinet": "我的账户", "home": "首页", "menu": "全部功能", "mycab": "我的账户", "faq": "常见问题", "today": "今日"}, "ru": {"quran": "Священный Коран", "hadith": "Сборник хадисов", "dua": "Дуа и Зикр", "tasbeeh": "Считайте свои зикры (тасбих)", "prayertimes": "Время намаза", "qibla": "Направление на Киблу", "calendar": "Исламский календарь", "calc": "Калькулятор закята", "names": "99 имён Аллаха", "live": "Прямой эфир: Мекка и Медина", "academy": "AM Academy", "help": "Подать заявку на помощь", "cabinet": "Кабинет", "home": "Главная", "menu": "Все разделы", "mycab": "Мой кабинет", "faq": "Вопросы и ответы", "today": "Сегодня"}, "en": {"quran": "The Holy Quran", "hadith": "Hadith Collection", "dua": "Dua & Dhikr", "tasbeeh": "Count Your Dhikr (Tasbih)", "prayertimes": "Prayer Times", "qibla": "Qibla Direction", "calendar": "Islamic Calendar", "calc": "Zakat Calculator", "names": "99 Names of Allah", "live": "Live: Makkah & Madinah", "academy": "AM Academy", "help": "Apply for Assistance", "cabinet": "Account", "home": "Home", "menu": "All tools", "mycab": "My account", "faq": "Questions", "today": "Today"}, "fr": {"quran": "Le Noble Coran", "hadith": "Recueil de Hadiths", "dua": "Dua & Dhikr", "tasbeeh": "Comptez votre dhikr (Tasbih)", "prayertimes": "Heures de prière", "qibla": "Direction de la Qibla", "calendar": "Calendrier islamique", "calc": "Calculateur de Zakat", "names": "Les 99 Noms d'Allah", "live": "Direct : La Mecque et Médine", "academy": "AM Academy", "help": "Demander une aide", "cabinet": "Mon espace", "home": "Accueil", "menu": "Toutes les rubriques", "mycab": "Mon espace", "faq": "Questions", "today": "Aujourd’hui"}, "de": {"quran": "Der Edle Koran", "hadith": "Hadith-Sammlung", "dua": "Dua & Dhikr", "tasbeeh": "Zählen Sie Ihr Dhikr (Tasbih)", "prayertimes": "Gebetszeiten", "qibla": "Qibla-Richtung", "calendar": "Islamischer Kalender", "calc": "Zakat-Rechner", "names": "Die 99 Namen Allahs", "live": "Live: Mekka & Medina", "academy": "AM Academy", "help": "Unterstützung beantragen", "cabinet": "Mein Konto", "home": "Startseite", "menu": "Alle Bereiche", "mycab": "Mein Bereich", "faq": "Fragen", "today": "Heute"}};
  const lang = () => { try { const l = localStorage.getItem('amn_lang'); if (L[l]) return l; } catch (e) {} return 'ru'; };
  const t = k => (L[lang()] || L.en)[k] || L.en[k];
  const signedIn = () => { try { return !!localStorage.getItem('amn-cabinet-auth'); } catch (e) { return false; } };
  const ITEMS = [
    ['/', 'home', null], ['/today/', 'today', 'prayer'], ['/cabinet/', 'cabinet', null], ['/apply/', 'help', null], ['/quran/', 'quran', 'quran'],
    ['/hadith/', 'hadith', 'hadith'], ['/dua/', 'dua', 'dua'], ['/tasbeeh/', 'tasbeeh', 'tasbeeh'],
    ['/prayer-times/', 'prayertimes', 'prayer'], ['/qibla/', 'qibla', 'qibla'], ['/calendar/', 'calendar', 'calendar'],
    ['/zakat/', 'calc', 'zakat'], ['/names/', 'names', 'names'], ['/live/', 'live', 'live'], ['/academy/', 'academy', 'academy'],
    ['/faq/', 'faq', null],
  ];
  const ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    cabinet: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
    help: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/>',
    faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17.5h.01"/>',
  };
  const css = `
.amn-sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;opacity:0;transition:opacity .25s;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.amn-sheet{position:fixed;left:50%;bottom:0;transform:translate(-50%,105%);width:min(640px,100%);max-height:82vh;overflow:auto;z-index:10001;
  background:var(--bg2,#0F2117);border:1px solid rgba(201,168,76,.3);border-bottom:0;border-radius:22px 22px 0 0;padding:10px 16px 26px;
  box-shadow:0 -20px 60px rgba(0,0,0,.4);transition:transform .38s cubic-bezier(.2,.9,.25,1.05)}
.amn-sheet.open{transform:translate(-50%,0)}.amn-sheet-bg.open{opacity:1}
.amn-sheet .grab{width:44px;height:5px;border-radius:5px;background:rgba(201,168,76,.4);margin:2px auto 12px}
.amn-sheet h3{font:700 18px var(--fh,Georgia,serif);margin:0 0 12px;color:var(--text,#fff)}
.amn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.amn-tile{display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 6px;border-radius:16px;border:1px solid var(--border,rgba(255,255,255,.1));
  background:var(--card,rgba(255,255,255,.04));color:var(--text,#fff);text-decoration:none;font:600 12px/1.25 var(--ff,system-ui);text-align:center;
  transition:transform .25s cubic-bezier(.3,1.4,.5,1),border-color .2s,background .2s;opacity:0;animation:amnTile .4s ease forwards}
.amn-tile:hover{transform:translateY(-3px);border-color:var(--gold,#C9A84C)}.amn-tile:active{transform:scale(.96)}
.amn-tile img,.amn-tile .ic{width:46px;height:46px;border-radius:13px;box-shadow:0 6px 14px rgba(0,0,0,.25)}
.amn-tile .ic{display:grid;place-items:center;border-radius:50%!important;box-shadow:0 0 0 2px #C9A84C,0 0 0 5px rgba(201,168,76,.18)!important;background:linear-gradient(135deg,#3E6B3F,#2B4F31);color:#E8C87A}
.amn-tile.here{border-color:var(--gold,#C9A84C);background:rgba(201,168,76,.12)}
@keyframes amnTile{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.amn-strip{max-width:1100px;margin:28px auto 30px;padding:0 16px}
.amn-strip h3{font:700 17px var(--fh,Georgia,serif);margin:0 0 12px;color:var(--text,#fff)}
.amn-strip .amn-grid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}
.amn-strip .amn-tile{animation:none;opacity:1}
.nav-cab.amn-in-acc{border-color:var(--gold,#C9A84C)!important;background:rgba(201,168,76,.12)}
.nav-cab.amn-in-acc::after{content:"";width:7px;height:7px;border-radius:50%;background:#5FD39A;margin-inline-start:6px;box-shadow:0 0 0 3px rgba(95,211,154,.2)}
@media (prefers-reduced-motion:reduce){.amn-sheet,.amn-sheet-bg{transition:none}.amn-tile{animation:none;opacity:1}}
/* Logo (24 Nov 2026, founder's revision): the emblem as it is — no ring — with a soft breathing glow,
   and "AM NETWORK" in Cinzel as plain text: "AM" gold, "NETWORK" follows the theme (light on dark, dark on light).
   Plain colour on purpose: gradient-clipped text can vanish in iOS Safari while a web font loads. */
.amn-logo{display:inline-flex;align-items:center;gap:10px;text-decoration:none}
.amn-logo .ring{position:relative;width:40px;height:40px;flex:none}
.amn-logo .ring img{width:40px;height:40px;display:block;animation:amnGlow 4s ease-in-out 2}
.amn-logo .wm{font:700 18px/1 'Cinzel','Cormorant Garamond',Georgia,serif;letter-spacing:.1em;white-space:nowrap;color:#F5EEDC}
.amn-logo .wm b{color:#D4B25A;font-weight:700}
[data-theme="light"] .amn-logo .wm{color:#1C2E1F}[data-theme="light"] .amn-logo .wm b{color:#A88528}
@keyframes amnGlow{0%,100%{filter:drop-shadow(0 0 0 rgba(201,168,76,0))}50%{filter:drop-shadow(0 0 7px rgba(201,168,76,.55))}}
@media (max-width:480px){.amn-logo{gap:7px}.amn-logo .ring,.amn-logo .ring img{width:34px;height:34px}.amn-logo .wm{font-size:13px;letter-spacing:.05em}}
@media (max-width:340px){.amn-logo .wm{display:none}}
html,body{overflow-x:clip}
/* Home-screen app (standalone): drop endless animations and live blur — they made iPhones stutter. */
@media (display-mode: standalone){
  *,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
  .amn-logo .ring img,.hbtn-gold::after,#bttBtn::before,#bttBtn .amn-spark,#assistantPanel .asst-head::after,#assistantPanel .asst-head-logo::before,.amn-asst-status i,.hero-bg-img,.tl-grid a:hover .tl-ic{animation:none!important}
  nav,.amn-sheet,.rq-tabs,.rq-bar{background:var(--bg2,#0F2117)!important}
  [data-theme="light"] nav,[data-theme="light"] .rq-tabs,[data-theme="light"] .rq-bar{background:#F5F0E8!important}
}
/* Icons 3: round medallions with a gold ring, everywhere */
.tl-ic,.page-ic,.amn-tile img,.step-icon img,.picon img{border-radius:50%!important;object-fit:cover;box-shadow:0 0 0 2px #C9A84C,0 0 0 5px rgba(201,168,76,.18),0 10px 24px rgba(0,0,0,.25)!important}
@media (prefers-reduced-motion:reduce){.amn-logo .ring img{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // Cinzel for the wordmark only — a tiny subset with just these letters.
  if (!document.getElementById('amn-cinzel')) {
    const f = document.createElement('link'); f.id = 'amn-cinzel'; f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@700&text=AMNETWORK%20&display=swap';
    document.head.appendChild(f);
  }

  function tiles(animate) {
    const here = location.pathname.replace(/index\.html$/, '');
    return ITEMS.map(([href, key, img], k) => {
      const icon = img ? `<img src="/icons/ui/${img}.webp?v=2" alt="" width="46" height="46" loading="lazy">`
        : `<span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[key]}</svg></span>`;
      return `<a class="amn-tile${href === here ? ' here' : ''}" href="${href}" style="animation-delay:${animate ? 40 + k * 28 : 0}ms">${icon}<span>${t(key)}</span></a>`;
    }).join('');
  }
  function openSheet() {
    let bg = document.querySelector('.amn-sheet-bg'), sh = document.querySelector('.amn-sheet');
    if (!sh) {
      bg = document.createElement('div'); bg.className = 'amn-sheet-bg';
      sh = document.createElement('div'); sh.className = 'amn-sheet'; sh.setAttribute('role', 'dialog');
      document.body.append(bg, sh);
      bg.addEventListener('click', closeSheet);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    }
    sh.setAttribute('aria-label', t('menu'));
    sh.innerHTML = `<div class="grab"></div><h3>${t('menu')}</h3><div class="amn-grid">${tiles(true)}</div>`;
    requestAnimationFrame(() => { bg.classList.add('open'); sh.classList.add('open'); });
  }
  function closeSheet() {
    const bg = document.querySelector('.amn-sheet-bg'), sh = document.querySelector('.amn-sheet');
    if (bg) bg.classList.remove('open'); if (sh) sh.classList.remove('open');
  }

  // Swap the old flat logo image (emblem + text baked in) for the animated one, on every page.
  function logo() {
    document.querySelectorAll('img[src="/logo.webp"]').forEach(img => {
      const a = img.closest('a') || img;
      if (a.dataset.amnLogo) return;
      a.dataset.amnLogo = '1';
      const wrap = document.createElement('span');
      wrap.className = 'amn-logo';
      wrap.innerHTML = '<span class="ring"><img src="/favicon.svg" alt="" width="40" height="40"></span><span class="wm"><b>AM</b> NETWORK</span>';
      wrap.setAttribute('aria-label', 'AM Network');
      img.replaceWith(wrap);
    });
  }
  function setup() {
    logo();
    try { tabbar(); } catch (e) {}
    // Every page: a Cabinet entry in the tools dropdown.
    document.querySelectorAll('.tool-links-menu').forEach(m => {
      if (m.querySelector('a[href="/cabinet/"]')) return;
      const a = document.createElement('a'); a.href = '/cabinet/';
      a.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.cabinet}</svg><span>${signedIn() ? t('mycab') : t('cabinet')}</span>`;
      m.insertBefore(a, m.children[1] || null);
    });
    // Signed in: the cabinet button says so.
    if (signedIn()) document.querySelectorAll('.nav-cab').forEach(b => {
      b.classList.add('amn-in-acc'); const s = b.querySelector('span'); if (s) { s.removeAttribute('data-t'); s.textContent = t('mycab'); }
    });
    // Cabinet: "All tools" sheet + a strip of tools under the content.
    document.querySelectorAll('[data-amn-menu]').forEach(b => { b.setAttribute('aria-label', t('menu')); b.addEventListener('click', openSheet); });
    const strip = document.getElementById('amnStrip');
    if (strip) {
      const paint = () => { strip.innerHTML = `<h3>${t('menu')}</h3><div class="amn-grid">${tiles(false)}</div>`; };
      paint();
      window.addEventListener('storage', paint);
      document.addEventListener('change', e => { if (e.target && e.target.id === 'langSel') setTimeout(paint, 0); });
    }
  }

  // ── Mobile tab bar (30 Nov 2026): app-like navigation on phones, on every page except the cabinet
  // and the secure chat (they have their own bottom bars). Hides while scrolling down, returns on scroll up.
  const TAB = {
    en: ['Today', 'Quran', 'Apply', 'Tools', 'Cabinet'], ru: ['Сегодня', 'Коран', 'Заявка', 'Разделы', 'Кабинет'],
    tj: ['Имрӯз', 'Қуръон', 'Ариза', 'Бахшҳо', 'Кабинет'], ar: ['اليوم', 'القرآن', 'طلب', 'الأدوات', 'حسابي'],
    id: ['Hari ini', 'Quran', 'Ajukan', 'Alat', 'Kabinet'], tr: ['Bugün', 'Kur’an', 'Başvuru', 'Araçlar', 'Hesabım'],
    zh: ['今日', '古兰经', '申请', '工具', '我的'], ms: ['Hari ini', 'Quran', 'Mohon', 'Alat', 'Akaun'],
    fr: ['Aujourd’hui', 'Coran', 'Demande', 'Outils', 'Mon espace'], de: ['Heute', 'Koran', 'Antrag', 'Bereiche', 'Konto'] };
  const TAB_ICON = [
    '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z"/><path d="M12 5.5V19"/>',
    '<path d="M12 5v14M5 12h14"/>',
    '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>' ];
  const tabCss = `
@media (max-width:760px){
  body.amn-tabs{padding-bottom:calc(74px + env(safe-area-inset-bottom))}
  .amn-tabbar{position:fixed;left:10px;right:10px;top:auto;bottom:calc(8px + env(safe-area-inset-bottom));z-index:9000;padding:0;margin:0;height:62px;border-radius:22px;
    display:grid;grid-template-columns:repeat(5,1fr);align-items:center;background:rgba(12,30,20,.86);border:1px solid rgba(201,168,76,.28);
    box-shadow:0 14px 40px rgba(0,0,0,.38);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);
    transition:transform .35s cubic-bezier(.2,.9,.25,1),opacity .35s}
  [data-theme="light"] .amn-tabbar{background:rgba(251,247,239,.9);border-color:rgba(168,133,40,.3);box-shadow:0 14px 34px rgba(28,46,31,.18)}
  .amn-tabbar.hide{transform:translateY(calc(100% + 20px));opacity:0}
  .amn-tabbar a,.amn-tabbar button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:100%;
    font:600 10.5px/1 'DM Sans',system-ui,sans-serif;color:rgba(243,238,223,.62);-webkit-tap-highlight-color:transparent;transition:color .2s,transform .2s}
  [data-theme="light"] .amn-tabbar a,[data-theme="light"] .amn-tabbar button{color:rgba(28,46,31,.6)}
  .amn-tabbar svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .amn-tabbar .here{color:#E8C87A}[data-theme="light"] .amn-tabbar .here{color:#8A6D1F}
  .amn-tabbar a:active,.amn-tabbar button:active{transform:scale(.92)}
  .amn-tabbar .req span.ic{width:48px;height:48px;margin-top:-26px;border-radius:50%;display:grid;place-items:center;color:#1a1408;
    background:linear-gradient(135deg,#F6E2A2,#C9A84C);box-shadow:0 10px 24px rgba(201,168,76,.45),0 0 0 4px rgba(12,30,20,.9)}
  [data-theme="light"] .amn-tabbar .req span.ic{box-shadow:0 10px 24px rgba(201,168,76,.45),0 0 0 4px #FBF7EF}
  .amn-tabbar .req svg{width:24px;height:24px;stroke-width:2.4}
  body.amn-tabs #bttBtn{bottom:calc(84px + env(safe-area-inset-bottom))!important}
  body.amn-tabs #assistantPanel{bottom:calc(150px + env(safe-area-inset-bottom))!important}
  body.amn-tabs .asst-nudge{bottom:calc(148px + env(safe-area-inset-bottom))!important}
  body.amn-tabs .cookie-banner,body.amn-tabs #pwa-banner{bottom:calc(78px + env(safe-area-inset-bottom))}
}
@media (min-width:761px){.amn-tabbar{display:none}}
@media (display-mode: standalone) and (max-width:760px){.amn-tabbar{background:rgba(12,30,20,.98)}[data-theme="light"] .amn-tabbar{background:#FBF7EF}}
@media (prefers-reduced-motion:reduce){.amn-tabbar{transition:none}}`;
  function tabbar() {
    const path = location.pathname;
    if (/^\/(cabinet|chat|supabase)\//.test(path) || document.querySelector('.amn-tabbar')) return;
    const s2 = document.createElement('style'); s2.textContent = tabCss; document.head.appendChild(s2);
    const lbl = () => TAB[lang()] || TAB.en;
    const nav = document.createElement('div'); nav.className = 'amn-tabbar'; nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', 'AM Network');
    const hrefs = ['/today/', '/quran/', '/apply/', null, '/cabinet/'];
    const paint = () => {
      const L2 = lbl();
      nav.innerHTML = hrefs.map((h, i) => {
        const here = h && path.indexOf(h) === 0;
        const ic = '<svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_ICON[i] + '</svg>';
        const inner = i === 2 ? '<span class="ic">' + ic + '</span><span>' + L2[i] + '</span>' : ic + '<span>' + L2[i] + '</span>';
        return h ? '<a href="' + h + '" class="' + (i === 2 ? 'req' : '') + (here ? ' here' : '') + '"' + (here ? ' aria-current="page"' : '') + '>' + inner + '</a>'
                 : '<button type="button" data-tabs-tools>' + inner + '</button>';
      }).join('');
      const b = nav.querySelector('[data-tabs-tools]'); if (b) b.onclick = openSheet;
    };
    paint();
    document.body.appendChild(nav); document.body.classList.add('amn-tabs');
    // Language changes on this page: repaint labels.
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    let lastY = window.scrollY, ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY, dy = y - lastY;
        if (Math.abs(dy) > 6) { nav.classList.toggle('hide', dy > 0 && y > 140); lastY = y; }
        ticking = false;
      });
    }, { passive: true });
  }
  window.AMN_SITE = { openSheet, closeSheet };
  window.AMN_TOOL_NAMES = L;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
