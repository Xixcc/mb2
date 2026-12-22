// Uygulama ikonu ve açılış görsellerini kodla üretir (dış görsel yok). Kullanım: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const art = `
  <circle cx="54" cy="54" r="25" fill="none" stroke="#7df9ff" stroke-opacity=".55" stroke-width="3"/>
  <circle cx="54" cy="54" r="15" fill="#ff3ea5" fill-opacity=".35"/>
  <circle cx="54" cy="54" r="8" fill="#fff"/>
  <path d="M33 68 A25 25 0 0 1 36 37" fill="none" stroke="#00b7ff" stroke-width="7" stroke-linecap="round"/>
  <circle cx="37" cy="36" r="8" fill="#7df9ff"/>`;
const svg = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" ${inner}</svg>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (file, w, h, body) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<body style="margin:0">${body}</body>`);
    await page.screenshot({ path: file, omitBackground: true });
  };
  const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [name, k] of Object.entries(sizes)) {
    const dir = path.join(res, `mipmap-${name}`);
    const fg = 108 * k;
    const legacy = 48 * k;
    await render(path.join(dir, 'ic_launcher_foreground.png'), fg, fg, svg(fg, fg, `viewBox="0 0 108 108">${art}`));
    for (const [file, radius] of [['ic_launcher.png', 16], ['ic_launcher_round.png', 36]]) {
      const bg = `<rect x="18" y="18" width="72" height="72" rx="${radius}" fill="#150a33"/>`;
      await render(path.join(dir, file), legacy, legacy, svg(legacy, legacy, `viewBox="18 18 72 72">${bg}${art}`));
    }
  }
  for (const dir of fs.readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = path.join(res, dir, 'splash.png');
    if (!fs.existsSync(file)) continue;
    const png = fs.readFileSync(file);
    const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    const s = Math.min(w, h) / 216;
    const logo = `<g transform="translate(${w / 2 - 54 * s} ${h / 2 - 54 * s}) scale(${s})">${art}</g>`;
    await render(file, w, h, svg(w, h, `><rect width="100%" height="100%" fill="#0a0618"/>${logo}`));
  }
  await browser.close();
})();
