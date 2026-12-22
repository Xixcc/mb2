import { Game } from './app';
import { loadSave } from './meta/save';
import { createAds } from './services/ads';
import { createStore } from './services/iap';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import './ui/style.css';

async function boot(): Promise<void> {
  // Canvas yazıları için yazı tipi hazır olsun.
  const [save] = await Promise.all([loadSave(), document.fonts.load("700 20px Fredoka", 'ğşİ')]);
  const ads = createAds();
  // Onay formu / SDK açılışı oyunu bekletmesin.
  void ads.init();
  new Game(document.getElementById('game') as HTMLCanvasElement, document.getElementById('ui')!, save, ads, createStore());
}

void boot();
