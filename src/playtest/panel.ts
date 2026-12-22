/** Test penceresi: denge ayarı ve ekranları hızlı deneme. Yayın derlemesine girmez. */
import type { Game } from '../app';
import { CONFIG } from '../core/config';
import { fillMissions } from '../meta/progress';
import { defaultSave } from '../meta/save';
import { ROOM_SIZE } from '../meta/rooms';
import { CATS } from '../meta/skins';
import { t } from '../meta/i18n';
import { h } from '../ui/dom';
import './panel.css';

type Tunable = 'orbitSpeedStart' | 'captureRadiusStart' | 'voidStartSpeed' | 'flightSpeed';

export function mountPanel(game: Game): void {
  const api = game.testApi();
  const config = CONFIG as unknown as Record<string, number>;
  const original: Record<string, number> = { ...config };
  let autoplay = false;

  const stats = h('pre', { class: 'tp-stats' });
  const button = (label: string, action: (el: HTMLElement) => void) => {
    const el = h('button', { class: 'tp-button', onClick: () => action(el) }, label);
    return el;
  };
  const group = (title: string, ...children: Node[]) => h('section', {}, h('h3', {}, title), ...children);

  const slider = (label: string, key: Tunable, min: number, max: number, step: number) => {
    const out = h('output', {}, String(config[key]));
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step, value: config[key] });
    input.addEventListener('input', () => {
      const value = Number(input.value);
      config[key] = value;
      // Zorluk arttıkça kullanılan üst/alt sınırlar da orantılı kaysın.
      const pair = { orbitSpeedStart: 'orbitSpeedMax', captureRadiusStart: 'captureRadiusMin', voidStartSpeed: 'voidMaxSpeed' };
      if (key in pair) {
        const other = pair[key as keyof typeof pair];
        config[other] = original[other] * (value / original[key]);
      }
      out.textContent = String(value);
    });
    return h('label', {}, h('span', {}, label, out), input);
  };

  const body = h(
    'div',
    { class: 'tp-body' },
    group('Canlı', stats),
    group(
      'Hızlı işlemler',
      button('+1000 balık', () => {
        api.save.shards += 1000;
        api.refresh();
      }),
      button('Tüm kediler', () => {
        api.save.owned = CATS.map((c) => c.id);
        api.refresh();
      }),
      button('Sonraki oda', () => {
        api.startIfMenu();
        const w = api.world();
        const next = Math.floor(w.score / ROOM_SIZE) + 1;
        w.score = next * ROOM_SIZE;
        // Yeni üretilecek bölümde ileri engeller (balon, kaktüs) de gelsin.
        w.nextIndex = Math.max(w.nextIndex, CONFIG.minesFromIndex + next * 4);
      }),
      button('Çılgın kedi', () => {
        api.startIfMenu();
        const w = api.world();
        w.feverLeft = CONFIG.feverDuration;
        w.fevers++;
      }),
      button('Bot oynasın: kapalı', (el) => {
        autoplay = !autoplay;
        api.setAutoplay(autoplay);
        el.textContent = `Bot oynasın: ${autoplay ? 'açık' : 'kapalı'}`;
        if (autoplay) api.startIfMenu();
      }),
      button('Yavaş çekim: kapalı', (el) => {
        const slow = el.dataset.slow !== '1';
        el.dataset.slow = slow ? '1' : '';
        api.setTimeScale(slow ? 0.5 : 1);
        el.textContent = `Yavaş çekim: ${slow ? 'açık' : 'kapalı'}`;
      }),
      button('Kaydı sıfırla', () => {
        Object.assign(api.save, defaultSave());
        fillMissions(api.save);
        api.refresh();
      }),
    ),
    group(
      'His ayarı',
      slider('Dönüş hızı', 'orbitSpeedStart', 2, 6, 0.1),
      slider('Fırlatma hızı', 'flightSpeed', 450, 1100, 10),
      slider('Yakalama alanı', 'captureRadiusStart', 36, 70, 1),
      slider('Su hızı', 'voidStartSpeed', 0, 45, 1),
      h('p', {}, 'Beğendiğin değerleri bana yaz, oyuna kalıcı işleyeyim. Sayfa yenilenince sıfırlanır.'),
    ),
    h('p', {}, `Reklam ve satın alma burada sahtedir. "${t('shop')}" ekranındaki paketler para çekmez.`),
  );

  const panel = h('aside', { class: 'tp' });
  const toggle = h('button', { class: 'tp-toggle', onClick: () => panel.classList.toggle('open') }, 'TEST');
  panel.append(body);
  document.body.append(panel, toggle);
  if (window.innerWidth >= 900) panel.classList.add('open');

  // Panele basılan boşluk tuşu oyunu tetiklemesin.
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  setInterval(() => {
    const w = api.world();
    stats.textContent = [
      `süre        ${w.time.toFixed(0)} sn`,
      `skor        ${w.score}`,
      `yakalama    ${w.captures}`,
      `tam isabet  ${w.perfects}`,
      `en iyi kombo ${w.maxCombo}`,
      `ölüm        ${w.deathCause ?? '-'}`,
    ].join('\n');
  }, 250);
}
