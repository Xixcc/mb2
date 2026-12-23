/** Test penceresi: denge ayarı ve ekranları hızlı deneme. Yayın derlemesine girmez. */
import type { Game } from '../app';
import { TUNING } from '../core/config';
import { fillMissions } from '../meta/progress';
import { defaultSave } from '../meta/save';
import { h } from '../ui/dom';
import './panel.css';

export function mountPanel(game: Game): void {
  const api = game.testApi();
  let autoplay = false;

  const stats = h('pre', { class: 'tp-stats' });
  const button = (label: string, action: (el: HTMLElement) => void) => {
    const el = h('button', { class: 'tp-button', onClick: () => action(el) }, label);
    return el;
  };
  const group = (title: string, ...children: Node[]) => h('section', {}, h('h3', {}, title), ...children);
  const slider = (label: string, key: keyof typeof TUNING, min: number, max: number, step: number) => {
    const out = h('output', {}, String(TUNING[key]));
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step, value: TUNING[key] });
    input.addEventListener('input', () => {
      TUNING[key] = Number(input.value);
      out.textContent = input.value;
    });
    return h('label', {}, h('span', {}, label, out), input);
  };
  const setDay = (day: number) => {
    api.save.day = Math.max(1, day);
    api.refresh();
    api.start();
  };

  const body = h(
    'div',
    {},
    group('Canlı', stats),
    group(
      'Hızlı işlemler',
      button('Sonraki güne atla', () => setDay(api.save.day + 1)),
      button('8. güne atla (tüm malzeme)', () => setDay(8)),
      button('Maç Çıkışı günü (10)', () => setDay(10)),
      button('Teftiş günü (12)', () => setDay(12)),
      button('Ekmek arası günü (7)', () => setDay(7)),
      button('Yıldız + dostluk ver', () => {
        api.save.stars = Object.fromEntries(Array.from({ length: api.save.day - 1 }, (_, i) => [i + 1, 3]));
        api.save.friends = { teyze: 40, amca: 9, kedi: 85 };
        api.refresh();
      }),
      button('Sonraki mekâna taşın', () => {
        api.save.venue = (api.save.venue + 1) % 4;
        api.refresh();
      }),
      button('Tüm ekip + mutfak', () => {
        api.save.upgrades = { ...api.save.upgrades, cirak: 3, cayci: 2, izgaraci: 1, ocak: 2, doner: 1 };
        api.refresh();
      }),
      button('+1000 jeton', () => {
        api.save.coins += 1000;
        api.refresh();
      }),
      button('Usta modu', () => {
        const s = api.shift();
        if (s) {
          s.feverLeft = TUNING.feverDuration;
          s.fevers++;
        }
      }),
      button('Bot oynasın: kapalı', (el) => {
        autoplay = !autoplay;
        api.setAutoplay(autoplay);
        el.textContent = `Bot oynasın: ${autoplay ? 'açık' : 'kapalı'}`;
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
      slider('Müşteri sabrı (sn)', 'patienceStart', 8, 35, 1),
      slider('Eklenen süre / malzeme', 'patiencePerItem', 0, 4, 0.2),
      slider('Yeni müşteri gecikmesi', 'arrivalDelay', 0.2, 3, 0.1),
      slider('Usta modu için seri', 'feverCombo', 2, 10, 1),
      slider('Izgara pişme süresi', 'grillTime', 1, 8, 0.5),
      slider('Yanmadan önceki süre', 'grillWindow', 1, 10, 0.5),
      h('p', {}, 'Sabır ayarları yeni gelen müşteride geçerli olur. Beğendiğin değerleri bana yaz.'),
    ),
    h('p', {}, 'Reklam ve satın alma burada sahtedir; para çekilmez.'),
  );

  const panel = h('aside', { class: 'tp' }, body);
  const toggle = h('button', { class: 'tp-toggle', onClick: () => panel.classList.toggle('open') }, 'TEST');
  document.body.append(panel, toggle);
  if (window.innerWidth >= 900) panel.classList.add('open');

  setInterval(() => {
    const s = api.shift();
    stats.textContent = s
      ? [
          `gün          ${s.endless ? 'gece' : s.day}`,
          `süre         ${s.time.toFixed(0)} sn`,
          `servis       ${s.served}`,
          `jet servis   ${s.fastServes}`,
          `kazanç       ${s.earned}`,
          `can          ${s.hearts}/${s.maxHearts}`,
        ].join('\n')
      : 'mesai başlamadı';
  }, 250);
}
