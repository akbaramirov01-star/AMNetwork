// A whole town in the life mode: its districts and places, one map of everything, long ways, the change of the window under the hero.
// All places the game knows (this.pl) stay in metres of the window under the feet; the town itself counts from its first middle.
import { A } from './asset.js';
import { drawMap } from './street.js';
import { within } from './osm.js';
const { min, max, abs, round, hypot, floor, PI } = Math, $ = i => document.getElementById(i), BOX = { dushanbe: [-7250, 5250, -6750, 9250] };
export const townUI = {
  async townIn() {
    const S = this.st; this.tw = this.twc = null; if (!S?.town0) return; try { const [p, r] = await Promise.all(['p.json', 'r.json'].map(f => fetch(A('data/t/' + S.id + '/' + f)).then(q => q.json()))), un = a => { const o = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x, z]); } return o; }; if (this.st !== S) return; p.d.forEach(d => { d.o = un(d.o); }); p.m = p.m.map(([n, o]) => [n, un(o)]); this.tw = { ...p, r, box: BOX[S.id] }; } catch (e) { console.warn(e); return; }
    S.bazaars = []; this.shops0();
    // the real airport, not a road out of the first quarter
    const c = S.c0, a = this.tw.p.find(q => q.k === 'airport'); if (a && this.pl.air) this.pl.air = { x: a.x - c[0], z: a.z - c[1], a: 0, n: -1, b: [a.x - c[0], a.z - c[1]] };
    // the mosque of this life is the real one nearest to the home
    const h = this.pl.home, q = (this.tw.q || []).map(q => [q, hypot(q[0] - c[0] - h.x, q[1] - c[1] - h.z)]).sort((a, b) => a[1] - b[1])[0]?.[0]; if (q && this.pl.mosque) { const x = q[0] - c[0], z = q[1] - c[1]; this.pl.mosque = { x, z, a: 0, n: -1, b: [x, z] }; }
    this.doorsIn(); this.drawTown();
  },
  // where a market is heard: the markets of the town inside the window
  shops0() { const S = this.st, [x, z] = S.c0; S.bazaars = (this.tw?.p || []).filter(p => p.i === 'coin' && p.k !== 'sadbarg').map(p => [p.x - x, p.z - z, p.k === 'korvon' ? 120 : 45]).filter(b => abs(b[0]) < 1500 && abs(b[1]) < 1500); },
  tn(o) { return o[this.lang() === 'tj' ? 'tg' : this.lang()] || o.en; },
  // the district and the microdistrict at a place of the town
  part(X, Z) { const T = this.tw; if (!T) return ''; const d = T.d.find(d => within(d.o, X, Z)), m = T.m.find(m => within(m[1], X, Z)); return [d && this.t('tw_dist', { n: this.tn(d.n) }), m && this.t('tw_mic', { n: m[0] })].filter(Boolean).join(' · '); },
  dist(d) { return d < 950 ? this.t('go_m', { n: this.num(round(d / 10) * 10) }) : this.t('tw_km', { n: this.num(round(d / 100) / 10) }); },
  // 10 metres a point: ground from the picture of the land, streets, borders of the districts
  drawTown() {
    const { box: [x0, x1, z0, z1], r, d } = this.tw, S = this.st, K = .1, c = this.twc = document.createElement('canvas'), W = c.width = round((x1 - x0) * K), H = c.height = round((z1 - z0) * K), g = c.getContext('2d'); g.fillStyle = '#1b3026'; g.fillRect(0, 0, W, H); const X = x => (x - x0) * K, Y = z => (z - z0) * K; if (S.wd?.im) { const q = document.createElement('canvas'), N = 480; q.width = q.height = N; const h = q.getContext('2d', { willReadFrequently: true }), R = S.wd.R; h.drawImage(S.wd.im, 0, 0, N, N); const I = h.getImageData(0, 0, N, N), D = I.data; for (let i = 0; i < D.length; i += 4) { const a = D[i], b = D[i + 1], w = D[i + 2]; const q = w > 100 ? [44, 111, 134] : b > 150 ? [47, 92, 60] : a > 60 ? [40, 62, 51] : [30, 52, 41]; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; } h.putImageData(I, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(q, X(-R), Y(-R), 2 * R * K, 2 * R * K); }
    g.lineCap = g.lineJoin = 'round'; for (const k of [5, 4, 3, 2, 1, 0]) { g.beginPath(); for (const w of r.r) { if (w[0] !== k) continue; let x = 0, z = 0; for (let i = 3; i < w.length; i += 2) { x += w[i]; z += w[i + 1]; i === 3 ? g.moveTo(X(x), Y(z)) : g.lineTo(X(x), Y(z)); } } g.strokeStyle = ['#e9c46a', '#d9b765', '#b8a272', '#8f8f78', '#6d7a6c', '#55685c'][k]; g.lineWidth = [3.4, 2.8, 2.2, 1.7, 1.1, .8][k]; g.stroke(); }
    g.setLineDash([7, 6]); g.strokeStyle = 'rgba(243,220,151,.55)'; g.lineWidth = 1.6; for (const q of d) { g.beginPath(); q.o.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath(); g.stroke(); } g.setLineDash([]);
  },
  // the ground under the hero has changed
  shift(dx, dz) {
    const S = this.st; for (const k in this.pl) { const e = this.pl[k]; e.x -= dx; e.z -= dz; e.d = null; if (e.b) e.b = [e.b[0] - dx, e.b[1] - dz]; } if (this.job) { this.job.x -= dx; this.job.z -= dz; } if (Array.isArray(this.tx?.k)) { this.tx.k[0] -= dx; this.tx.k[1] -= dz; } if (this.mk) { this.mk.from[0] -= dx; this.mk.from[1] -= dz; if (this.mk.at) { this.mk.at[0] -= dx; this.mk.at[1] -= dz; } this.mk.b = -1; } this.map = S.mapc; this.k = 550 / S.d.r; this.put1(); this.doorsIn(); this.shops0(); this.phone?.shift?.(dx, dz);
  },
  // things the player put into the city are kept in metres of the town
  put1() { const S = this.st, [x, z] = S.c0, R = S.d.r; S.mon = (this.s.w0 || 0) + this.s.m; S.setProps(this.stuff.map(p => [p[0], p[1] - x, p[2] - z, p[3], p[4]]).filter(p => abs(p[1]) < R && abs(p[2]) < R)); },
  // a sight keeps its number of the first quarter; in other quarters its place is its name
  sightId(q, i) { const S = this.st, [x, z] = S.c0; if (!x && !z) return i; const X = q[1] + x, Z = q[2] + z, j = S.d0.p.findIndex(p => p[4] && abs(p[1] - X) < 4 && abs(p[2] - Z) < 4); return j >= 0 ? j : 1e6 + (floor(X / 8) + 1200) * 4000 + floor(Z / 8) + 1200; },
  // behind a curtain straight to the goal
  async skip() {
    const S = this.st, t = S.tour; if (!t || this.hopping) return; this.hopping = 1; const [X, Z] = t.goal, done = t.done, c = $('cover'); c.innerHTML = this.poster(this.s.city) + '<div><h2>' + this.T('tw_way') + '</h2><p>' + this.esc(this.part(X, Z) || this.cityName(this.s.city)) + '</p><i><u id="lBar"></u></i><small>© OpenStreetMap contributors</small></div>'; c.querySelector('picture img')?.classList.add('on'); c.hidden = false; c.classList.remove('out'); S.tour = S.want = S.path = null; try { await new Promise(r => setTimeout(r, 60)); await S.jumpTo(X, Z, v => this.bar(v)); if (this.st !== S) return; S.go(X - S.c0[0], Z - S.c0[1], done); this.jump(); } catch (e) { console.warn(e); } finally { this.hopping = 0; c.classList.add('out'); setTimeout(() => { c.hidden = true; }, 700); this.asig = ''; this.hud(); }
  },
  // the second page of the map: the whole town
  townPage(how) {
    const S = this.st, T = this.tw, [cx, cz] = S.c0, X = S.p.x + cx, Z = S.p.z + cz, [x0, x1, z0, z1] = T.box, ic = { home: 'home', hall: 'hall', know: 'know', tree: 'tree', coin: 'coin', go: 'go', plane: 'plane', moon: 'moon', park: 'tree' }, D = q => hypot(q.x - X, q.z - Z), body = '<div class="bigmap town"><canvas id="lBig" width="' + this.twc.width + '" height="' + this.twc.height + '"></canvas></div><p class="mut">' + this.T('tw_tap') + '</p>' + T.d.map(d => ({ d, l: T.p.filter(p => p.d === d.k).sort((a, b) => D(a) - D(b)) })).sort((a, b) => D(a.l[0] || { x: 9e5, z: 0 }) - D(b.l[0] || { x: 9e5, z: 0 })).map(({ d, l }) => '<h3>' + this.T('tw_dist', { n: this.tn(d.n) }) + '</h3><div class="pls">' + l.map(p => '<button data-w="' + p.k + '">' + this.svg(ic[p.i] || 'go', 24) + '<span><b>' + this.esc(this.tn(p.n)) + '</b><small>' + this.esc(this.dist(D(p))) + '</small></span></button>').join('') + '</div>').join('');
    const wire = () => {
      const c = $('lBig'), g = c.getContext('2d'), px = (x, z) => [(x - x0) * .1, (z - z0) * .1]; g.drawImage(this.twc, 0, 0); const F = max(18, round(c.width / max(280, c.clientWidth || 600) * 12)); g.textAlign = 'center'; g.lineJoin = 'round'; for (const d of T.d) { const m = d.o.reduce((s, p) => [s[0] + p[0] / d.o.length, s[1] + p[1] / d.o.length], [0, 0]), [a, b] = px(...m); g.font = '700 ' + round(F * 1.15) + 'px "DM Sans",sans-serif'; g.strokeStyle = 'rgba(8,20,13,.85)'; g.lineWidth = 6; g.fillStyle = 'rgba(243,220,151,.9)'; g.strokeText(this.tn(d.n), a, b); g.fillText(this.tn(d.n), a, b); }
      const lab = []; g.font = '600 ' + F + 'px "DM Sans",sans-serif'; for (const p of [...T.p, { x: this.pl.home.x + cx, z: this.pl.home.z + cz, n: null }]) { const [a, b] = px(p.x, p.z); g.fillStyle = p.n ? '#f3dc97' : '#ff7a4a'; g.strokeStyle = '#0b1a12'; g.lineWidth = 4; g.beginPath(); g.arc(a, b, F * .42, 0, 7); g.stroke(); g.fill(); const s = p.n ? this.tn(p.n) : this.t('pl_home'), w = g.measureText(s).width; if (lab.some(q => abs(q[0] - a) < (q[2] + w) / 2 && abs(q[1] - b) < F * 1.15)) continue; lab.push([a, b, w]); g.strokeText(s, a, b - F * .75); g.fillStyle = '#fff'; g.fillText(s, a, b - F * .75); }
      const [a, b] = px(X, Z); g.save(); g.translate(a, b); g.rotate(PI - S.p.a); g.fillStyle = '#fff'; g.strokeStyle = '#0b1a12'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -F); g.lineTo(F * .7, F * .7); g.lineTo(0, F * .3); g.lineTo(-F * .7, F * .7); g.closePath(); g.stroke(); g.fill(); g.restore();
      const to = (x, z) => this.trip([x - S.c0[0], z - S.c0[1]]); c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * (x1 - x0) + x0, z = (e.clientY - r.top) / r.height * (z1 - z0) + z0; let q = null, bd = 210; for (const p of T.p) { const d = hypot(p.x - x, p.z - z); if (d < bd) { bd = d; q = p; } } q ? to(q.x, q.z) : to(x, z); }; $('dlg').querySelectorAll('.pls [data-w]').forEach(b => { b.onclick = () => { const p = T.p.find(q => q.k === b.dataset.w); to(p.x, p.z); }; });
    }; return [body, wire];
  }
};
