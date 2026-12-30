// A ticket is committed once, after boarding, before loading the destination.
// Reloading the checkpoint starts at the destination exit, never at a cash desk.
export function commitTicket(s, ticket) {
  const {from,to,price}=ticket;
  if (s.city!==from || !to || to===from || !Number.isSafeInteger(price) || price<=0 || s.money<price) return false;
  s.money-=price;
  s.city=to;
  s.hub={city:to};
  s.log.push([s.m,'ms_move','']);
  return true;
}

export function restoreDay(s,a) {
  if (Number.isFinite(a.t) && a.t>=0 && a.t<24 && Number.isInteger(a.d) && a.d>=1 && a.d<=30 &&
      Number.isInteger(a.days) && a.days>=0 && a.days<=100000) {
    s.t=a.t; s.d=a.d; s.days=a.days;
    if (Number.isInteger(a.day0) && a.day0>=0 && a.day0<=a.days) s.day0=a.day0;
    for (const k of ['food','rest','fit','hurt','miss','kit','cure']) {
      if (Number.isFinite(a[k]) && a[k]>=0 && a[k]<=100) s[k]=a[k];
    }
    s.did={};
    for (const k of ['work','sport','ate','cure','due','help','hungry','sleepy','table']) if (a.did?.[k]===1) s.did[k]=1;
    if (a.live===1) s.live=1;
  }
  if (a.hub?.city===s.city) {
    s.hub={city:s.city};
    const p=a.hub.pos;
    if (Array.isArray(p) && p.length===3 && p.every(Number.isFinite)) s.hub.pos=p;
  }
}

export function saveSquare(s,S) {
  if (S?.id!==s.city) return;
  // In streamed cities the airport is part of the street grid. Only retain a
  // checkpoint within walking distance of its door, relative to that door.
  const door=S.town0 && S.port?.door;
  if (!S.d.port && !(door && Math.hypot(S.p.x-door.x,S.p.z-door.z)<120)) {
    delete s.hub;
    return;
  }
  s.hub={city:s.city};
  const {x,z,a}=S.p;
  if (!S.ride && [x,z,a].every(Number.isFinite) && Math.max(Math.abs(x),Math.abs(z))<S.d.r-8) s.hub.pos=door ? [x-door.x,z-door.z,a] : [x,z,a];
}

export function squarePosition(S,pos) {
  if (!pos) return;
  let [x,z,a]=pos;
  if (S.town0) {
    const door=S.port?.door;
    if (!door || Math.hypot(x,z)>=120) return;
    x+=door.x; z+=door.z;
  } else if (!S.d.port) return;
  if (Math.max(Math.abs(x),Math.abs(z))<S.d.r-8 && !S.wet(x,z) &&
      !S.indoors(x,z) && !S.so.out(x,z,.32)[2]) return [x,z,a];
}

// Bound only asynchronous asset preparation, never a player's time in a terminal.
// A non-cooperative builder retains ownership until it settles, then disposes.
export async function bounded(work,signal,ms=30000,discard=()=>{}) {
  if (signal?.aborted) return null;
  let timer, cancel, expired=false;
  const timeout=new Promise(resolve=>{
    cancel=()=>{ expired=true; resolve(null); };
    timer=setTimeout(cancel,ms);
    signal?.addEventListener('abort',cancel,{once:true});
  });
  try {
    const job=Promise.resolve().then(work).then(value=>{
      if (!expired) return value;
      if (value) discard(value);
      return null;
    }).catch(()=>null);
    return await Promise.race([job,timeout]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
  }
}

export async function prepareAirport(load,wait,signal,ms) {
  const controller=new AbortController();
  const result=await bounded(async()=>{
    const ap=await load(controller.signal);
    if (!ap) return null;
    try {
      if (!controller.signal.aborted) await wait();
      if (controller.signal.aborted) { ap.leave(); return null; }
      await ap.build(()=>{});
      return ap;
    } catch (err) { ap.leave(); throw err; }
  },signal,ms,a=>a.leave());
  if (!result) controller.abort();
  return result;
}
