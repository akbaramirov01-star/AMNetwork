/* AM Network — what the website adds only inside the phone app (1 Jan 2027).
   Loaded by amn-site.js after amn-native.js, never in a browser.
   1. a card on /today/ and /prayer-times/ that turns prayer notifications on;
   2. fresh prayer times for 30 days, so the phone rings without internet;
   3. the data for the home-screen widgets (plugin AmnWidgetData, native code in app/native/).
   Quran text and translation in the widget come from Quran.com and are shown whole and unchanged. */
(function () {
  'use strict';
  var N = window.AMN_NATIVE; if (!N || !N.isApp || window.AMN_APP) return;
  var T = {"en":{"h":"Prayer notifications","p":"The phone rings by itself at prayer time, even without internet and with the app closed.","on":"Turn on","off":"Turn off","adhan":"Adhan for Dhuhr, Asr, Maghrib and Isha (Fajr: normal sound)","ask":"“Have you prayed?” 20 minutes before the time ends","fri":"Friday reminder","mt":"Monday and Thursday","bed":"Time to sleep, after Isha","till":"Set until {d}.","exact":"Allow alarms on the minute","exact_p":"Without this permission the phone may be a few minutes late.","test":"Test in 10 seconds","test_ok":"Lock the phone now and wait.","test_t":"The notifications work","denied":"Notifications are blocked. Allow them for AM Network in the phone settings.","noloc":"First show the prayer times for your place.","err":"That did not work. Check the internet and try again.","wid":"Widgets: hold a finger on the home screen → Widgets → AM Network.","w_stale":"Open the app to load the prayer times","w_dhikr":"Dhikr today","w_sun":"Sunrise","hm":"Muharram|Safar|Rabi' al-Awwal|Rabi' al-Thani|Jumada al-Awwal|Jumada al-Thani|Rajab|Sha'ban|Ramadan|Shawwal|Dhul-Qa'dah|Dhul-Hijjah","hera":"AH","ics_bt_t":"Time to rest — sleep early to wake for Fajr"},"ru":{"h":"Уведомления о намазе","p":"Телефон сам подаёт сигнал в час намаза, даже без интернета и с закрытым приложением.","on":"Включить","off":"Выключить","adhan":"Азан на Зухр, Аср, Магриб и Иша (на Фаджр обычный звук)","ask":"«Вы прочитали намаз?» за 20 минут до конца времени","fri":"Напоминание в пятницу","mt":"Понедельник и четверг","bed":"Пора ко сну, после Иша","till":"Установлены до {d}.","exact":"Разрешить сигнал минута в минуту","exact_p":"Без этого разрешения телефон может опаздывать на несколько минут.","test":"Проверить через 10 секунд","test_ok":"Заблокируйте экран и подождите.","test_t":"Уведомления работают","denied":"Уведомления запрещены. Разрешите их для AM Network в настройках телефона.","noloc":"Сначала покажите время намаза для вашего места.","err":"Не получилось. Проверьте интернет и попробуйте ещё раз.","wid":"Виджеты: удерживайте палец на главном экране → Виджеты → AM Network.","w_stale":"Откройте приложение, чтобы загрузить время намаза","w_dhikr":"Зикр сегодня","w_sun":"Восход","hm":"Мухаррам|Сафар|Раби-уль-авваль|Раби-уль-ахир|Джумада-уль-уля|Джумада-уль-ахира|Раджаб|Шаабан|Рамадан|Шавваль|Зуль-каада|Зуль-хиджа","hera":"г. х.","ics_bt_t":"Время отдыха — ложитесь пораньше, чтобы встать на фаджр"},"tj":{"h":"Огоҳиномаҳои намоз","p":"Телефон дар вақти намоз худаш садо медиҳад, ҳатто бе интернет ва бо барномаи баста.","on":"Фаъол кардан","off":"Хомӯш кардан","adhan":"Азон барои Пешин, Аср, Шом ва Хуфтан (барои Бомдод садои оддӣ)","ask":"«Намозро хондед?» 20 дақиқа пеш аз анҷоми вақт","fri":"Ёдоварӣ дар рӯзи ҷумъа","mt":"Душанбе ва панҷшанбе","bed":"Вақти хоб, баъди Хуфтан","till":"То {d} гузошта шудаанд.","exact":"Иҷозати садо дақиқа ба дақиқа","exact_p":"Бе ин иҷозат телефон метавонад чанд дақиқа дер кунад.","test":"Санҷиш баъди 10 сония","test_ok":"Экранро қулф кунед ва интизор шавед.","test_t":"Огоҳиномаҳо кор мекунанд","denied":"Огоҳиномаҳо манъ шудаанд. Дар танзимоти телефон барои AM Network иҷозат диҳед.","noloc":"Аввал вақти намозро барои ҷойи худ нишон диҳед.","err":"Нашуд. Интернетро санҷед ва боз кӯшиш кунед.","wid":"Виҷетҳо: ангуштро дар экрани асосӣ нигоҳ доред → Виҷетҳо → AM Network.","w_stale":"Барномаро кушоед, то вақти намоз бор шавад","w_dhikr":"Зикри имрӯз","w_sun":"Тулӯъ","hm":"Муҳаррам|Сафар|Рабеъ-ул-аввал|Рабеъ-ус-сонӣ|Ҷумод-ул-аввал|Ҷумод-ус-сонӣ|Раҷаб|Шаъбон|Рамазон|Шаввол|Зул-қаъда|Зул-ҳиҷҷа","hera":"ҳ.қ.","ics_bt_t":"Вақти истироҳат — барвақт хобед, то ба бомдод бедор шавед"},"ar":{"h":"إشعارات الصلاة","p":"يرنّ الهاتف تلقائيًا عند دخول وقت الصلاة، حتى دون إنترنت والتطبيق مغلق.","on":"تفعيل","off":"إيقاف","adhan":"الأذان للظهر والعصر والمغرب والعشاء (وللفجر صوت عادي)","ask":"«هل صلّيت؟» قبل خروج الوقت بعشرين دقيقة","fri":"تذكير الجمعة","mt":"الاثنين والخميس","bed":"وقت النوم بعد العشاء","till":"مضبوطة حتى {d}.","exact":"السماح بالتنبيه في الدقيقة نفسها","exact_p":"من دون هذا الإذن قد يتأخر الهاتف بضع دقائق.","test":"تجربة بعد 10 ثوانٍ","test_ok":"أقفل الشاشة وانتظر.","test_t":"الإشعارات تعمل","denied":"الإشعارات محظورة. اسمح بها لتطبيق AM Network من إعدادات الهاتف.","noloc":"اعرض أولًا مواقيت الصلاة لمكانك.","err":"لم ينجح ذلك. تحقق من الإنترنت وحاول مرة أخرى.","wid":"الأدوات المصغّرة: اضغط مطولًا على الشاشة الرئيسية ← الأدوات ← AM Network.","w_stale":"افتح التطبيق لتحميل مواقيت الصلاة","w_dhikr":"ذكر اليوم","w_sun":"الشروق","hm":"محرم|صفر|ربيع الأول|ربيع الآخر|جمادى الأولى|جمادى الآخرة|رجب|شعبان|رمضان|شوال|ذو القعدة|ذو الحجة","hera":"هـ","ics_bt_t":"وقت الراحة — نَم مبكرًا لتستيقظ للفجر"},"id":{"h":"Notifikasi salat","p":"Ponsel berbunyi sendiri saat waktu salat, bahkan tanpa internet dan saat aplikasi ditutup.","on":"Nyalakan","off":"Matikan","adhan":"Azan untuk Zuhur, Asar, Magrib, dan Isya (Subuh: suara biasa)","ask":"“Sudah salat?” 20 menit sebelum waktunya habis","fri":"Pengingat Jumat","mt":"Senin dan Kamis","bed":"Waktu tidur, setelah Isya","till":"Terpasang sampai {d}.","exact":"Izinkan alarm tepat pada menitnya","exact_p":"Tanpa izin ini ponsel bisa terlambat beberapa menit.","test":"Coba dalam 10 detik","test_ok":"Kunci layar dan tunggu.","test_t":"Notifikasi berfungsi","denied":"Notifikasi diblokir. Izinkan untuk AM Network di pengaturan ponsel.","noloc":"Tampilkan dulu waktu salat untuk tempat Anda.","err":"Tidak berhasil. Periksa internet dan coba lagi.","wid":"Widget: tekan lama layar utama → Widget → AM Network.","w_stale":"Buka aplikasi untuk memuat waktu salat","w_dhikr":"Zikir hari ini","w_sun":"Terbit","hm":"Muharram|Safar|Rabiul Awal|Rabiul Akhir|Jumadil Awal|Jumadil Akhir|Rajab|Sya'ban|Ramadhan|Syawal|Dzulqa'dah|Dzulhijjah","hera":"H","ics_bt_t":"Waktunya istirahat — tidur lebih awal agar bangun untuk Subuh"},"tr":{"h":"Namaz bildirimleri","p":"Telefon, internet olmasa ve uygulama kapalı olsa bile namaz vaktinde kendiliğinden çalar.","on":"Aç","off":"Kapat","adhan":"Öğle, ikindi, akşam ve yatsı için ezan (sabah: normal ses)","ask":"Vakit çıkmadan 20 dakika önce “Kıldınız mı?”","fri":"Cuma hatırlatması","mt":"Pazartesi ve perşembe","bed":"Yatsıdan sonra uyku vakti","till":"{d} tarihine kadar kuruldu.","exact":"Tam dakikasında alarma izin ver","exact_p":"Bu izin olmadan telefon birkaç dakika gecikebilir.","test":"10 saniye sonra dene","test_ok":"Ekranı kilitleyip bekleyin.","test_t":"Bildirimler çalışıyor","denied":"Bildirimler kapalı. Telefon ayarlarından AM Network için izin verin.","noloc":"Önce bulunduğunuz yerin namaz vakitlerini gösterin.","err":"Olmadı. İnterneti kontrol edip yeniden deneyin.","wid":"Widget’lar: ana ekrana basılı tutun → Widget’lar → AM Network.","w_stale":"Namaz vakitlerini yüklemek için uygulamayı açın","w_dhikr":"Bugünkü zikir","w_sun":"Güneş","hm":"Muharrem|Safer|Rebîülevvel|Rebîülahir|Cemâziyelevvel|Cemâziyelahir|Recep|Şaban|Ramazan|Şevval|Zilkade|Zilhicce","hera":"H","ics_bt_t":"Dinlenme vakti — sabah namazına kalkmak için erken uyuyun"},"zh":{"h":"礼拜提醒","p":"即使没有网络、应用已关闭，手机也会在礼拜时间自动响起。","on":"开启","off":"关闭","adhan":"晌礼、晡礼、昏礼、宵礼播放宣礼（晨礼为普通提示音）","ask":"时间结束前 20 分钟提醒“您礼拜了吗？”","fri":"主麻日提醒","mt":"周一和周四","bed":"宵礼后就寝提醒","till":"已设置到 {d}。","exact":"允许准点提醒","exact_p":"没有此权限，手机可能会晚几分钟提醒。","test":"10 秒后测试","test_ok":"请锁屏并等待。","test_t":"提醒功能正常","denied":"通知已被禁止。请在手机设置中允许 AM Network 发送通知。","noloc":"请先显示您所在地的礼拜时间。","err":"操作失败。请检查网络后重试。","wid":"小组件：长按主屏幕 → 小组件 → AM Network。","w_stale":"打开应用以加载礼拜时间","w_dhikr":"今日记主","w_sun":"日出","hm":"穆哈兰姆月|色法尔月|赖比尔·敖外鲁月|赖比尔·阿色尼月|主马达·敖外鲁月|主马达·阿色尼月|赖哲卜月|舍尔邦月|莱麦丹月（斋月）|闪瓦鲁月|都尔喀尔德月|都尔黑哲月","hera":"伊历","ics_bt_t":"该休息了——早点睡，以便起来礼晨礼"},"ms":{"h":"Pemberitahuan solat","p":"Telefon berbunyi sendiri pada waktu solat, walaupun tanpa internet dan aplikasi ditutup.","on":"Hidupkan","off":"Matikan","adhan":"Azan untuk Zohor, Asar, Maghrib dan Isyak (Subuh: bunyi biasa)","ask":"“Sudah solat?” 20 minit sebelum waktu tamat","fri":"Peringatan Jumaat","mt":"Isnin dan Khamis","bed":"Masa tidur, selepas Isyak","till":"Ditetapkan hingga {d}.","exact":"Benarkan penggera tepat pada minitnya","exact_p":"Tanpa kebenaran ini telefon mungkin lewat beberapa minit.","test":"Cuba dalam 10 saat","test_ok":"Kunci skrin dan tunggu.","test_t":"Pemberitahuan berfungsi","denied":"Pemberitahuan disekat. Benarkan untuk AM Network dalam tetapan telefon.","noloc":"Paparkan dahulu waktu solat bagi tempat anda.","err":"Tidak berjaya. Semak internet dan cuba lagi.","wid":"Widget: tekan lama skrin utama → Widget → AM Network.","w_stale":"Buka aplikasi untuk memuatkan waktu solat","w_dhikr":"Zikir hari ini","w_sun":"Syuruk","hm":"Muharam|Safar|Rabiulawal|Rabiulakhir|Jamadilawal|Jamadilakhir|Rajab|Syaaban|Ramadan|Syawal|Zulkaedah|Zulhijjah","hera":"H","ics_bt_t":"Masa untuk berehat — tidur awal supaya bangun untuk Subuh"},"fr":{"h":"Notifications de prière","p":"Le téléphone sonne tout seul à l’heure de la prière, même sans internet et application fermée.","on":"Activer","off":"Désactiver","adhan":"Adhan pour Dhuhr, Asr, Maghrib et Isha (Fajr : son normal)","ask":"« Avez-vous prié ? » 20 minutes avant la fin du temps","fri":"Rappel du vendredi","mt":"Lundi et jeudi","bed":"L’heure de dormir, après Isha","till":"Programmées jusqu’au {d}.","exact":"Autoriser l’alarme à la minute près","exact_p":"Sans cette autorisation, le téléphone peut avoir quelques minutes de retard.","test":"Tester dans 10 secondes","test_ok":"Verrouillez l’écran et attendez.","test_t":"Les notifications fonctionnent","denied":"Les notifications sont bloquées. Autorisez-les pour AM Network dans les réglages du téléphone.","noloc":"Affichez d’abord les horaires de prière de votre lieu.","err":"Échec. Vérifiez internet et réessayez.","wid":"Widgets : appui long sur l’écran d’accueil → Widgets → AM Network.","w_stale":"Ouvrez l’application pour charger les horaires","w_dhikr":"Dhikr aujourd’hui","w_sun":"Lever","hm":"Mouharram|Safar|Rabi al-Awwal|Rabi al-Thani|Joumada al-Oula|Joumada al-Thania|Rajab|Cha'ban|Ramadan|Chawwal|Dhou al-Qi'da|Dhou al-Hijja","hera":"H","ics_bt_t":"L'heure du repos — couchez-vous tôt pour vous lever pour Fajr"},"de":{"h":"Gebetsbenachrichtigungen","p":"Das Telefon klingelt zur Gebetszeit von selbst, auch ohne Internet und bei geschlossener App.","on":"Einschalten","off":"Ausschalten","adhan":"Adhan zu Dhuhr, Asr, Maghrib und Isha (Fajr: normaler Ton)","ask":"„Haben Sie gebetet?“ 20 Minuten vor Ablauf der Zeit","fri":"Freitagserinnerung","mt":"Montag und Donnerstag","bed":"Schlafenszeit, nach Isha","till":"Eingestellt bis {d}.","exact":"Wecker auf die Minute erlauben","exact_p":"Ohne diese Erlaubnis kann das Telefon einige Minuten zu spät klingeln.","test":"In 10 Sekunden testen","test_ok":"Sperren Sie den Bildschirm und warten Sie.","test_t":"Die Benachrichtigungen funktionieren","denied":"Benachrichtigungen sind blockiert. Erlauben Sie sie für AM Network in den Telefoneinstellungen.","noloc":"Zeigen Sie zuerst die Gebetszeiten für Ihren Ort an.","err":"Das hat nicht geklappt. Prüfen Sie das Internet und versuchen Sie es erneut.","wid":"Widgets: Startbildschirm lange drücken → Widgets → AM Network.","w_stale":"App öffnen, um die Gebetszeiten zu laden","w_dhikr":"Dhikr heute","w_sun":"Aufgang","hm":"Muharram|Safar|Rabi al-Awwal|Rabi al-Thani|Jumada al-Awwal|Jumada al-Thani|Rajab|Scha'ban|Ramadan|Schawwal|Dhu al-Qa'da|Dhu al-Hidscha","hera":"n. H.","ics_bt_t":"Zeit zum Ruhen — früh schlafen, um zum Fajr aufzuwachen"}};
  var J = { get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  function lang() { var l = 'en'; try { l = localStorage.getItem('amn_lang') || 'en'; } catch (e) {} return T[l] ? l : 'en'; }
  function t(k, v) { var s = T[lang()][k]; for (var x in (v || {})) s = s.replace('{' + x + '}', v[x]); return s; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var loc = function () { var l = lang(); return l === 'tj' ? 'tg' : l === 'zh' ? 'zh-CN' : l === 'ar' ? 'ar-u-nu-latn' : l; };

  /* ── prayer times for 30 days ── */
  function script(src, ready) {
    return ready() ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  /** Fresh when the pack was made for this place and these settings less than 5 days ago. */
  function freshTimes(force) {
    var lc = J.get('amn_pt_loc', null); if (!lc) return Promise.resolve(false);
    return script('/amn-prayer-method.js?v=20270101', function () { return !!window.AMN_PRAYER; }).then(function () {
      var P = window.AMN_PRAYER, st = P.settings(), method = P.resolve(st).id, pack = J.get('amn_offline_times', null);
      var same = pack && pack.days && Math.abs(pack.lat - lc.lat) < .05 && Math.abs(pack.lng - lc.lng) < .05 && pack.method === method && (pack.school || 0) === (st.school || 0);
      if (same && !force && Date.now() - pack.made < 5 * 864e5) return true;
      return script('/amn-push.js?v=20270101b', function () { return !!window.AMN_PUSH; }).then(function () { return AMN_PUSH.days30(true); }).then(function (list) {
        if (!list.length) return !!same;
        var raw = {}; list.forEach(function (x) { var o = {}; ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].forEach(function (k) { o[k] = String(x.timings[k]).slice(0, 5); }); raw[key(x.base)] = o; });
        J.set('amn_offline_times', { made: Date.now(), lat: lc.lat, lng: lc.lng, cc: lc.cc || '', method: method, school: st.school || 0, days: P.tuneDays(raw), raw: raw, official: (same && pack.official) || {} });
        return true;
      }).catch(function () { return !!same; });
    });
  }

  /* ── widgets ── */
  function hijri(d) {
    try {
      var p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
      var g = function (k) { return parseInt((p.find(function (x) { return x.type === k; }) || {}).value, 10); };
      return { d: g('day'), m: t('hm').split('|')[g('month') - 1], y: g('year') + ' ' + t('hera') };
    } catch (e) { return null; }
  }
  // Verses that are complete sentences on their own, checked in all nine translations; one per day, in turn.
  var KEYS = '2:43 2:110 2:152 2:153 2:186 2:195 2:215 2:261 2:274 2:277 3:92 3:139 3:200 4:58 6:162 7:55 7:204 9:51 11:114 11:115 13:28 14:7 16:90 16:97 16:128 20:14 20:132 21:107 29:69 30:21 33:41 33:56 39:53 40:60 41:34 42:30 47:7 49:10 49:13 51:56 55:60 57:7 57:18 59:18 64:11 64:16 67:15 93:5 94:6'.split(' ');
  // [Quran.com translation id, its name there]
  var TR = { en: [20, 'Saheeh International'], ru: [45, 'Elmir Kuliev'], tj: [139, 'Khawaja Mirof & Khawaja Mir'], id: [33, 'Indonesian Islamic Affairs Ministry'], tr: [77, 'Diyanet Isleri'], zh: [56, 'Ma Jian'], ms: [39, 'Abdullah Muhammad Basmeih'], fr: [31, 'Muhammad Hamidullah'], de: [27, 'Frank Bubenheim and Nadeem'] };
  var QN = { ru: 'Коран', tj: 'Қуръон', ar: 'القرآن', id: 'Al-Qur’an', tr: 'Kur’an', zh: '古兰经', ms: 'Al-Quran', fr: 'Coran', de: 'Koran' };
  function plain(html) { var e = new DOMParser().parseFromString(String(html || '').replace(/<sup[^>]*>.*?<\/sup>/g, ''), 'text/html'); return e.body.textContent.replace(/\s+/g, ' ').trim(); }
  function ayahs() {
    var l = lang(), c = J.get('amn_app_ayah', {}) || {}; if (c.lang !== l || c.v !== 2) c = { v: 2, lang: l, days: {} };
    var now = new Date(), want = [], keep = {};
    for (var i = 0; i < 14; i++) { var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), k = key(d); if (c.days[k]) keep[k] = c.days[k]; else want.push([k, KEYS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % KEYS.length]]); }
    c.days = keep;
    return Promise.all(want.map(function (w) {
      return fetch('https://api.quran.com/api/v4/verses/by_key/' + w[1] + '?fields=text_uthmani' + (TR[l] ? '&translations=' + TR[l][0] : '')).then(function (r) { return r.json(); }).then(function (j) {
        var v = j.verse; if (!v || !v.text_uthmani) return;
        c.days[w[0]] = { ar: v.text_uthmani, tr: TR[l] && v.translations && v.translations[0] ? plain(v.translations[0].text) : '', ref: (QN[l] || 'Quran') + ' ' + w[1] + (TR[l] ? ' · ' + TR[l][1] : '') };
      }).catch(function () {});
    })).then(function () { J.set('amn_app_ayah', c); return c.days; });
  }
  function widgetData(ay) {
    var names = {}, base = N.names(), out = { v: 1, rtl: lang() === 'ar', stale: t('w_stale'), names: [base.fajr, t('w_sun'), base.dhuhr, base.asr, base.maghrib, base.isha], label: (J.get('amn_today_tim', {}) || {}).label || (J.get('amn_pt_loc', {}) || {}).label || '', days: {}, ayah: ay || {} };
    N.timetable().forEach(function (x) { names[x.day] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(function (k) { return String(x.t[k] || '').slice(0, 5); }); });
    var now = new Date();
    for (var i = 0; i < 40; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12), k = key(d), g = ''; try { g = d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) {}
      out.days[k] = { t: names[k] || null, h: hijri(d), g: g };
    }
    out.dhikr = { day: key(now), n: (J.get('amn_tasbeeh_days', {}) || {})[key(now)] || 0, label: t('w_dhikr') };
    return out;
  }
  function takeDhikr(W) {   // taps on the widget join the counter of /tasbeeh/
    return W.takeDhikr().then(function (r) {
      var add = (r && r.days) || {}, days = J.get('amn_tasbeeh_days', {}) || {}, any = false;
      Object.keys(add).forEach(function (k) { if (add[k] > 0) { days[k] = (days[k] || 0) + add[k]; any = true; } });
      if (any) { J.set('amn_tasbeeh_days', days); window.dispatchEvent(new Event('amn-dhikr')); }
    });
  }
  function syncWidgets(withAyah) {
    return N.plugin('AmnWidgetData').then(function (W) {
      return takeDhikr(W).then(function () { return withAyah ? ayahs() : (J.get('amn_app_ayah', {}) || {}).days; }).then(function (ay) { return W.set({ json: JSON.stringify(widgetData(ay)) }); });
    }).catch(function () {});     // an app build without widgets answers "not implemented"
  }

  /* ── the card ── */
  var OPTS = [['adhan', 'adhan'], ['ask', 'ask'], ['bed', 'bed'], ['friday', 'fri'], ['monthu', 'mt']], msg = '', busy = false;
  function strings() { return { bed: t('ics_bt_t') }; }
  function host() {
    var h = document.getElementById('amnAppCard'); if (h) return h;
    var a = document.getElementById('cPray') || document.getElementById('tuneCard'); if (!a) return null;
    h = document.createElement('section'); h.id = 'amnAppCard'; h.className = 'amn-app-card'; a.parentNode.insertBefore(h, a.nextSibling);
    h.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !busy) act(b.dataset.a); });
    h.addEventListener('change', function (e) { var o = e.target.dataset.o; if (!o) return; var x = {}; x[o] = e.target.checked; x.strings = strings(); run(function () { return N.enablePrayerNotifications(x); }); });
    return h;
  }
  function run(f) { busy = true; msg = ''; draw(); return Promise.resolve().then(f).then(function (r) { if (r && r.ok === false) msg = t(r.reason === 'denied' ? 'denied' : 'err'); else if (r && r.reason === 'no-times') msg = t('noloc'); }).catch(function () { msg = t('err'); }).then(function () { busy = false; draw(); }); }
  function act(a) {
    if (a === 'on') run(function () {
      if (!J.get('amn_pt_loc', null)) { msg = ''; return { reason: 'no-times' }; }
      return freshTimes().then(function () { return N.enablePrayerNotifications({ strings: strings() }); }).then(function (r) { syncWidgets(true); return r; });
    });
    if (a === 'off') run(function () { return N.disablePrayerNotifications(); });
    if (a === 'exact') run(function () { return N.askExactAlarms().then(function () { return N.reschedule(strings()); }); });
    if (a === 'test') run(function () { return N.testNotification(t('test_t')).then(function () { setTimeout(function () { msg = t('test_ok'); draw(); }, 0); }); });
  }
  function draw() {
    var h = host(); if (!h) return; var p = N.prefs(), dis = busy ? ' disabled' : '';
    N.exactState().then(function (ex) {
      var till = p.on && p.until ? new Date(p.until + 'T12:00') : null;
      h.innerHTML = '<h2>' + esc(t('h')) + '</h2><p>' + esc(t('p')) + '</p>' + (p.on
        ? OPTS.map(function (o) { return '<label><input type="checkbox" data-o="' + o[0] + '"' + (p[o[0]] ? ' checked' : '') + dis + '><span>' + esc(t(o[1])) + '</span></label>'; }).join('') +
          (till ? '<p class="amn-app-s">' + esc(t('till', { d: till.toLocaleDateString(loc(), { day: 'numeric', month: 'long' }) })) + '</p>' : '') +
          (ex === 'granted' ? '' : '<p class="amn-app-s">' + esc(t('exact_p')) + '</p><button type="button" class="amn-app-b" data-a="exact"' + dis + '>' + esc(t('exact')) + '</button> ') +
          '<button type="button" class="amn-app-q" data-a="test"' + dis + '>' + esc(t('test')) + '</button> <button type="button" class="amn-app-q" data-a="off"' + dis + '>' + esc(t('off')) + '</button>'
        : '<button type="button" class="amn-app-b" data-a="on"' + dis + '>' + esc(t('on')) + '</button>') +
        (msg ? '<p class="amn-app-m" role="status">' + esc(msg) + '</p>' : '') + (N.platform === 'android' ? '<p class="amn-app-s">' + esc(t('wid')) + '</p>' : '');
    });
  }
  var css = document.createElement('style');
  css.textContent = '.amn-app .cookie-banner,.amn-app #pwa-banner,.amn-app #reminderCard,.amn-app #cIcs{display:none!important}' +
    '.amn-app-card{background:var(--card,var(--bg2,#10271a));border:1px solid var(--border,rgba(201,168,76,.25));border-radius:18px;padding:18px;margin:14px 0;color:var(--text,#fff)}' +
    '.amn-app-card h2{font:700 21px "Cormorant Garamond",serif;margin:0 0 6px}.amn-app-card p{font-size:14px;line-height:1.55;color:var(--text2,#b9c6bd);margin:0 0 12px}' +
    '.amn-app-card label{display:flex;gap:12px;align-items:center;min-height:44px;font-size:15px;line-height:1.35}.amn-app-card input{width:21px;height:21px;flex:none;accent-color:#C9A84C}' +
    '.amn-app-card .amn-app-s{font-size:13px;margin:10px 0}.amn-app-card .amn-app-m{color:var(--text,#fff);font-weight:600;margin:12px 0 0}' +
    '.amn-app-b,.amn-app-q{min-height:44px;padding:10px 18px;border-radius:12px;font:600 15px "DM Sans",sans-serif;cursor:pointer;margin:4px 0}.amn-app-b{background:#C9A84C;color:#0A1A11;border:0}.amn-app-q{background:none;color:var(--text,#fff);border:1px solid var(--border,rgba(201,168,76,.35))}.amn-app-card button[disabled]{opacity:.55}';
  document.head.appendChild(css);

  window.AMN_APP = { freshTimes: freshTimes, syncWidgets: syncWidgets, draw: draw };
  function daily() { return freshTimes().then(function (ok) { if (ok && N.prefs().on) return N.reschedule(strings()); }).catch(function () {}).then(function () { return syncWidgets(true); }).then(draw); }
  draw(); daily();
  document.addEventListener('visibilitychange', function () { if (document.hidden) syncWidgets(false); else syncWidgets(false).then(draw); });
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
