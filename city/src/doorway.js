// Signed road speed alone misses lateral slides and reverse.
export function parked(s) {
  return !s.en && !s.halt && !s.path && stationary(s);
}

export function stationary(s) {
  const o = s.own;
  return !!o && Math.abs(s.p.v) < .05 &&
    Math.abs(o.v) < .05 && Math.hypot(o.vx ?? 0, o.vz ?? 0) < .05 && Math.abs(o.w ?? 0) < .05;
}

// Automatic trips finish with the parking brake. Holding the foot
// brake at walking pace would put the automatic into reverse.
export function stoppingInput(o) {
  const hand = Math.abs(o.v) < .5 ? 1 : 0;
  return { gas: hand ? 0 : o.gear < 0 ? 1 : -1, turn: 0, hand };
}

// Check the driver's side in the same coordinates as Rider, including
// the open door, the sill and the space needed to stand behind it.
export function rentalRoom(s, p) {
  return room(s, { x:p[0], z:p[1], h:p[2] }, p);
}

export function room(s, o, self = o) {
  const cars = s.near8(o.x, o.z);
  for (const [u, v, radius] of [[1.52,-.5,.36],[1.66,-.34,.36],[1.25,.02,.3],[1.55,.27,.28],[1.94,.27,.24],[1.25,.55,.22]]) {
    const x = o.x + Math.cos(o.h)*u + Math.sin(o.h)*v;
    const z = o.z - Math.sin(o.h)*u + Math.cos(o.h)*v;
    if (s.push(x,z,radius)[2] || s.so.out(x,z,radius)[2] || s.wet(x,z) ||
        s.clear(o.x,o.z,x,z,true) < .999) return false;
    for (const q of cars) {
      if (q.r === self) continue;
      const dx = x-q.x, dz = z-q.z, c = Math.cos(q.h), a = Math.sin(q.h);
      if (Math.abs(dx*c-dz*a) < q.W/2+radius && Math.abs(dx*a+dz*c) < q.L/2+radius) return false;
    }
    if (s.ppl?.some(p => !p.dead && p.x != null && Math.hypot(x-p.x,z-p.z) < radius+.27)) return false;
  }
  return true;
}

export function doorMessage(lang) {
  return ({
    en:'Driver’s door blocked. Wait or park elsewhere, then try again.',
    ru:'Дверь водителя заблокирована. Подождите или переставьте машину и попробуйте снова.',
    tj:'Роҳи дари ронанда баста аст. Интизор шавед ё мошинро ба ҷои дигар гузоред ва боз кӯшиш кунед.',
    ar:'باب السائق محجوب. انتظر أو اركن في مكان آخر ثم حاول مجددًا.',
    tr:'Sürücü kapısı engelli. Bekleyin veya başka yere park edip tekrar deneyin.',
    id:'Pintu pengemudi terhalang. Tunggu atau parkir di tempat lain, lalu coba lagi.',
    ms:'Pintu pemandu terhalang. Tunggu atau parkir di tempat lain dan cuba lagi.',
    zh:'驾驶座车门被挡住了。请稍等或换个位置停车后重试。',
    fr:'Porte conducteur bloquée. Attendez ou garez-vous ailleurs puis réessayez.',
    de:'Fahrertür blockiert. Warte oder parke um und versuche es erneut.'
  })[lang] || 'Driver’s door blocked. Wait or park elsewhere, then try again.';
}

// Only for the initial test-drive spawn. Walk backwards along the driver
// side until the first obstacle, leaving the actual walk to normal physics.
export function approachStart(s, o) {
  const cars = s.near8(o.x, o.z), c = Math.cos(o.h), a = Math.sin(o.h);
  let start = null;
  for (let i = 0; i <= 20; i++) {
    const v = -.5 - i * .25;
    const x = o.x + c * 1.52 + a * v, z = o.z - a * 1.52 + c * v;
    if (s.push(x,z,.45)[2] || s.so.out(x,z,.45)[2] || s.wet(x,z) ||
        cars.some(q => {
          const dx = x-q.x, dz = z-q.z, ca = Math.cos(q.h), sa = Math.sin(q.h);
          return Math.abs(dx*ca-dz*sa) < q.W/2+.42 && Math.abs(dx*sa+dz*ca) < q.L/2+.42;
        }) || s.ppl?.some(p => !p.dead && p.x != null && Math.hypot(x-p.x,z-p.z) < .65)) break;
    start = [x,z];
  }
  return start;
}

// Berlin's default nearest street ends at a tree after five metres.
// Let valet choose the outer lane of the long boulevard instead.
export function testDriveAnchor(city) {
  return city === 'berlin' ? [55, -125] : city === 'moscow' ? [169, -42] : [-22, -200];
}
