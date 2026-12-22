// Mağaza görsellerini oyunun kendisinden üretir. Önce: npx vite --port 5173
const { chromium } = require('playwright');
const path = require('node:path');

const URL = process.env.URL || 'http://localhost:5173/';
const out = (name) => path.join(__dirname, '..', 'store', 'graphics', name);
const crew = { cirak: 2, cayci: 1, izgaraci: 1 };

(async () => {
  const browser = await chromium.launch();
  const open = async (save, auto) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: 'tr-TR', hasTouch: true });
    const page = await context.newPage();
    await page.goto(URL);
    await page.waitForLoadState('networkidle');
    await page.evaluate((v) => localStorage.setItem('CapacitorStorage.durumcu.save', v), JSON.stringify(save));
    await page.goto(URL + (auto ? '?autoplay' : ''));
    await page.waitForTimeout(900);
    return page;
  };
  const shot = (page, n) => page.screenshot({ path: out(`screenshot-${n}.png`) });
  const play = async (page, ms) => {
    await page.locator('button.green.huge').click({ force: true });
    await page.waitForTimeout(ms);
  };

  let p = await open({ day: 3, coins: 340 }, true);
  await play(p, 3500);
  await shot(p, 1);
  p = await open({ day: 12, venue: 2, coins: 1850, upgrades: crew }, true);
  await play(p, 6000);
  await shot(p, 2);
  p = await open({ day: 16, venue: 3, coins: 5200, upgrades: crew }, true);
  await play(p, 5000);
  await shot(p, 3);
  p = await open({ day: 6, venue: 1, coins: 760, upgrades: { cirak: 1 } });
  await shot(p, 4);
  p = await open({ day: 9, venue: 1, coins: 2500 });
  await p.locator('button.tile').first().click();
  await p.waitForTimeout(600);
  await shot(p, 5);

  // Öne çıkan görsel: 1024x500
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.goto(URL);
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    const art = await import('/src/ui/art.ts');
    document.body.innerHTML = `<div style="width:1024px;height:500px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;
      background:radial-gradient(circle at 50% 40%,#6a5bb5,#2a2350 60%,#1b1638);font-family:Fredoka,sans-serif">
      <div style="margin-top:34px;background:#ffce3a;border:6px solid #2d1b33;border-radius:30px;padding:2px 46px 12px;text-align:center;box-shadow:0 9px 0 #2d1b33;rotate:-2deg">
        <div style="font-size:104px;font-weight:700;color:#e8483f;-webkit-text-stroke:14px #2d1b33;paint-order:stroke fill;line-height:1.1">DÜRÜMCÜ</div>
        <div style="font-size:30px;font-weight:700;color:#2d1b33">Sıra uzuyor, usta!</div></div>
      <div id="row" style="display:flex;align-items:flex-end;gap:14px;height:230px"></div></div>`;
    const row = document.getElementById('row');
    const who = [art.person('cocuk', 'happy'), art.person('teyze', 'happy'), art.spit(), art.person('amca', 'happy'), art.person('kedi', 'happy')];
    who.forEach((el, i) => {
      el.setAttribute('style', `width:${i === 2 ? 130 : 200}px;height:${i === 2 ? 230 : 200}px`);
      row.append(el);
    });
    await document.fonts.ready;
  });
  await page.screenshot({ path: out('feature-1024x500.png') });
  await browser.close();
})();
