import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import { Game } from './app';
import { loadSave } from './meta/save';
import { createAds } from './services/ads';
import { createStore } from './services/iap';
import './ui/style.css';

async function boot(): Promise<void> {
  const save = await loadSave();
  const ads = createAds();
  // Onay formu / SDK açılışı oyunu bekletmesin.
  void ads.init();
  const game = new Game(document.getElementById('app')!, save, ads, createStore());
  if (import.meta.env.MODE === 'playtest') (await import('./playtest/panel')).mountPanel(game);
}

void boot();
