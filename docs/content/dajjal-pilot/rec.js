const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, recordVideo: { dir: 'rec', size: { width: 780, height: 1688 } } });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8765/quran/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.locator('text=/Kahf/i').first().click(); await p.waitForTimeout(4500);
  await p.evaluate(() => window.scrollBy(0, -400)); await p.waitForTimeout(800);
  console.log('T0', Date.now());
  for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 9); await p.waitForTimeout(80); }
  await p.waitForTimeout(800);
  await ctx.close(); await b.close();
})();
