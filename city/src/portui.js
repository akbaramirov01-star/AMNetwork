// Between the city and its airport when they lie far apart: a short curtain, then the square before the terminal, and back again the same way.
import { hasPort, portData } from './ports.js';
const { PI, abs } = Math, $ = i => document.getElementById(i), soon = () => new Promise(r => setTimeout(r, 0));
export const portUI = {
  // the hero stands before a terminal that is a window of its own
  get atPort() { return !!this.st?.d?.port; },
  outP(k) { const S = this.st, e = Array.isArray(k) ? { x: k[0], z: k[1] } : this.pl[k]; return !!(S?.d?.port && e && Math.max(abs(e.x), abs(e.z)) > S.d.r - 8); },
  async veil(title, small, job) { const c = $('cover'), up = c.hidden; if (up) { c.innerHTML = this.poster(this.s.city) + '<div><h2>' + this.esc(title) + '</h2><p>' + this.esc(small) + '</p><i><u id="lBar"></u></i><small>© OpenStreetMap contributors</small></div>'; c.querySelector('picture img')?.classList.add('on'); c.hidden = false; c.classList.remove('out'); } try { await new Promise(r => setTimeout(r, 60)); await job(); } finally { if (up) { c.classList.add('out'); setTimeout(() => { c.hidden = true; }, 700); } } },
  async window1(d, real, c) { const S = this.st; while (S.growing) await soon(); S.growing = [9e3, 9e3]; let t = performance.now(); try { S.go0?.(); S.path = S.to = S.tour = S.want = null; const N = await S.stand(d, real, c, async q => { this.bar(q); if (performance.now() - t > 40) { await soon(); t = performance.now(); } }); if (this.st !== S || S.gone) return false; const q = S.take(N); S.onTake?.(q[0], q[1]); } finally { S.growing = null; } return true; },
  spot(x, z, a) { const S = this.st, P = S.p; if (S.ride) S.mount(0); [P.x, P.z] = S.push(x, z, .5); P.a = a; P.v = P.y = 0; P.air = 0; S.c.x = S.c.z = undefined; S.c.a = S.c.ta = a + PI; S.time = 0; S.sh = 0; S.tn = 0; S.envAt = 99; S.post?.cut(); for (const q of [...S.ppl, ...S.cars]) q.dead = 1; for (const q of S.ppl) q.f.g.position.y = -50; this.asig = ''; },
  // to the square; out: the traveller has just come out of the terminal, else he comes from the city and stands a few steps away
  async toPort(out) {
    const S = this.st, s = this.s; if (!S || this.porting) return false; this.porting = 1; let ok = false; try { await this.veil(this.airName(s.city).replace(/ \(\w+\)$/, ''), this.t('tw_way'), async () => {
      if (S.town0) { const a = this.pl.air; if (!a) return; await S.jumpTo(a.x + S.c0[0], a.z + S.c0[1], v => this.bar(v)); } else { const d = await portData(s.city), E = this.pl.air; if (!S.d.port) this.edge = { x: E.x, z: E.z, a: E.a, d: E.d }; if (!d.port || !await this.window1(d, null, d.c)) return; } ok = this.atDoor(out) && this.st === S; }); } catch (e) { console.warn(e); } this.porting = 0;
    if (this.st===S && this.on) { if (ok) this.save(); else this.toast(this.t('lf_nomap'),'bad'); this.hud(); }
    return ok;
  },
  // from the square back into the city, straight to the goal
  async fromPort(k, fare = 0) {
    let arrived=false;
    const S = this.st; if (!S || this.porting) return; this.porting = 1; const g = Array.isArray(k) ? [k[0] + S.c0[0], k[1] + S.c0[1]] : null; try { await this.veil(this.cityName(this.s.city), this.t('tw_way'), async () => { if (!await this.window1(S.d0, S.real0, [0, 0])) return; if (this.lazy) { this.lazy = 0; this.places(); } else if (this.edge) Object.assign(this.pl.air, this.edge, { b: null, d: null }); const e = g ? { x: g[0], z: g[1], a: 0 } : this.pl[k], n = S.net.near(e.x, e.z), x = g ? S.net.x[n] : e.x, z = g ? S.net.z[n] : e.z; this.spot(x, z, e.a || 0);
      arrived=true;
    }); } catch (e) { console.warn(e); }
    this.porting=0;
    if (this.st!==S || !this.on) return;
    // Save the destination and debit together. A failed transfer can be retried.
    if (arrived && fare>0) {
      this.s.money=Math.max(0,this.s.money-fare);
      this.toast(this.t('tx_paid',{n:this.num(fare)}));
    } else if (!arrived) this.toast(this.t('lf_nomap'),'bad');
    this.save(); this.goal = null; S.beam(null); this.hud(); this.next?.();
  },
  // the city has a square of its own before a far terminal; towns made of many squares (Dushanbe) do not need one
  farCity(id) { return hasPort(id) && id !== 'dushanbe'; },
  // before the door: out of the terminal, or a few steps aside for whoever comes from the city
  atDoor(out) { const S = this.st, D = S.port?.door; if (!D) return false; Object.assign(this.pl.air ||= {}, { x: D.x, z: D.z, a: D.a, n: -1, b: null, d: S.doors.own('air', D.x, D.z), far: 0 }); const k = 5.2, w = out ? 0 : 9; this.spot(D.mx + D.nx * k + D.nz * w, D.mz + D.nz * k - D.nx * w, out ? D.a + PI : Math.atan2(-D.nx * k - D.nz * w, -D.nz * k + D.nx * w)); if (S.own) S.valet?.(); return true; },
  // after a landing only the square is built. The places of the city are known by name and by their distance; where exactly they stand is found when the hero goes there
  places1() { const S = this.st, [cx, cz] = S.c0; this.lazy = 1; this.pl = {}; ['home', 'school', 'kinder', 'mosque', 'market', 'uni', 'clinic', 'bank', 'hall', 'work', 'zakat', 'gym', 'pool', 'park'].forEach(k => { this.pl[k] = { x: -cx, z: -cz, a: 0, n: -1, b: null }; }); this.pl.air = { x: 0, z: 0, a: 0, n: -1, b: null }; },
  farPort() { return hasPort(this.s?.city) && !this.st?.town0 && !this.atPort; },
};
