// Uygulama ikonu ve açılış görsellerini kodla üretir (dış görsel yok). Kullanım: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const art = `
  <g stroke="#2d1b33" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" transform="rotate(14 54 54)">
    <path d="M38 40 Q54 26 70 40 L66 80 Q54 88 42 80 Z" fill="#f7d99a"/>
    <circle cx="45" cy="37" r="8" fill="#ff5449"/><path d="M50 36 q8 -14 18 -4 q-4 12 -18 4z" fill="#8fbf3f"/>
    <path d="M47 39 q6 -16 18 -10 q2 12 -12 14z" fill="#b9602f"/>
    <path d="M40 56 Q54 64 69 55 L66 80 Q54 88 42 80 Z" fill="#ffffff"/>
    <path d="M42 68 Q54 74 67 67" fill="none" stroke="#e8483f" stroke-width="5"/>
  </g>`;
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
      const bg = `<rect x="18" y="18" width="72" height="72" rx="${radius}" fill="#ffce3a"/>`;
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
    await render(file, w, h, svg(w, h, `><rect width="100%" height="100%" fill="#2a2350"/>${logo}`));
  }
  // Play Console: 512x512, köşesiz (mağaza kendisi yuvarlar).
  const store = `<rect x="18" y="18" width="72" height="72" fill="#ffce3a"/>`;
  await render(path.join(__dirname, '..', 'store', 'graphics', 'icon-512.png'), 512, 512, svg(512, 512, `viewBox="18 18 72 72">${store}${art}`));
  await browser.close();
})();
