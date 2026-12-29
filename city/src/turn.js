// The game is made for a telephone held sideways. While one plays upright, a card asks to turn it.
// Android can turn the picture itself (full screen), an iPhone cannot be turned by a page: there the hand does it.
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
export class Turn {
  constructor(lang) {
    const e = this.el = document.createElement('div'); this.lang = lang; e.id = 'turn'; e.setAttribute('role', 'dialog');
    matchMedia('(orientation:portrait)').addEventListener?.('change', () => this.text());
    try { e.hidden = sessionStorage.getItem('amn_city_tall') === '1'; } catch { /* private window */ }
    document.getElementById('lhud').after(e); this.text();
  }
  text() {
    const w = W[this.lang()] || W.en, can = !!(document.fullscreenEnabled && screen.orientation?.lock);
    this.el.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="14" y="5" width="20" height="38" rx="4.5"/><path d="M21 38.5h6"/></svg><b>' + w[0] + '</b><p>' + w[1] + '</p>' + (can ? '<button class="b gold" data-a="1">' + w[2] + '</button>' : '') + '<button class="b" data-a="0">' + w[3] + '</button>';
    this.el.querySelectorAll('button').forEach(b => { b.onclick = () => b.dataset.a === '1' ? this.lock() : this.skip(); });
  }
  skip() { this.el.hidden = true; try { sessionStorage.setItem('amn_city_tall', '1'); } catch { /* private window */ } }
  async lock() { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { this.skip(); } }
}
