// The bookcase at home: which books stand in it, which pages were really read, how a sheet of paper bends when it is turned.
// Pure numbers without a picture, tested by tests/city-deeds.test.cjs. The texts are in data/books/<language>.json and are fetched only when a home is opened.
const { min, max, sin, cos, PI, abs } = Math;
export const soft = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
// genres in the order of the shelves; the last three are pages of the site and are never written by us
export const GENRES = ['biz', 'sci', 'sto', 'nat', 'kid', 'quran', 'hadith', 'names'];
export const SITE = { quran: '/quran/', hadith: '/hadith/', names: '/names/' };
// id: [genre, cloth of the cover, second colour, colour of the foil, drawing on the cover, thickness and height of the real book in metres]
export const BOOKS = {
  biz1: ['biz', '#17384f', '#0e2535', '#e3c06c', 'scale', .026, .222], biz2: ['biz', '#2f5a3c', '#1d3b27', '#e6cd86', 'jar', .021, .212],
  sci1: ['sci', '#5a2230', '#3b1620', '#e8c876', 'astro', .031, .23], sci2: ['sci', '#28406f', '#1a2b4d', '#dfe4ec', 'lens', .024, .218],
  sto1: ['sto', '#8a4a22', '#5e3015', '#f0d79a', 'purse', .023, .208], sto2: ['sto', '#b9793a', '#86531f', '#fbeabf', 'fruit', .022, .214],
  nat1: ['nat', '#3f5d2a', '#28401a', '#e9d9a0', 'tree', .025, .224], nat2: ['nat', '#1f6a68', '#134746', '#f0dfa6', 'heart', .02, .21],
  kid1: ['kid', '#c4552f', '#96391b', '#ffe7a8', 'lamp', .017, .206], kid2: ['kid', '#2f7fb5', '#1c5c8a', '#fff0b8', 'sky', .016, .202],
};
export const SACRED = { quran: ['#0f4636', '#0a2f25', '#e6c768', 'star', .034, .225], hadith: ['#4a1f2c', '#30131c', '#e2c272', 'star', .032, .22], names: ['#1c3158', '#12213d', '#e6cb7e', 'star', .024, .214] };
export const lookOf = id => SACRED[id] || BOOKS[id]?.slice(1);
export const booksOf = g => Object.keys(BOOKS).filter(k => BOOKS[k][0] === g);
// the youngest find their own books first
export const shelves = age => { const G = GENRES.filter(g => !SITE[g]); return age < 13 ? ['kid', ...G.filter(g => g !== 'kid')] : G; };
// which pages a mark in the save may name: a changed save cannot invent books
export const cleanMarks = o => { const r = {}; if (o && typeof o === 'object') for (const k in o) if (BOOKS[k] && o[k] > 0) r[k] = min(9, Math.floor(+o[k]) || 0); return r; };

// ——— how much was really read: a page counts when it has lain open for a few seconds, one page after the other (two of an open book too)
export const SECONDS = 4;
export class Meter {
  constructor(n, need = SECONDS) { this.n = n; this.need = need; this.t = new Array(n).fill(0); }
  // dt: seconds, open: the numbers of the pages that lie before the eyes
  look(dt, open) { for (const i of open) if (i >= 0 && i < this.n && this.t[i] < this.need) { this.t[i] = min(this.need, this.t[i] + dt); if (this.t[i] >= this.need - 1e-6) { this.t[i] = this.need; return i; } return -1; } return -1; }
  done(i) { return this.t[i] >= this.need; }
  get read() { return this.t.filter(t => t >= this.need).length; }
  get share() { return this.n ? this.read / this.n : 0; }
}

// ——— a sheet. Paper does not stretch: its cross section is a line of a fixed length whose direction changes from place to place.
// s: 0 at the spine to 1 at the edge. rest(s): the direction of the open right side in radians, 0 is to the right: up out of the fold, then flat, the edge a little lower
export const rest = (s, k = 1) => 1.25 * k * Math.exp(-s / .07) - .1 * k * soft((s - .25) / .75);
// the direction at s while the page is turned, u: 0 on the right, 1 on the left (span: the angle between the two open sides). The edge is taken by the hand and goes ahead, the fold follows, and the sheet never dips into the pages below; k0, k1: how thick the two sides are; z: -1 lower corner … 1 upper corner
export function bend(s, u, k0 = 1, k1 = 1, z = 0, span = PI) {
  const lead = .34 + .1 * z, e = soft((u * (1 + lead) - lead * (1 - s) ** 1.4)), a = rest(s, k0), b = span - rest(s, k1); return max(a, min(b, a + (b - a) * e + sin(PI * u) * .3 * (s - .45) * (1 - u * 1.3)));
}
// the points of the cross section: n + 1 pairs [x, y], x to the right, y up out of the book; w: width of the page
export function sheet(u, n = 16, w = 1, k0 = 1, k1 = 1, z = 0, out = [], span = PI) { let x = 0, y = 0; out[0] = x; out[1] = y; for (let i = 1; i <= n; i++) { const a = bend((i - .5) / n, u, k0, k1, z, span); x += cos(a) * w / n; y += sin(a) * w / n; out[i * 2] = x; out[i * 2 + 1] = y; } return out; }
// how the light falls on a piece of paper that is turned by the angle a: 1 flat, darker when it stands against the light from the upper left
export const glow = a => { const n = [-sin(a), cos(a)], l = max(0, n[0] * -.35 + n[1] * .94), b = max(0, n[0] * .35 - n[1] * .94); return .62 + .38 * max(l, b * .86); };
export { abs };
