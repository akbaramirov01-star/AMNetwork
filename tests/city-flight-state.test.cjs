const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const rules=()=>import('../city/src/flight-state.js');

test('paid DXB square survives reload with date, condition and ownership, old v1 still starts normally',async()=>{
  const L=await import('../city/src/life.js'), D=await import('../city/src/day.js');
  const {commitTicket,saveSquare}=await rules();
  const raw=L.create({sex:'m',at:26,city:'dushanbe',dream:'doctor',seed:143});
  assert.equal(D.begin(L.load(JSON.stringify(raw))).t,9);
  const s=D.begin(raw),ticket={from:'dushanbe',to:'dubai',price:170};
  Object.assign(s,{money:120,car:8,paint:2,home:2,d:2,t:5+34/60,live:1,food:39,rest:56});
  assert.equal(commitTicket(s,ticket),false);
  s.money=1000;
  assert.ok(commitTicket(s,ticket));
  saveSquare(s,{id:'dushanbe'});
  let q=L.load(JSON.stringify(s));
  assert.equal(q.hub.city,'dubai');
  assert.equal(commitTicket(q,ticket),false);
  saveSquare(q,{id:'dubai',d:{port:1,r:420},p:{x:4,z:5,a:1}});
  q=L.load(JSON.stringify(q));
  assert.deepEqual(q.hub.pos,[4,5,1]);
  for(const k of ['t','d','days','day0','food','rest','car','home','paint','city']) assert.equal(q[k],s[k],k);
  assert.equal(q.money,830);
  saveSquare(q,{id:'dubai',d:{}});
  assert.equal(q.hub,undefined);
  assert.ok(commitTicket(q,{from:'dubai',to:'dushanbe',price:170}));
  assert.equal(q.money,660);
});

test('late build is released once and abort cancels a stalled destination',async()=>{
  const {prepareAirport}=await rules();
  let release,n=0;
  const ready=new Promise(r=>release=r);
  const a=await prepareAirport(async()=>({build:()=>ready,leave:()=>n++}),async()=>{},undefined,10);
  assert.equal(a,null); assert.equal(n,0);
  release(); await new Promise(setImmediate); assert.equal(n,1);
  const c=new AbortController();
  let signal;
  const work=prepareAirport(sig=>{signal=sig;return new Promise(()=>{});},async()=>{},c.signal,5000);
  await Promise.resolve(); c.abort();
  assert.equal(await work,null); assert.ok(signal.aborted);
});

// Exercise the shipped Life.fly method with an instantaneous film clock,
// tiny DOM and no GPU. Keep a real deadline for the unresolved promises.
for (const kind of ['ready','stalled','rejected','continue','skip']) test('fly: '+kind,{timeout:2000},async()=>{
  const {prepareAirport}=await rules(), trace=[];
  const source=fs.readFileSync(path.join(__dirname,'../city/src/lifeui.js'),'utf8');
  const method=source.slice(source.indexOf('  async fly(')).split('\n  }')[0]+'\n  }';
  const noop=()=>{}, elements={}, $=id=>elements[id]??={hidden:true,classList:{add:noop,remove:noop},querySelector:$};
  const ap=()=>({t:50,shot:noop,peaks:noop,leave:noop,build:async()=>{}});
  const fly=Function('$','document','prepareAirport','flight','arrive','round','setTimeout','return ({'+method+'}).fly')(
    $, {body:$('body')}, (f,w,s)=>prepareAirport(f,w,s,12),async()=>trace.push('cabin'),async()=>trace.push('terminal'), Math.round, noop);
  let loads=0;
  const life={ap:ap(),s:{city:'dubai',money:830},on:true,close0:noop,hudOff:noop,esc:String,T:String,t:String,
    num:String,cityName:String,airName:String,svg:noop,lang:()=> 'ru',buzz:noop,dua:async()=>{},
    begin:()=>trace.push('street'),field:async()=>{
      if (++loads===1 && kind!=='ready') {
        if (kind==='stalled'||kind==='skip') return new Promise(()=>{});
        throw Error('offline');
      }
      return ap();
    }};
  const run=fly.call(life,'dushanbe','dubai',1950,true);
  if(kind==='skip'){await new Promise(setImmediate);await $('flS').onclick();}
  else if(kind!=='ready'){
    while (!$('flRetry').onclick) await new Promise(r=>setTimeout(r,2));
    await $(kind==='continue'?'flContinue':'flRetry').onclick();
  }
  await run;
  assert.deepEqual(trace,['skip','continue'].includes(kind)?['terminal','street']:['cabin','terminal','street']);
  assert.equal(life.s.money,830);
  assert.equal(life.ap,null);
});
