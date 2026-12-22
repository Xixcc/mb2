import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { shouldTap } from './core/bot';
import { CONFIG } from './core/config';
import { seedFromString } from './core/rng';
import { createWorld, revive, step, tap } from './core/world';
import type { GameEvent, World } from './core/types';
import { t, type TextKey } from './meta/i18n';
import {
  GIFT_REWARDS,
  applyRun,
  buyOrSelectCat,
  claimGift,
  claimMission,
  dayKey,
  fillMissions,
  fishToNextCat,
  giftState,
  runReward,
  type RunSummary,
} from './meta/progress';
import { writeSave, type SaveData } from './meta/save';
import { ROOM_SIZE, roomFor, roomIndex } from './meta/rooms';
import { CATS, catById, type Cat } from './meta/skins';
import { drawCat, type Mood } from './render/art';
import { Renderer } from './render/renderer';
import { shouldShowInterstitial } from './services/adPolicy';
import type { Ads } from './services/ads';
import { Feedback } from './services/feedback';
import { grantProduct, type ProductId, type Store } from './services/iap';
import { h, icon } from './ui/dom';

type Screen = 'menu' | 'playing' | 'revive' | 'over' | 'shop' | 'missions' | 'gift' | 'settings';

const PRODUCT_LABELS: Record<ProductId, () => string> = {
  remove_ads: () => t('removeAds'),
  starter_pack: () => t('starter'),
  shards_small: () => `300 ${t('pack')}`,
  shards_large: () => `2000 ${t('pack')}`,
};

