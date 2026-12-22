// Mağazaya yanlışlıkla test reklamlı (gelirsiz) sürüm gitmesin.
import { loadEnv } from 'vite';

const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env };
const required = ['ADMOB_APP_ID', 'VITE_ADMOB_REWARDED_ID', 'VITE_ADMOB_INTERSTITIAL_ID'];
const bad = required.filter((key) => !env[key] || env[key].includes('3940256099942544'));

if (bad.length) {
  console.error(`Yayın derlemesi durduruldu. Eksik ya da test kimliği: ${bad.join(', ')}`);
  process.exit(1);
}
