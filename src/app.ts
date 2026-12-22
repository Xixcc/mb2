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
  buyOrSelectSkin,
  claimGift,
  claimMission,
  dayKey,
  fillMissions,
  giftState,
  runReward,
  type RunSummary,
} from './meta/progress';
import { writeSave, type SaveData } from './meta/save';
import { SKINS, skinById } from './meta/skins';
import { Renderer } from './render/renderer';
import { shouldShowInterstitial } from './services/adPolicy';
import type { Ads } from './services/ads';
import { Feedback } from './services/feedback';
import { grantProduct, type ProductId, type Store } from './services/iap';
import { h } from './ui/dom';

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
      this.accumulator += dt;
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
    this.renderer.draw(this.world, skinById(this.save.skin), dt);
    this.updateHud();
    requestAnimationFrame(this.frame);
  };

  private handle(events: GameEvent[]): void {
    const skin = skinById(this.save.skin);
    for (const e of events) {
      if (e.type === 'release') this.feedback.release();
      else if (e.type === 'capture') {
        this.feedback.capture(e.combo);
        this.renderer.burst(e.x, e.y, skin.trail, e.perfect ? 26 : 10);
        this.renderer.popup(e.x, e.y + 30, e.perfect ? `${t('perfect')} +${e.points}` : `+${e.points}`, skin.color);
        if (e.perfect) this.renderer.addShake(5);
      } else if (e.type === 'fever') {
        this.feedback.fever();
        this.renderer.popup(CONFIG.width / 2, this.world.spark.y + 90, t('fever'), '#ffe45e');
        this.renderer.addShake(10);
      } else if (e.type === 'shard') {
        this.feedback.shard();
        this.renderer.burst(e.x, e.y, '#ffe45e', 8, 140);
      } else if (e.type === 'break') this.renderer.burst(e.x, e.y, '#ff6b3d', 18);
      else if (e.type === 'death') {
        this.feedback.death();
        this.renderer.burst(e.x, e.y, skin.color, 50, 320);
        this.renderer.addShake(18);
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
    const fever = this.world.feverLeft > 0;
    const combo = fever ? `${t('fever')} 2x` : this.world.combo > 1 ? `COMBO ${this.world.combo}` : '';
    this.hud.children[0].textContent = String(this.world.score);
    this.hud.children[1].textContent = combo;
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

  private view(screen: Exclude<Screen, 'playing'>): HTMLElement[] {
    const save = this.save;
    const wallet = () => h('div', { class: 'wallet' }, `◆ ${save.shards}`);
    const back = () => this.button(t('back'), () => this.toMenu(), 'primary');
    const panel = (title: TextKey, ...children: HTMLElement[]) => [
      wallet(),
      h('div', { class: 'panel' }, h('h2', {}, t(title)), ...children),
      h('div', { class: 'bottom' }, back()),
    ];
    const refresh = () => {
      this.persist();
      this.show(screen);
    };

    switch (screen) {
      case 'menu': {
        const gift = giftState(save).available;
        const claimable = save.missions.some((m) => m.progress >= m.target);
        return [
          wallet(),
          h('div', { class: 'title' }, h('h1', {}, 'VOLTIK'), h('p', {}, t('tagline'))),
          h('div', { class: 'tap-hint' }, t('play')),
          h(
            'div',
            { class: 'bottom' },
            h('p', { class: 'best' }, `${t('best')}: ${save.best}`),
            this.button(
              save.dailyDay === dayKey() ? `${t('daily')} · ${save.dailyBest}` : t('daily'),
              () => this.start(true),
              'accent',
            ),
            h(
              'nav',
              {},
              this.button(t('shop'), () => this.show('shop')),
              this.button(t('missions'), () => this.show('missions'), claimable ? 'dot' : ''),
              this.button(t('gift'), () => this.show('gift'), gift ? 'dot' : ''),
              this.button(t('settings'), () => this.show('settings')),
            ),
          ),
        ];
      }

      case 'revive': {
        const bar = h('div', { class: 'countdown' });
        bar.addEventListener('animationend', () => {
          if (this.screen === 'revive' && !this.busy) this.finishRun();
        });
        return [
          h('div', { class: 'title' }, h('h1', {}, String(this.world.score))),
          h(
            'div',
            { class: 'bottom' },
            bar,
            this.button(
              `▶ ${t('revive')}`,
              () =>
                void this.exclusive(async () => {
                  bar.remove();
                  if (await this.watchRewarded()) {
                    revive(this.world);
                    this.renderer.reset(this.world);
                    this.show('playing');
                  } else this.finishRun();
                }),
              'primary',
            ),
            this.button(t('skip'), () => this.finishRun()),
          ),
        ];
      }

      case 'over': {
        const { newBest, reward, doubled } = this.result;
        const bonus = runReward(this.summary());
        return [
          wallet(),
          h(
            'div',
            { class: 'title' },
            h('p', {}, newBest ? t('newBest') : t('score')),
            h('h1', {}, String(this.world.score)),
            h('p', {}, `${t('best')}: ${save.best}  ·  +${doubled ? reward * 2 : reward} ◆`),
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
                  'accent',
                )
              : null,
            this.button(t('again'), () => void this.leaveResults(() => this.retry()), 'primary big'),
            this.button(t('menu'), () => void this.leaveResults(() => this.toMenu())),
          ),
        ];
      }

      case 'shop': {
        const skins = SKINS.map((skin) => {
          const owned = save.owned.includes(skin.id);
          const label =
            save.skin === skin.id ? t('selected') : owned ? t('select') : skin.premium ? '★' : `◆ ${skin.price}`;
          const dot = h('i', {});
          dot.style.background = skin.color;
          dot.style.boxShadow = `0 0 16px 6px ${skin.trail}`;
          const locked = !owned && (skin.premium || save.shards < skin.price);
          return h(
            'div',
            { class: 'card' },
            dot,
            h('span', {}, skin.name),
            this.button(
              label,
              () => {
                if (buyOrSelectSkin(save, skin.id)) refresh();
              },
              '',
              locked,
            ),
          );
        });
        const products = (['remove_ads', 'starter_pack', 'shards_small', 'shards_large'] as ProductId[]).map((id) => {
          const bought =
            (id === 'remove_ads' && save.removeAds) || (id === 'starter_pack' && save.owned.includes('comet'));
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
            '',
            bought || !this.store.available,
          );
        });
        return panel('shop', h('div', { class: 'grid' }, ...skins), ...products);
      }

      case 'missions':
        return panel(
          'missions',
          ...save.missions.map((m, i) => {
            const key = ({ score: 'mScore', perfect: 'mPerfect', shard: 'mShard', fever: 'mFever', runs: 'mRuns' } as const)[
              m.kind
            ];
            return h(
              'div',
              { class: 'row' },
              h('span', {}, t(key, m.target), h('small', {}, `${m.progress}/${m.target} · ◆ ${m.reward}`)),
              this.button(
                t('claim'),
                () => {
                  if (claimMission(save, i)) refresh();
                },
                '',
                m.progress < m.target,
              ),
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
                { class: `card ${state.available && i === state.day ? 'today' : ''} ${done ? 'done' : ''}` },
                h('span', {}, `${t('day')} ${i + 1}`),
                h('b', {}, `◆ ${amount}`),
              );
            }),
          ),
          this.button(
            state.available ? t('claim') : t('comeBack'),
            () => {
              if (claimGift(save)) refresh();
            },
            'accent',
            !state.available,
          ),
        );
      }

      case 'settings': {
        const toggle = (key: 'sound' | 'haptics') =>
          this.button(`${t(key)}: ${t(save[key] ? 'on' : 'off')}`, () => {
            save[key] = !save[key];
            this.feedback[key] = save[key];
            refresh();
          });
        const rows = [toggle('sound'), toggle('haptics')];
        if (this.ads.privacyOptionsRequired()) {
          rows.push(this.button(t('privacy'), () => void this.ads.showPrivacyOptions()));
        }
        return panel('settings', ...rows);
      }
    }
  }
}