export class Game {
  private renderer: Renderer;
  private feedback = new Feedback();
  private world: World;
  private screen: Screen = 'menu';
  private daily = false;
  private last = 0;
  private accumulator = 0;
  private screenShownAt = 0;
  private runsSinceAd = 0;
  private lastAdAt = performance.now();
  private watchedRewarded = false;
  private busy = false;
  private result = { newBest: false, reward: 0, doubled: false };
  private hud: HTMLElement;
  private autoplay = import.meta.env.DEV && new URLSearchParams(location.search).has('autoplay');
  private timeScale = 1;
  private autoWait = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private ui: HTMLElement,
    private save: SaveData,
    private ads: Ads,
    private store: Store,
  ) {
    this.renderer = new Renderer(canvas);
    this.hud = document.getElementById('hud')!;
    this.feedback.sound = save.sound;
    this.feedback.haptics = save.haptics;
    this.feedback.setMusic(save.music);
    fillMissions(save);

    this.world = createWorld(Date.now() | 0);
    this.renderer.resize();
    this.renderer.reset(this.world);
    window.addEventListener('resize', () => this.renderer.resize());

    // click değil pointerdown: gecikme oyunun hissini öldürür.
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.press();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.press();
      }
    });
    document.addEventListener('visibilitychange', () => (this.last = 0));
    if (Capacitor.isNativePlatform()) {
      void NativeApp.addListener('backButton', () => {
        if (this.busy || this.screen === 'playing') return;
        if (this.screen === 'menu') void NativeApp.exitApp();
        else if (this.screen === 'revive') this.finishRun();
        else this.toMenu();
      });
    }

    this.show('menu');
    requestAnimationFrame(this.frame);
  }

  /** Yalnızca test sayfasının (--mode playtest) kullandığı kapı. */
  testApi() {
    return {
      world: () => this.world,
      save: this.save,
      setAutoplay: (on: boolean) => (this.autoplay = on),
      setTimeScale: (scale: number) => (this.timeScale = scale),
      /** Menü/sayfa açıksa yeniden çizer ve kaydeder. */
      refresh: () => {
        this.persist();
        if (this.screen !== 'playing') this.show(this.screen);
      },
      startIfMenu: () => {
        if (this.screen !== 'playing') this.retry();
      },
    };
  }

  private press(): void {
    this.feedback.unlock();
    if (this.busy) return;
    if (this.screen === 'menu') this.start(false);
    else if (this.screen === 'playing') this.handle(tap(this.world));
  }

  /** Menüden oyuna geçiş fırlatmaz: oyuncu nişan alacağı anı kendisi seçer. */
  private start(daily: boolean): void {
    this.feedback.unlock();
    this.daily = daily;
    this.watchedRewarded = false;
    if (daily) {
      this.world = createWorld(seedFromString(dayKey()));
      this.renderer.reset(this.world);
    }
    this.show('playing');
  }

  private frame = (now: number): void => {
    // Arka plandan dönünce zaman sıçraması olmasın.
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;

    if (this.screen === 'playing' || this.screen === 'menu') {
      this.accumulator += dt * this.timeScale;
      while (this.accumulator >= CONFIG.step) {
        this.accumulator -= CONFIG.step;
        if (this.autoplay && this.screen === 'playing' && this.world.phase === 'orbit') {
          this.autoWait += CONFIG.step;
          if (shouldTap(this.world, this.autoWait < 1)) {
            this.autoWait = 0;
            this.handle(tap(this.world));
          }
        }
        this.handle(step(this.world));
      }
    }
    const inMenu = this.screen !== 'playing' && this.screen !== 'over' && this.screen !== 'revive';
    this.renderer.draw(this.world, catById(this.save.skin), dt, inMenu);
    this.updateHud();
    requestAnimationFrame(this.frame);
  };

  private handle(events: GameEvent[]): void {
    for (const e of events) {
      if (e.type === 'release') this.feedback.release();
      else if (e.type === 'capture') {
        this.feedback.capture(e.combo);
        this.renderer.land(e.perfect);
        this.renderer.burst(e.x, e.y, e.perfect ? '#fff' : '#ffd93d', e.perfect ? 26 : 10);
        this.renderer.popup(
          e.x,
          e.y + 56,
          e.perfect ? `${t('perfect')} +${e.points}` : `+${e.points}`,
          e.perfect ? '#ffe14d' : '#fff',
          e.perfect ? 26 : 22,
        );
        if (e.perfect) this.renderer.addShake(5);
        const room = roomIndex(this.world.score);
        if (room > roomIndex(this.world.score - e.points)) {
          this.renderer.popup(CONFIG.width / 2, e.y + 200, t(roomFor(this.world.score).name), '#fff', 40);
        }
      } else if (e.type === 'fever') {
        this.feedback.fever();
        this.renderer.popup(CONFIG.width / 2, this.world.spark.y + 130, t('fever'), '#ff6fae', 40);
        this.renderer.addShake(10);
      } else if (e.type === 'shard') {
        this.feedback.shard();
        this.renderer.burst(e.x, e.y, '#ffb627', 8, 140);
      } else if (e.type === 'break') this.renderer.burst(e.x, e.y, '#ff5d6c', 22);
      else if (e.type === 'death') {
        this.feedback.death();
        this.renderer.burst(e.x, e.y, e.cause === 'void' ? '#7ed3ff' : '#fff', 45, 340);
        this.renderer.popup(e.x, e.y + 60, t(({ void: 'splash', mine: 'ouch', lost: 'lost' } as const)[e.cause]), '#fff', 36);
        this.renderer.addShake(16);
        this.onDeath();
      }
    }
  }

  private onDeath(): void {
    if (!this.world.revived && this.world.score >= 5) this.show('revive');
    else this.finishRun();
  }

  private summary(): RunSummary {
    const { score, perfects, collected, fevers } = this.world;
    return { score, perfects, collected, fevers, daily: this.daily, day: dayKey() };
  }

  private finishRun(): void {
    const applied = applyRun(this.save, this.summary());
    this.result = { ...applied, doubled: false };
    this.runsSinceAd++;
    this.persist();
    this.show('over');
  }

  private persist(): void {
    void writeSave(this.save);
  }

  /** Reklam / satın alma sırasında çift dokunmayı engeller. */
  private async exclusive(job: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await job();
    } finally {
      this.busy = false;
      this.last = 0;
    }
  }

  private async watchRewarded(): Promise<boolean> {
    const ok = await this.ads.showRewarded();
    if (ok) {
      this.watchedRewarded = true;
      this.lastAdAt = performance.now();
    } else this.toast(t('adFailed'));
    return ok;
  }

  /** Sonuç ekranından çıkarken: gerekiyorsa geçiş reklamı, sonra devam. */
  private async leaveResults(next: () => void): Promise<void> {
    await this.exclusive(async () => {
      const show = shouldShowInterstitial({
        totalRuns: this.save.runs,
        runsSinceAd: this.runsSinceAd,
        msSinceAd: performance.now() - this.lastAdAt,
        runSeconds: this.world.time,
        removeAds: this.save.removeAds,
        watchedRewarded: this.watchedRewarded,
      });
      if (show) {
        await this.ads.showInterstitial();
        this.runsSinceAd = 0;
        this.lastAdAt = performance.now();
      }
    });
    next();
  }

  private retry(): void {
    this.watchedRewarded = false;
    this.world = createWorld(this.daily ? seedFromString(dayKey()) : Date.now() | 0);
    this.renderer.reset(this.world);
    this.show('playing');
  }

  private toMenu(): void {
    this.daily = false;
    if (this.world.captures > 0 || this.world.phase !== 'orbit') {
      this.world = createWorld(Date.now() | 0);
      this.renderer.reset(this.world);
    }
    this.show('menu');
  }

  private updateHud(): void {
    const playing = this.screen === 'playing';
    this.hud.hidden = !playing;
    if (!playing) return;
    const w = this.world;
    const combo = w.feverLeft > 0 ? `${t('fever')} 2x` : w.combo > 1 ? `KOMBO x${w.combo}` : '';
    const set = (id: string, text: string) => {
      const el = document.getElementById(id)!;
      if (el.textContent !== text) el.textContent = text;
    };
    set('score', String(w.score));
    set('combo', combo);
    set('room', t(roomFor(w.score).name));
    set('fish', String(this.save.shards + w.collected * 3));
    document.getElementById('progress')!.style.width = `${((w.score % ROOM_SIZE) / ROOM_SIZE) * 100}%`;
  }

  private toast(message: string): void {
    const el = h('div', { class: 'toast' }, message);
    document.body.append(el);
    setTimeout(() => el.remove(), 1600);
  }

  private show(screen: Screen): void {
    this.screen = screen;
    this.screenShownAt = performance.now();
    this.ui.replaceChildren();
    this.ui.dataset.screen = screen;
    if (screen === 'playing') return;
    this.ui.append(...this.view(screen));
  }

  /** Oyun sırasındaki hızlı dokunuşlar yanlışlıkla düğmeye basmasın. */
  private button(label: string, action: () => void, cls = '', disabled = false): HTMLElement {
    return h(
      'button',
      {
        class: cls,
        disabled,
        onClick: () => {
          if (this.busy || performance.now() - this.screenShownAt < 350) return;
          this.feedback.unlock();
          action();
        },
      },
      label,
    );
  }

  private portrait(cat: Cat, size: number, mood: Mood = 'normal', locked = false): HTMLElement {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * 2;
    canvas.className = locked ? 'portrait locked' : 'portrait';
    canvas.style.width = canvas.style.height = `${size}px`;
    const ctx = canvas.getContext('2d')!;
    drawCat(ctx, cat, { x: size * 0.95, y: size, r: size * 0.56, mood, time: 1 });
    return canvas;
  }

  private iconButton(name: Parameters<typeof icon>[0], label: string, action: () => void, cls = ''): HTMLElement {
    const el = this.button('', action, `tile ${cls}`);
    el.append(icon(name), h('span', {}, label));
    return el;
  }

  private view(screen: Exclude<Screen, 'playing'>): HTMLElement[] {
    const save = this.save;
    const wallet = () => h('div', { class: 'wallet' }, icon('fish') as HTMLElement, String(save.shards));
    const panel = (title: TextKey, ...children: HTMLElement[]) => {
      const back = this.button('', () => this.toMenu(), 'round');
      back.append(icon('back'));
      return [h('header', {}, back, h('h2', {}, t(title)), wallet()), h('div', { class: 'panel' }, ...children)];
    };
    const refresh = () => {
      this.persist();
      this.show(screen);
    };
    const nextCat = () => {
      const missing = fishToNextCat(save);
      return missing === null ? '' : missing === 0 ? t('catReady') : t('nextCat', missing);
    };

    switch (screen) {
      case 'menu': {
        const gift = giftState(save).available;
        const claimable = save.missions.some((m) => m.progress >= m.target);
        const play = this.button(t('play'), () => this.start(false), 'green huge');
        play.prepend(icon('play'));
        const daily = this.button(
          save.dailyDay === dayKey() ? `${t('daily')} · ${save.dailyBest}` : t('daily'),
          () => this.start(true),
          'orange',
        );
        daily.prepend(icon('calendar'));
        return [
          h('div', { class: 'topbar' }, h('div', { class: 'pill' }, `★ ${save.best}`), wallet()),
          h('div', { class: 'logo' }, h('h1', {}, 'YUMAK'), h('p', {}, t('tagline'))),
          h(
            'div',
            { class: 'bottom' },
            play,
            daily,
            h(
              'nav',
              {},
              this.iconButton('cat', t('shop'), () => this.show('shop'), fishToNextCat(save) === 0 ? 'dot' : ''),
              this.iconButton('list', t('missions'), () => this.show('missions'), claimable ? 'dot' : ''),
              this.iconButton('gift', t('gift'), () => this.show('gift'), gift ? 'dot' : ''),
              this.iconButton('gear', t('settings'), () => this.show('settings')),
            ),
          ),
        ];
      }

      case 'revive': {
        const bar = h('div', { class: 'countdown' }, h('i'));
        bar.firstElementChild!.addEventListener('animationend', () => {
          if (this.screen === 'revive' && !this.busy) this.finishRun();
        });
        const rescue = this.button(
          '',
          () =>
            void this.exclusive(async () => {
              bar.remove();
              if (await this.watchRewarded()) {
                revive(this.world);
                this.renderer.reset(this.world);
                this.show('playing');
              } else this.finishRun();
            }),
          'green huge',
        );
        rescue.append(icon('play'), h('span', {}, t('revive'), h('small', {}, t('watchAd'))));
        return [
          h(
            'div',
            { class: 'modal' },
            this.portrait(catById(save.skin), 120, 'wet'),
            h('div', { class: 'big-score' }, String(this.world.score)),
            bar,
            rescue,
            this.button(t('skip'), () => this.finishRun(), 'link'),
          ),
        ];
      }

      case 'over': {
        const { newBest, reward, doubled } = this.result;
        const bonus = runReward(this.summary());
        const earned = h('div', { class: 'earned' }, icon('fish') as HTMLElement, `+${doubled ? reward * 2 : reward}`);
        const menu = this.button(t('menu'), () => void this.leaveResults(() => this.toMenu()), 'link');
        return [
          wallet(),
          h(
            'div',
            { class: 'modal' },
            this.portrait(catById(save.skin), 110, newBest ? 'happy' : 'wet'),
            h('div', { class: newBest ? 'ribbon gold' : 'ribbon' }, newBest ? t('newBest') : t('score')),
            h('div', { class: 'big-score' }, String(this.world.score)),
            h('p', {}, `${t('best')}: ${save.best}`),
            earned,
            h('p', { class: 'hint' }, nextCat()),
          ),
          h(
            'div',
            { class: 'bottom' },
            !doubled && bonus > 0
              ? this.button(
                  `▶ ${t('double')}`,
                  () =>
                    void this.exclusive(async () => {
                      if (await this.watchRewarded()) {
                        save.shards += reward;
                        this.result.doubled = true;
                        refresh();
                      }
                    }),
                  'orange',
                )
              : null,
            this.button(t('again'), () => void this.leaveResults(() => this.retry()), 'green huge'),
            menu,
          ),
        ];
      }

      case 'shop': {
        const cats = CATS.map((cat) => {
          const owned = save.owned.includes(cat.id);
          const selected = save.skin === cat.id;
          const locked = !owned && (cat.premium || save.shards < cat.price);
          const label = selected ? t('selected') : owned ? t('select') : cat.premium ? '★' : String(cat.price);
          const action = this.button(
            label,
            () => {
              if (buyOrSelectCat(save, cat.id)) refresh();
            },
            owned ? (selected ? 'green small' : 'blue small') : 'orange small',
            locked,
          );
          if (!owned && !cat.premium) action.prepend(icon('fish'));
          return h(
            'div',
            { class: selected ? 'card selected' : 'card' },
            this.portrait(cat, 86, selected ? 'happy' : 'normal', !owned),
            h('b', {}, t(cat.name)),
            action,
          );
        });
        const products = (['remove_ads', 'starter_pack', 'shards_small', 'shards_large'] as ProductId[]).map((id) => {
          const bought =
            (id === 'remove_ads' && save.removeAds) || (id === 'starter_pack' && save.owned.includes('astro'));
          const label = PRODUCT_LABELS[id]();
          return this.button(
            bought ? `${label} ✓` : this.store.available ? label : `${label} · ${t('soon')}`,
            () =>
              void this.exclusive(async () => {
                if (await this.store.purchase(id)) {
                  grantProduct(save, id);
                  refresh();
                }
              }),
            'blue',
            bought || !this.store.available,
          );
        });
        return panel('shop', h('div', { class: 'grid' }, ...cats), ...products);
      }

      case 'missions':
        return panel(
          'missions',
          ...save.missions.map((m, i) => {
            const key = ({ score: 'mScore', perfect: 'mPerfect', shard: 'mShard', fever: 'mFever', runs: 'mRuns' } as const)[
              m.kind
            ];
            const fill = h('i');
            fill.style.width = `${(m.progress / m.target) * 100}%`;
            const claim = this.button(
              String(m.reward),
              () => {
                if (claimMission(save, i)) refresh();
              },
              'green small',
              m.progress < m.target,
            );
            claim.prepend(icon('fish'));
            return h(
              'div',
              { class: 'row' },
              h('div', {}, h('b', {}, t(key, m.target)), h('div', { class: 'meter' }, fill), h('small', {}, `${m.progress}/${m.target}`)),
              claim,
            );
          }),
        );

      case 'gift': {
        const state = giftState(save);
        return panel(
          'gift',
          h(
            'div',
            { class: 'grid' },
            ...GIFT_REWARDS.map((amount, i) => {
              const done = i < state.day || (!state.available && i === state.day);
              return h(
                'div',
                { class: `card ${state.available && i === state.day ? 'selected' : ''} ${done ? 'done' : ''}` },
                h('span', {}, `${t('day')} ${i + 1}`),
                icon('fish') as HTMLElement,
                h('b', {}, String(amount)),
              );
            }),
          ),
          this.button(
            state.available ? t('claim') : t('comeBack'),
            () => {
              if (claimGift(save)) refresh();
            },
            'green huge',
            !state.available,
          ),
        );
      }

      case 'settings': {
        const toggle = (key: 'sound' | 'music' | 'haptics') =>
          this.button(
            `${t(key)}: ${t(save[key] ? 'on' : 'off')}`,
            () => {
              save[key] = !save[key];
              if (key === 'music') this.feedback.setMusic(save.music);
              else this.feedback[key] = save[key];
              refresh();
            },
            save[key] ? 'green' : 'blue',
          );
        const rows = [toggle('sound'), toggle('music'), toggle('haptics')];
        if (this.ads.privacyOptionsRequired()) {
          rows.push(this.button(t('privacy'), () => void this.ads.showPrivacyOptions(), 'blue'));
        }
        return panel('settings', ...rows);
      }
    }
  }
}
