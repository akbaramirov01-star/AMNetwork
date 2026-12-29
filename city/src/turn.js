const W = {
  en: ['Turn your phone sideways', 'You see more of the road and your thumbs reach every button. If the picture does not turn, switch off the rotation lock.', 'Turn the picture', 'Play upright'],
  ru: ['Поверните телефон набок', 'Так видно больше дороги и удобнее нажимать кнопки. Если картинка не повернулась, выключите блокировку поворота экрана.', 'Повернуть экран', 'Играть так'],
  tj: ['Телефонро паҳлу гардонед', 'Ҳамин тавр роҳ бештар намоён мешавад ва тугмаҳо қулайтаранд. Агар тасвир нагардад, қулфи гардиши экранро хомӯш кунед.', 'Экранро гардондан', 'Ҳамин тавр бозӣ кардан'],
  ar: ['أدر هاتفك بالعرض', 'سترى الطريق أوسع وتصل إلى الأزرار بسهولة. إذا لم تدر الصورة فأوقف قفل دوران الشاشة.', 'تدوير الشاشة', 'العب هكذا'],
  tr: ['Telefonu yan çevirin', 'Yolu daha geniş görür, düğmelere daha rahat basarsınız. Görüntü dönmezse ekran döndürme kilidini kapatın.', 'Ekranı çevir', 'Böyle oyna'],
  id: ['Miringkan ponsel Anda', 'Jalan terlihat lebih luas dan tombol lebih mudah dijangkau. Jika gambar tidak berputar, matikan kunci rotasi layar.', 'Putar layar', 'Main seperti ini'],
  ms: ['Pusingkan telefon anda ke sisi', 'Jalan kelihatan lebih luas dan butang lebih mudah dicapai. Jika gambar tidak berpusing, matikan kunci putaran skrin.', 'Pusingkan skrin', 'Main begini'],
  zh: ['请将手机横过来', '这样能看到更宽的道路，按键也更顺手。如果画面没有旋转，请关闭屏幕方向锁定。', '旋转画面', '竖屏继续玩'],
  fr: ['Tournez votre téléphone', 'Vous voyez mieux la route et les boutons tombent sous les pouces. Si l’image ne tourne pas, désactivez le verrouillage de la rotation.', 'Tourner l’écran', 'Jouer ainsi'],
  de: ['Dreh dein Handy quer', 'So siehst du mehr von der Straße und erreichst alle Tasten. Dreht sich das Bild nicht, schalte die Ausrichtungssperre aus.', 'Bild drehen', 'So weiterspielen']
};

let owned = false, locked = false, upright = false;
export async function leaveWide(doc = document, orientation = globalThis.screen?.orientation) {
  if (locked) { locked = false; try { orientation.unlock(); } catch {} }
  if (!owned) return;
  owned = false;
  if (doc.fullscreenElement === doc.documentElement) {
    try { await doc.exitFullscreen(); } catch {}
  }
}

// Only an explicit tap may request fullscreen. Never close a fullscreen
// session opened by the host, or opt into portrait after a failed lock.
export async function requestWide(doc, orientation) {
  try {
    if (!doc.fullscreenElement) {
      await doc.documentElement.requestFullscreen({ navigationUI: 'hide' });
      owned = true;
    }
    await orientation.lock('landscape');
    locked = true;
    return true;
  } catch {
    await leaveWide(doc, orientation);
    return false;
  }
}

export function offerWide(lang, start) {
  const portrait = matchMedia('(orientation:portrait)');
  if (upright || !portrait.matches || !matchMedia('(pointer:coarse) and (max-width:600px)').matches) return start();
  const el = document.createElement('dialog'), w = W[lang] || W.en;
  el.id = 'turn';
  el.setAttribute('aria-labelledby', 'turnHeading');
  el.innerHTML = '<h2 id="turnHeading"></h2><p></p><button class="b gold"></button><button class="b"></button>';
  const [auto, stay] = el.querySelectorAll('button');
  el.querySelector('h2').textContent = w[0];
  el.querySelector('p').textContent = w[1];
  auto.textContent = w[2]; stay.textContent = w[3];
  auto.hidden = !(document.fullscreenEnabled && screen.orientation?.lock);
  let busy = false;
  function close() {
    portrait.removeEventListener('change', rotated);
    el.close(); el.remove();
  }
  function rotated() {
    if (!busy && el.open && !portrait.matches) { close(); start(); }
  }
  auto.onclick = async () => {
    busy = true; auto.disabled = stay.disabled = true;
    const ok = await requestWide(document, screen.orientation);
    if (!el.open) { await leaveWide(); return; }
    busy = false; auto.disabled = stay.disabled = false;
    if (!ok) auto.hidden = true;
    rotated();
  };
  stay.onclick = () => { upright = true; close(); start(); };
  el.oncancel = () => { close(); leaveWide(); };
  portrait.addEventListener('change', rotated);
  document.body.append(el); el.showModal();
}
