// Twelve people who live in every quarter: they have a name and a place, grow older with the family, and know what the hero did.
// And the words of all people of the street, sorted by who may say them. No faces, no worship, nobody is asked for anything.
import * as M from './memory.js';
import * as L from './life.js';
const { floor, random, hypot, min, sin, cos, PI } = Math;
// which voice speaks a phrase: one letter for each number of the group
export const SEX = { a: 'mfmfmfmf', b: 'mfmfmf', c: 'mfmfm', y: 'fmfm', e: 'mfmfmf', f: 'mfmfmfmf', g: 'mfmfm', h: 'fmfm', k: 'mfmfmfmf', o: 'mfmfm', z: 'mfmfmf', w: 'mfmf' };
// id: [place, sex, age at the start, side of the door, from, to, groups of phrases, four spellings of the name]
export const FOLK = {
  karim: ['market', 'm', 44, 1, 7, 20, 'fe', 'Karim', 'Карим', 'كريم', '卡里姆'], nadia: ['market', 'f', 38, -1, 7, 19, 'fg', 'Nadia', 'Надия', 'نادية', '纳迪娅'],
  salma: ['school', 'f', 41, 1, 7.5, 16, 'ey', 'Salma', 'Салма', 'سلمى', '萨尔玛'], samir: ['school', 'm', 10, -1, 12, 18, 'k', 'Samir', 'Самир', 'سمير', '萨米尔'],
  lina: ['park', 'f', 8, 1, 10, 18, 'k', 'Lina', 'Лина', 'لينا', '莉娜'], rashid: ['park', 'm', 71, -1, 9, 19, 'o', 'Rashid', 'Рашид', 'رشيد', '拉希德'],
  rahima: ['home', 'f', 68, 1, 9, 18, 'o', 'Rahima', 'Рахима', 'رحيمة', '拉希玛'], farid: ['home', 'm', 36, -1, 7, 21, 'ab', 'Farid', 'Фарид', 'فريد', '法里德'],
  layla: ['mosque', 'f', 33, 1, 9, 19, 'ab', 'Layla', 'Лайла', 'ليلى', '莱拉'], tariq: ['clinic', 'm', 47, 1, 8, 18, 'hc', 'Tariq', 'Тарик', 'طارق', '塔里克'],
  kamal: ['work', 'm', 52, -1, 8, 20, 'gb', 'Kamal', 'Камал', 'كمال', '卡迈勒'], samira: ['bank', 'f', 29, 1, 9, 18, 'eg', 'Samira', 'Самира', 'سميرة', '萨米拉'] };
export const nameOf = (id, l) => FOLK[id][7 + ({ ru: 1, tj: 1, ar: 2, zh: 3 }[l] || 0)];
// the age now: the start of the family is remembered, every month of its life is a month of theirs
export function ageOf(s, id) { const m = M.fresh(s); m.r0 ??= M.now(s); return FOLK[id][2] + (M.now(s) - m.r0) / 12; }
export const lookOf = (sex, y) => sex === 'm' ? y < 8 ? 'boy5' : y < 16 ? 'boy12' : y < 32 ? 'man20' : y < 60 ? 'man40' : 'man70' : y < 8 ? 'girl5' : y < 16 ? 'girl12' : y < 32 ? 'woman20' : y < 60 ? 'woman40' : 'woman70';
// what somebody tells who knows the hero: news of the last year first, then the old acquaintance
const NEWS = { tree: 'rs_tree', grad: 'rs_grad', wed: 'rs_wed', child: 'rs_child', own: 'rs_own', home: 'rs_home', trip: 'rs_trip' };
export function memoryLine(s, id) {
  const m = M.fresh(s), old = m.f.find(f => f[1] === 'met' && f[2] === id), told = new Set(m.f.filter(f => f[1].startsWith('t_') && f[2] === id).map(f => f[1] + f[0])); if (!old) return M.known(s, id) > 0 ? 'rs_par' : 'rs_new'; void told;
  for (const a of [...m.a].reverse()) if (a[2] === (s.gen || 0) && NEWS[a[1]] && M.now(s) - a[0] <= 14 && !m.f.some(f => f[1] === 't_' + a[1] && f[2] === id)) { M.note(s, 't_' + a[1], id); return NEWS[a[1]]; }
  return M.now(s) - old[0] >= 5 ? 'rs_long' : 'rs_day';
}
export const phrase = (groups, sex, said = []) => { const O = []; for (const g of groups) for (let i = 0; i < SEX[g].length; i++) if (SEX[g][i] === sex) O.push('tl_' + g + (i + 1)); const F = O.filter(k => !said.includes(k)); return (F.length ? F : O)[floor(random() * (F.length || O.length))]; };
export const folkUI = {
  // where a neighbour stands now, or nothing if he is at home; asked by the street a few times a second
  folkAt(id) { const q = FOLK[id], p = this.pl?.[q[0]], s = this.s; if (!p || !s || this.outP?.('home') && 0) return null; const y = ageOf(s, id); if (y > 86 || s.t < q[4] || s.t > q[5] || this.wx?.wet) return null; const a = p.a || 0, d = q[3] * (2.1 + (id.length % 3) * .35), x = p.x + cos(a) * d - sin(a) * .7, z = p.z - sin(a) * d - cos(a) * .7; return { x, z, h: a + PI - q[3] * .5, look: lookOf(q[1], y), k: y < 16 ? .92 + min(.08, y / 200) : 1 }; },
  // the words of a neighbour when one comes to him
  greets(q) { const id = q.res, s = this.s, k = memoryLine(s, id); M.note(s, 'met', id); this.line1(this.t(k, { n: nameOf(id, this.lang()) })); this.save(); },
  sexOf(q) { return /woman|girl|atlas|coatf|suitf|docf|engf/.test(q?.f?.who || '') ? 'f' : 'm'; },
  // groups that fit a passer-by here and now
  groupsOf(q) { const w = q.f?.who || '', P = this.st.p, near = k => { const e = this.pl?.[k]; return e && hypot(e.x - P.x, e.z - P.z) < 70; }; if (q.res) { const y = ageOf(this.s, q.res), g = FOLK[q.res][6]; return g === 'k' ? y < 15 ? 'k' : y < 60 ? 'ae' : 'o' : y > 62 ? 'o' : g; } if (/boy|girl/.test(w)) return 'k'; if (/70/.test(w)) return 'oa'; return (near('market') ? 'ff' : '') + (near('clinic') ? 'h' : '') + 'abeg' + (this.s.city === 'dushanbe' ? 'z' : ''); },
  // the driver of the taxi: a greeting, the belt, now and then a story, a good wish at the end
  cabTalk(dt) { const S = this.st, on = S?.ride === 3, c = this.cabT; if (!on) { if (c) { this.cabT = null; this.cabLine('t7'); } return; } if (!c) { this.cabT = { t: 1.2, n: 0, l: ['t1', 't2', 't3', ...['t4', 't5', 't6', 't9', 't8'].sort(() => random() - .5)] }; return; } if ((c.t -= dt) > 0 || c.n >= c.l.length) return; this.cabLine(c.l[c.n++]); c.t = c.n < 3 ? 6 : 22; },
  cabLine(k) { this.toast(this.t('tl_' + k)); this.snd?.say?.(this.lang(), k, { f: false, r: .97 }); }
};
void L; void sin;
