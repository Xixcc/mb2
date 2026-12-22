// Uygulama ikonu ve açılış görsellerini kodla üretir (dış görsel yok). Kullanım: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const art = `
  <g stroke="#3a2140" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M32 52 L34 29 L49 40 Z M76 52 L74 29 L59 40 Z" fill="#ffa843"/>
    <ellipse cx="54" cy="58" rx="27" ry="23" fill="#ffa843"/>
    <path d="M45 37 L46 44 M54 36 L54 44 M63 37 L62 44" stroke="#d9701f" stroke-width="4"/>
    <ellipse cx="54" cy="69" rx="13" ry="9" fill="#fff0d6" stroke="none"/>
    <ellipse cx="43" cy="56" rx="6.5" ry="8" fill="#8ddb5a"/><ellipse cx="65" cy="56" rx="6.5" ry="8" fill="#8ddb5a"/>
    <ellipse cx="43" cy="57" rx="3.5" ry="6" fill="#3a2140" stroke="none"/><ellipse cx="65" cy="57" rx="3.5" ry="6" fill="#3a2140" stroke="none"/>
    <ellipse cx="54" cy="65" rx="3" ry="2.2" fill="#ff6f91" stroke="none"/>
    <path d="M47 70 Q51 74 54 68 Q57 74 61 70" fill="none" stroke-width="2"/>
  </g>
  <circle cx="45" cy="53" r="2" fill="#fff"/><circle cx="67" cy="53" r="2" fill="#fff"/>`;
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
      const bg = `<rect x="18" y="18" width="72" height="72" rx="${radius}" fill="#7ed3ff"/>`;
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
    await render(file, w, h, svg(w, h, `><rect width="100%" height="100%" fill="#ffd9a8"/>${logo}`));
  }
  await browser.close();
})();
