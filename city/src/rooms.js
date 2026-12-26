// The public rooms of a life: mosque(life, o), later the clinic, the market, sport, school and work. What happens there is told here,
// how they look is built in in_*.js. Every function gives back a small object: what the person has done, {} when nothing. Money is not touched.
import * as THREE from 'three';
import { visit, years, portrait } from './visit.js';
import { PRAYER, length } from './pray.js';
const { PI, hypot, sin, max, min } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = u => u * u * (3 - 2 * u);
// ——— the mosque. o.now: a prayer in the congregation begins now, o.name: its name on the screen, o.friday: the Friday prayer with the sermon.
// { read: true }: sat down with the Quran (whoever called opens the page of the Quran), { prayed: true, friday }: prayed with the others.
// Worship is never counted: no points, no sound, nobody recites; people are seen from behind and from far.
export const mosque = (life, o = {}) => {
  const f = life.s.sex === 'f', m = life.body(), t = (k, v) => life.t(k, v), kind = f || /gulf|batik/.test(m) ? 'socks' : /boy12/.test(m) ? 'shirt' : 'cap', friday = !!(o.now && o.friday);
  return visit(life, 'mosque', { title: t('pl_mosque'), small: o.now ? o.name : '', wear: { wear: kind, cols: [0xe9e6dc, 0, 0xf4f1e8] }, room: { now: o.now, friday } }, async v => {
    const { P, room: R, ui, me, b, out } = v, D = P.door, Z = P.D / 2, host = v.by('host'), G = R.crowd, name = small => ui.title('mosque', o.now && !out.prayed && o.name || t('pl_mosque'), small || '');
    // the shoes: off and on the shelf, or back on the feet
    const sole = V(P.off.x, 0, P.off.z + .4), slot = V(...R.slot), shoes = async on => { await v.walk(P.off); const S = R.shoes, foot = b.cols.value[2]; if (on) { b.take(slot.clone(), 1.1); await v.wait(.45); await v.tween(.6, u => S.position.lerpVectors(slot, sole, ease(u)).setY(slot.y * (1 - ease(u)) + sin(PI * u) * .12)); } await v.tween(.45, u => { b.low = .95 * ease(u); }); S.position.copy(sole); S.visible = !on; foot.set(.32, .33, .36, on ? 0 : 1); await v.wait(.35); await v.tween(.45, u => { b.low = .95 * (1 - ease(u)); }); if (!on) { b.take(slot.clone(), 1.2); await v.tween(.6, u => S.position.lerpVectors(sole, slot, ease(u)).setY(slot.y * ease(u) + sin(PI * u) * .14)); S.position.copy(slot); await v.wait(.3); } };
    name(t('rm_shoes')); await v.enter(q => ({ p: [D.x - 3.3 + q * .1, 1.62, Z - 4.7 + q * .05], a: [D.x - .3 + (me.x - D.x) * .5, 1.15, Z - .7 + (me.z - Z) * .3], v: 46 })); await shoes(false); v.shot(null); me.a = PI; v.over(PI - .2, portrait() ? .2 : .13, 3.6); await v.walk(P.hall); me.a = PI;
    v.say(b, 'in_salam', 2.4); b.hello(1.8, 0, 1); await v.wait(1.3); host?.hello(2, 0, 1); v.say(host, 'rm_m1', 3.6); name(o.now ? t('rm_quiet') : t('in_tip')); setTimeout(() => ui.e && !v.busy && name(), 9000); if (o.now) setTimeout(() => ui.e && !v.busy && !out.prayed && !v.going && v.say(host, 'rm_m3', 4), 4200);
    // reading: a Quran from the shelf, a quiet place, then the page of the Quran opens
    const S0 = P.seats[P.me], read = () => v.act(async () => { ui.title('book', t('rm_quran')); if (R.on) await v.stand(); await v.walk(P.take); b.take(V(P.shelf.x + .1, 1.28, P.shelf.z), 1.5); await v.wait(.75); R.carry(b); await v.wait(.6); v.shot(q => ({ p: [S0.x + 2.15 - q * .05, 1.12, S0.z + .7 - q * .04], a: [S0.x - .05, .6, S0.z - .3], v: portrait() ? 50 : 42 })); await v.sit(P.me); R.lay(); b.look = V(S0.x, .1, S0.z - .55); await v.wait(3); out.read = true; }, true);
    const pray = () => v.act(async () => {
      if (R.on) await v.stand(); ui.title('mosque', o.name || '', t('rm_quiet')); await ui.dark(o.name || '', t('rm_quiet')); const M = R.mine, far = M.z + (f ? 4 : 4.6) + (portrait() ? 1.3 : 0), up = portrait() ? .25 : 0; G.join(host, R.next, .5); G.with(b, M); v.put(M.x, M.z, PI); R.hold = () => {}; R.book.visible = false;
      // the camera stays behind the rows and moves slowly to the side; in the hall of the women it looks up to the ornaments while they bow
      let lift = 0; const film = (x0, x1, T, y = 2.05, z = 0) => v.shot(q => { const u = ease(min(1, q / T)), x = x0 + (x1 - x0) * u; lift += ((f ? min(1, G.low()) : G.low() > 1 ? .3 : 0) - lift) * .035; const e = ease(max(0, min(1, lift))); return { p: [x, y + up, far + z - e * .5], a: [x * .3, (portrait() ? 1.45 : 1.15) + e * 2.5, M.z - 4.2], v: 46 }; });
      if (friday && P.minbar) { G.sermon(true); v.shot(q => ({ p: [-2.5 + q * .09, 1.75 + up, far + 1.1], a: [P.minbar.x * .62, 1.55, -Z], v: portrait() ? 40 : 42 })); ui.light(); await v.wait(6.2); await ui.dark(o.name || '', t('rm_quiet')); G.sermon(false); }
      film(f ? 1.6 : 2.9, f ? 1 : 2.1, 5); R.frame(.001); ui.light(); await v.wait(.7); G.up(); await v.wait(4); const L = friday ? PRAYER.friday : PRAYER.first; G.pray(L); film(f ? 1 : 2.1, f ? -.8 : -1.7, length(L)); await v.wait(length(L) - .05);
      if (!friday) { film(f ? -1.5 : -2.6, f ? -.9 : -1.9, 10, 1.85, -.35); G.pray(PRAYER.last, 'down'); await v.wait(length(PRAYER.last) + .5); } G.done(); out.prayed = true; out.friday = friday; await v.wait(1.2); await v.tween(1.5, u => G.rise(b, u, .02)); G.with(null); R.hold = null; me.a = PI; v.over(PI, undefined, 3.4); name(); v.say(host, 'rm_m6', 3);
    });
    const words = () => out.prayed ? ['rm_m6', 'rm_m5', 'rm_m2', 'rm_m4'] : o.now ? ['rm_m3', 'rm_m2', 'rm_m4'] : ['rm_m2', 'rm_m5', 'rm_m4']; ui.sign('read', 'book', t('rm_quran'), [P.shelf.x + .3, 2.25, P.shelf.z], read); if (o.now) ui.sign('pray', 'rows', o.name || t('rm_pray'), [R.mine.x, 1.95, R.mine.z], pray); R.seatAt = (x, z) => R.on || v.busy ? -1 : P.seats.findIndex((c, i) => (i === P.me || i > 3) && hypot(c.x - x, c.z - z) < .5);
    await v.stay(() => { if (out.prayed) ui.sign('pray'); return [...(o.now && !out.prayed ? [['rows', t('rm_pray'), pray]] : []), ['book', t('rm_read'), read], ...(R.on ? [['stand', t('in_stand'), () => R.stand()]] : host && v.near(host, 2.1) ? [['talk', t('rm_talk'), () => v.talk(host, words())]] : []), ['door', t('in_out'), () => ui.leave()]]; });
    if (!out.read) await v.exit(async () => { v.shot(q => ({ p: [D.x - 3.2, 1.65, Z - 4.6 + q * .04], a: [D.x - 1.2, 1.1, Z - .6], v: 48 })); await shoes(true); });
  });
};
export { years };
