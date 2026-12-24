/* "Sunnah of the day" card for other pages (/today/). Same day and same marks as /sunnah/. */
(function () {
  const S = {"en": ["Sunnah of the day", "Done today", "Marked ✓", "Read the hadith"], "ru": ["Сунна дня", "Сделано сегодня", "Отмечено ✓", "Читать хадис"], "tj": ["Суннати рӯз", "Имрӯз иҷро шуд", "Қайд шуд ✓", "Ҳадисро хондан"], "ar": ["سنّة اليوم", "فعلتُها اليوم", "تمّ ✓", "اقرأ الحديث"], "id": ["Sunnah hari ini", "Sudah hari ini", "Ditandai ✓", "Baca hadisnya"], "tr": ["Günün sünneti", "Bugün yaptım", "İşaretlendi ✓", "Hadisi oku"], "zh": ["今日圣行", "今天做到了", "已标记 ✓", "阅读圣训"], "ms": ["Sunnah hari ini", "Sudah hari ini", "Ditanda ✓", "Baca hadis"], "fr": ["La sunna du jour", "Fait aujourd'hui", "Noté ✓", "Lire le hadith"], "de": ["Sunna des Tages", "Heute getan", "Markiert ✓", "Hadith lesen"]};
  let data = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const marks = () => { try { return JSON.parse(localStorage.getItem('amn_sunnah') || '{}') || {}; } catch (e) { return {}; } };
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  async function render(el, lang) {
    if (!el) return;
    try { data = data || await (await fetch('/sunnah/data/labels.json?v=20261224')).json(); } catch (e) { el.hidden = true; return; }
    const d = new Date(), id = data.ids[Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5) % data.ids.length], s = S[lang] || S.en, on = marks()[id] === day();
    el.innerHTML = '<h2>' + esc(s[0]) + '</h2><p class="sn-l">' + esc((data.l[lang] || data.l.en)[id]) + '</p><div class="row2"><button type="button" class="tbtn sm' + (on ? '' : ' gold') + '" aria-pressed="' + on + '">' + esc(on ? s[2] : s[1]) + '</button><a class="tbtn sm" href="/sunnah/#s' + id + '">' + esc(s[3]) + '</a></div>';
    el.hidden = false;
    el.querySelector('button').onclick = () => { const m = marks(); if (m[id] === day()) delete m[id]; else m[id] = day(); try { localStorage.setItem('amn_sunnah', JSON.stringify(m)); } catch (e) {} render(el, lang); };
  }
  window.AMN_SUNNAH_DAY = { render };
})();
