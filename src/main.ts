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
  new Game(document.getElementById('game') as HTMLCanvasElement, document.getElementById('ui')!, save, ads, createStore());
}

void boot();
