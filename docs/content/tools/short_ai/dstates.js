const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme:'dark', locale:'en-US' });
  const pg = await ctx.newPage();
  await pg.goto('http://localhost:8765/dua/',{waitUntil:'networkidle'}).catch(()=>{});
  await pg.getByText('By situation').first().click(); await pg.waitForTimeout(1500);
  await pg.getByText('Distress & worry').first().click(); await pg.waitForTimeout(2500);
  const n = await pg.evaluate(()=>{
    const els=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0 && e.textContent.startsWith('O Allah, I seek refuge in You from anxiety and grief'));
    const el=els[0]; const words=el.textContent.split(' ');
    el.innerHTML=words.map((w,i)=>`<span class="kw" data-k="${i}">${w}</span>`).join(' ');
    const st=document.createElement('style'); st.textContent='.kw{transition:none;border-radius:5px;padding:0 1px}.kw.on{background:var(--gold,#c9a84c);color:#1a1a1a}';
    document.head.appendChild(st);
    const y=el.getBoundingClientRect().top+scrollY; scrollTo(0,y-330);
    return words.map((w,i)=>i+':'+w).join(' ');
  });
  console.log(n);
  await pg.waitForTimeout(600);
  const idx = JSON.parse(process.argv[3]);
  await pg.screenshot({path:`${out}/d_none.png`});
  for (const k of idx){
    await pg.evaluate(k=>{document.querySelectorAll('.kw.on').forEach(e=>e.classList.remove('on')); document.querySelector('.kw[data-k="'+k+'"]').classList.add('on');},k);
    await pg.screenshot({path:`${out}/d_${k}.png`});
  }
  await b.close();
})();
