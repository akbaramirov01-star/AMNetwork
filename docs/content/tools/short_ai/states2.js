const { chromium } = require('playwright');
const out = process.argv[2];
const states = [['none',null,null],['p2',null,null],
 ['a','65:2',[26]],['b','65:2',[27]],['c','65:2',[28]],['d','65:2',[29]],['e','65:2',[30]],['f','65:2',[31]],
 ['g','65:3',[0]],['h','65:3',[1]],['i','65:3',[2]],['j','65:3',[3]],['k','65:3',[4]],['p3',null,null]];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme:'dark', locale:'en-US' });
  const pg = await ctx.newPage();
  await pg.route(/everyayah|mp3$/, r=>r.abort());
  await pg.goto('http://localhost:8765/quran/',{waitUntil:'networkidle'}).catch(()=>{});
  await pg.fill('input[type=search], input', 'At-Talaq');
  await pg.waitForTimeout(1500); await pg.getByText('At-Talaq').first().click();
  await pg.waitForTimeout(5000);
  // place the 'wa man yattaqi' word ~ upper-middle
  await pg.evaluate(()=>{ const w=document.querySelector('[data-verse-key="65:2"][data-widx="26"]'); const y=w.getBoundingClientRect().top+scrollY; scrollTo(0,y-300); });
  await pg.waitForTimeout(800);
  const btn = await pg.evaluate(()=>{const r=document.querySelector('.verse[data-verse-key="65:2"] .verse-play-btn').getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2];});
  console.log('btn', JSON.stringify(btn));
  const setS = async (name,vk,idx)=>pg.evaluate(([name,vk,idx])=>{
      document.querySelectorAll('.qword-active').forEach(e=>e.classList.remove('qword-active'));
      document.querySelectorAll('.verse-playing').forEach(e=>e.classList.remove('verse-playing'));
      const pv = name==='none'?null:(vk|| (name==='p3'?'65:3':'65:2'));
      if (pv) document.querySelectorAll('.verse[data-verse-key="'+pv+'"]').forEach(e=>e.classList.add('verse-playing'));
      if (vk) idx.forEach(i=>document.querySelectorAll('[data-verse-key="'+vk+'"][data-widx="'+i+'"]').forEach(e=>e.classList.add('qword-active')));
    },[name,vk,idx]);
  const y0 = await pg.evaluate(()=>scrollY);
  await setS('f','65:2',[31]);
  for (let k=1;k<=8;k++){ const t=k/8, e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2; await pg.evaluate(y=>scrollTo(0,y),Math.round(y0+380*e)); await pg.waitForTimeout(60); await pg.screenshot({path:`${out}/q_s${k}.png`}); }
  for (const [name,vk,idx] of states.filter(s=>s[1]==='65:3')){ await setS(name,vk,idx); await pg.waitForTimeout(120); await pg.screenshot({path:`${out}/q_${name}.png`}); }
  await b.close(); return;
  for (const [name,vk,idx] of states){
    await pg.evaluate(([name,vk,idx])=>{
      document.querySelectorAll('.qword-active').forEach(e=>e.classList.remove('qword-active'));
      document.querySelectorAll('.verse-playing').forEach(e=>e.classList.remove('verse-playing'));
      const pv = name==='none'?null:(vk|| (name==='p3'?'65:3':'65:2'));
      if (pv) document.querySelectorAll('.verse[data-verse-key="'+pv+'"]').forEach(e=>e.classList.add('verse-playing'));
      if (vk) idx.forEach(i=>document.querySelectorAll('[data-verse-key="'+vk+'"][data-widx="'+i+'"]').forEach(e=>e.classList.add('qword-active')));
    },[name,vk,idx]);
    await pg.waitForTimeout(150);
    await pg.screenshot({path:`${out}/q_${name}.png`});
  }
  await b.close();
})();
