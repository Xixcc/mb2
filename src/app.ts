import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { botMove } from './core/bot';
import {
  FILLINGS, INGREDIENTS, TUNING, dayEvent, dayPlan, unlockDay, type DayEvent, type Ingredient,
} from './core/config';
import { seedFromString } from './core/rng';
import {
  addItem,
  createShift,
  grillState,
  itemCount,
  matchingSlot,
  revive,
  serve,
  step,
  tapGrill,
  trash,
  useBooster,
  type Booster,
  type Customer,
  type Shift,
  type ShiftEvent,
} from './core/shift';
import {
  AWNINGS, BOOSTERS, UPGRADES, VENUES, affordable, awningById, nextVenue, perksFor, unlocks, venueAt,
  type Unlock, type Upgrade,
} from './meta/catalog';
import { t, type TextKey } from './meta/i18n';
import {
  ACHIEVEMENTS, CHEST_STARS, FRIEND_LEVELS, REGULARS, achievementState, addFriends, chestReady, chestReward,
  claimAchievement, claimChest, friendLevel, goalsFor, metGoals, totalStars, type FriendUp, type Goal,
} from './meta/goals';
import {
  GIFT_REWARDS,
  addBooster,
  applyShift,
  buyBooster,
  buyOrSelectAwning,
  buyUpgrade,
  claimGift,
  claimMission,
  dayKey,
  fillMissions,
  giftState,
  moveVenue,
} from './meta/progress';
import { writeSave, type SaveData } from './meta/save';
import { shouldShowInterstitial } from './services/adPolicy';
import type { Ads } from './services/ads';
import { Feedback } from './services/feedback';
import { grantProduct, type Grant, type ProductId, type Store } from './services/iap';
import { food, icon, person, spit, type Mood } from './ui/art';
import type { Face } from './core/shift';
import { h } from './ui/dom';

const EVENT_TEXT: Record<DayEvent, [TextKey, TextKey]> = { mac: ['eMac', 'eMacD'], teftis: ['eTeftis', 'eTeftisD'] };

/** Ekipmanın simgesi, çalışanın yüzü. */
const CREW_FACE: Partial<Record<Upgrade['id'], Face>> = { cirak: 'cocuk', cayci: 'abla', izgaraci: 'usta' };

function upgradeArt(id: Upgrade['id']): HTMLElement {
  const face = CREW_FACE[id];
  const el = face ? person(face, 'happy') : id === 'ocak' ? icon('flame') : id === 'doner' ? spit() : null;
  return h('span', { class: 'who' }, el as unknown as HTMLElement | null);
}

const GOAL_TEXT: Record<Goal['id'], TextKey> = {
  finish: 'gFinish', noLoss: 'gNoLoss', fast: 'gFast', clean: 'gClean', crispy: 'gCrispy',
};
const goalText = (g: Goal): string => t(GOAL_TEXT[g.id], g.target);

const FACE_KEY = (face: Face) => (face[0].toUpperCase() + face.slice(1)) as Capitalize<Face>;
const regularName = (face: Face): string => t(`r${FACE_KEY(face)}`);
const regularLine = (face: Face, level: number): string => t(`s${FACE_KEY(face)}${level as 1 | 2 | 3}`);

const unlockName = (u: Unlock): string => (u.level > 1 ? `${t(u.name)} ${u.level}` : t(u.name));

type Screen = 'home' | 'play' | 'pause' | 'revive' | 'end' | 'shop' | 'map' | 'book' | 'missions' | 'gift' | 'settings';

const PRODUCT_LABELS: Record<ProductId, () => string> = {
  remove_ads: () => t('removeAds'),
  starter_pack: () => t('starter'),
  coins_small: () => `500 ${t('coins')}`,
  coins_large: () => `3000 ${t('coins')}`,
};

/** Ekrandaki bir müşteri: her karede yeniden çizmek yerine yalnızca değişen kısmı güncelle. */
interface Seat {
  root: HTMLElement;
  bar?: HTMLElement;
  portrait?: HTMLElement;
  id: number;
  mood: Mood;
}

interface Stage {
  seats: Seat[];
  coins: HTMLElement;
  hearts: HTMLElement;
  left: HTMLElement;
  banner: HTMLElement;
  bread: HTMLElement;
  spit: Element;
  serve: HTMLElement;
  grills: { button: HTMLElement; fill: HTMLElement; content: HTMLElement; filled: boolean }[];
  boosters: Record<Booster, HTMLElement>;
  crew: Partial<Record<'cirak' | 'cayci' | 'izgaraci', HTMLElement>>;
  buttons: Map<Ingredient, HTMLElement>;
}

export class Game {
  private feedback = new Feedback();
  private screen: Screen = 'home';
  private shift: Shift | null = null;
  private stage: Stage | null = null;
  private last = 0;
  private screenShownAt = 0;
  private shiftsSinceAd = 0;
  private lastAdAt = performance.now();
  private watchedRewarded = false;
  private busy = false;
  private result: { newBest: boolean; doubled: boolean; advanced: boolean; met: boolean[]; ups: FriendUp[] } =
    { newBest: false, doubled: false, advanced: false, met: [], ups: [] };
  private autoplay = import.meta.env.DEV && new URLSearchParams(location.search).has('autoplay');
  private autoWait = 0;
  private timeScale = 1;

  constructor(
    private root: HTMLElement,
    private save: SaveData,
    private ads: Ads,
    private store: Store,
  ) {
    this.feedback.sound = save.sound;
    this.feedback.haptics = save.haptics;
    this.feedback.setMusic(save.music);
    fillMissions(save);
    window.addEventListener('pointerdown', () => this.feedback.unlock());
    document.addEventListener('visibilitychange', () => {
      this.last = 0;
      if (document.hidden && this.screen === 'play') this.show('pause');
    });
    if (Capacitor.isNativePlatform()) {
      void NativeApp.addListener('backButton', () => {
        if (this.busy) return;
        if (this.screen === 'home') void NativeApp.exitApp();
        else if (this.screen === 'play') this.show('pause');
        else if (this.screen === 'pause') this.show('play');
        else if (this.screen === 'revive') this.finishShift();
        else this.show('home');
      });
    }
    this.show('home');
    // Reklam kaldırma gibi eski satın almalar ve yarım kalanlar açılışta teslim edilir.
    void store.init(this.grant).then(() => {
      if (this.screen === 'shop') this.show('shop');
    });
    requestAnimationFrame(this.frame);
  }

  private grant: Grant = async (id, fresh) => {
    grantProduct(this.save, id, fresh);
    await writeSave(this.save);
  };

  /** Yalnızca test sayfasının (--mode playtest) kullandığı kapı. */
  testApi() {
    return {
      shift: () => this.shift,
      save: this.save,
      setAutoplay: (on: boolean) => (this.autoplay = on),
      setTimeScale: (scale: number) => (this.timeScale = scale),
      refresh: () => {
        this.persist();
        if (this.screen !== 'play' && this.screen !== 'pause') this.show(this.screen);
      },
      start: () => this.start(false),
    };
  }

  // ---- oyun döngüsü ----

  private start(night: boolean, day = this.save.day): void {
    const seed = night ? seedFromString(dayKey()) : Date.now() | 0;
    this.shift = createShift(day, seed, perksFor(this.save.upgrades, this.save.venue), night);
    this.watchedRewarded = false;
    this.stage = null;
    this.show('play');
    if (night) return;
    const event = dayEvent(day);
    if (event) this.banner(t(EVENT_TEXT[event][0]), 'fever');
    else this.banner(`★ ${goalText(goalsFor(day)[2])}`, 'goal');
    if (day === TUNING.grillFromDay) this.toast(t('grillNew'));
    else if (day === unlockDay('ekmek')) this.toast(t('loafNew'));
  }

  private frame = (now: number): void => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    if (this.screen === 'play' && this.shift && !this.busy) {
      if (this.autoplay && (this.autoWait += dt * this.timeScale) > 0.4) {
        this.autoWait = 0;
        this.handle(botMove(this.shift));
      }
      this.handle(step(this.shift, dt * this.timeScale));
      if (this.screen === 'play') this.update();
    }
    requestAnimationFrame(this.frame);
  };

  private act(run: (shift: Shift) => ShiftEvent[]): void {
    if (this.screen !== 'play' || !this.shift) return;
    this.handle(run(this.shift));
    if (this.screen === 'play') this.update();
  }

  private handle(events: ShiftEvent[]): void {
    const stage = this.stage;
    for (const e of events) {
      if (e.type === 'add') {
        this.feedback.add(itemCount(this.shift!.build));
        if (e.item === 'et') this.pulse(stage?.spit, 'slice');
        this.drawBread();
      } else if (e.type === 'trash') {
        this.feedback.trash();
        this.drawBread();
      } else if (e.type === 'arrive') this.feedback.arrive();
      else if (e.type === 'served') {
        this.feedback.serve(e.fast, e.combo);
        const seat = stage?.seats[e.slot];
        if (seat) {
          this.float(seat.root, `+${e.pay}`, 'gold');
          this.leaving(seat, e.customer, 'happy');
        }
        if (e.crispy) this.banner(t('crispy'), 'good');
        else if (e.fast) this.banner(t('fast') + (e.combo > 1 ? ` x${e.combo}` : ''), 'good');
        this.pulse(stage?.bread, 'fly');
        this.drawBread();
      } else if (e.type === 'wrong') {
        this.feedback.wrong();
        this.banner(t('wrong'), 'bad');
        this.pulse(this.root, 'shake');
        this.drawBread();
      } else if (e.type === 'left') {
        this.feedback.angry();
        const seat = stage?.seats[e.slot];
        if (seat) this.leaving(seat, e.customer, 'angry');
        this.banner(t('left'), 'bad');
        this.pulse(this.root, 'shake');
      } else if (e.type === 'grill') {
        this.feedback.sizzle();
        this.drawBread();
      } else if (e.type === 'ready') this.feedback.ding();
      else if (e.type === 'burnt') {
        this.feedback.wrong();
        this.banner(t('burnt'), 'bad');
      } else if (e.type === 'raw') this.banner(t('rawWait'), 'good');
      else if (e.type === 'wasted') {
        this.feedback.trash();
        this.banner(t('wasted'), 'bad');
      } else if (e.type === 'full') this.banner(t('grillFull'), 'bad');
      else if (e.type === 'boost') this.feedback.ding();
      else if (e.type === 'helper') this.pulse(stage?.crew.cirak, 'work');
      else if (e.type === 'tea') {
        this.feedback.ding();
        this.pulse(stage?.crew.cayci, 'work');
        const seat = stage?.seats[e.slot];
        if (seat) this.float(seat.root, '', 'tea-float', 'tea');
      } else if (e.type === 'fever') {
        this.feedback.fever();
        this.banner(t('fever'), 'fever');
      } else if (e.type === 'end') {
        if (!e.won && !this.shift!.revived) this.show('revive');
        else this.finishShift();
      }
    }
  }

  private finishShift(): void {
    const s = this.shift!;
    const dayBefore = this.save.day;
    const applied = applyShift(this.save, {
      day: s.day,
      crispy: s.crispy,
      earned: s.earned,
      served: s.served,
      fastServes: s.fastServes,
      fevers: s.fevers,
      won: s.won,
      endless: s.endless,
      today: dayKey(),
    });
    const met = s.endless ? [] : metGoals(s);
    const count = met.filter(Boolean).length;
    if (count > (this.save.stars[s.day] ?? 0)) this.save.stars = { ...this.save.stars, [s.day]: count };
    const ups = addFriends(this.save, s.faces);
    this.result = { ...applied, doubled: false, advanced: this.save.day > dayBefore, met, ups };
    this.shiftsSinceAd++;
    this.persist();
    this.show('end');
  }

  private persist(): void {
    void writeSave(this.save);
  }

  // ---- reklam ----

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

  private async leaveResults(next: () => void): Promise<void> {
    await this.exclusive(async () => {
      const show = shouldShowInterstitial({
        totalRuns: this.save.shifts,
        runsSinceAd: this.shiftsSinceAd,
        msSinceAd: performance.now() - this.lastAdAt,
        runSeconds: this.shift?.time ?? 0,
        removeAds: this.save.removeAds,
        watchedRewarded: this.watchedRewarded,
      });
      if (!show) return;
      await this.ads.showInterstitial();
      this.shiftsSinceAd = 0;
      this.lastAdAt = performance.now();
    });
    next();
  }

  // ---- oyun sahnesi ----

  private buildStage(): HTMLElement {
    const s = this.shift!;
    const awning = awningById(this.save.awning);
    const coins = h('span', {});
    const hearts = h('div', { class: 'hearts' });
    const left = h('div', { class: 'left' });
    const banner = h('div', { class: 'banner' });
    const pause = h('button', { class: 'round', onClick: () => this.show('pause') }, '❚❚');
    const seats: Seat[] = s.slots.map(() => ({ root: h('div', { class: 'seat' }), id: 0, mood: 'happy' }));
    const bread = h('div', { class: 'bread' });
    const spitArt = spit();
    const spitButton = this.tapButton('spit-button', () => this.act((x) => addItem(x, 'et')));
    spitButton.append(spitArt);

    const buttons = new Map<Ingredient, HTMLElement>();
    const open = dayPlan(s.endless ? 99 : s.day).ingredients;
    const pad = h(
      'div',
      { class: 'pad' },
      ...FILLINGS.map((item) => {
        const unlocked = open.includes(item);
        const b = this.tapButton(`item ${unlocked ? '' : 'locked'}`, () => this.act((x) => addItem(x, item)));
        b.append(food(item), h('span', {}, unlocked ? t(item) : `${t('day')} ${unlockDay(item)}`));
        if (unlocked) buttons.set(item, b);
        else b.setAttribute('disabled', '');
        return b;
      }),
    );
    const bin = this.tapButton('bin', () => this.act(trash));
    bin.append(icon('trash'));
    const side = h('div', { class: 'side' });
    if (s.endless || s.day >= unlockDay('ekmek')) {
      const loaf = this.tapButton('loaf', () => this.act((x) => addItem(x, 'ekmek')));
      loaf.append(food('ekmek'));
      buttons.set('ekmek', loaf);
      side.append(loaf);
    }
    side.append(bin);
    const serveButton = this.tapButton('serve', () => this.act(serve));
    serveButton.textContent = t('serve');

    const stripes = h('div', { class: 'awning' });
    stripes.style.setProperty('--a', awning.a);
    stripes.style.setProperty('--b', awning.b);

    const hasGrill = s.endless || s.day >= TUNING.grillFromDay;
    const grills = (hasGrill ? s.grill : []).map((_, i) => {
      const fill = h('i');
      const content = h('div', { class: 'grill-food' });
      const button = this.tapButton('grill', () => this.act((x) => tapGrill(x, i)));
      button.append(content, h('div', { class: 'meter' }, fill));
      return { button, fill, content, filled: true };
    });
    const booster = (id: Booster, name: 'tea' | 'bolt') => {
      const b = this.tapButton(`boost ${id}`, () => {
        if ((this.save.boosters[id] ?? 0) <= 0 || !this.shift) return;
        const events = useBooster(this.shift, id);
        if (!events.length) return;
        addBooster(this.save, id, -1);
        this.persist();
        this.handle(events);
      });
      b.append(icon(name), h('b', {}));
      return b;
    };
    const boosters = { cay: booster('cay', 'tea'), cirak: booster('cirak', 'bolt') };
    const crew: Stage['crew'] = {};
    for (const id of ['cirak', 'cayci', 'izgaraci'] as const) {
      if ((this.save.upgrades[id] ?? 0) > 0) crew[id] = h('div', { class: `mate ${id}` }, upgradeArt(id));
    }

    this.stage = { crew, grills, boosters, seats, coins, hearts, left, banner, bread, spit: spitArt, serve: serveButton, buttons };
    const view = h(
      'div',
      { class: 'play' },
      h('div', { class: 'topbar' }, pause, h('div', { class: 'mid' }, hearts, left), h('div', { class: 'pill' }, icon('coin') as unknown as HTMLElement, coins)),
      stripes,
      h('div', { class: 'street' }, ...seats.map((x) => x.root), banner, h('div', { class: 'crew' }, ...Object.values(crew))),
      h('div', { class: 'counter' }, spitButton, bread, side),
      h('div', { class: 'extras' }, ...grills.map((g) => g.button), boosters.cay, boosters.cirak),
      pad,
      serveButton,
    );
    this.drawBread();
    return view;
  }

  /** click yerine pointerdown: hızlı oyunda gecikme hissedilmesin. */
  private tapButton(cls: string, action: () => void): HTMLElement {
    const b = h('button', { class: cls });
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!b.hasAttribute('disabled')) action();
    });
    return b;
  }

  private drawBread(): void {
    if (!this.stage || !this.shift) return;
    const items: Node[] = [];
    let index = 0;
    this.stage.bread.classList.toggle('loaf-bread', Boolean(this.shift.build.ekmek));
    const count = itemCount(this.shift.build) - (this.shift.build.ekmek ?? 0);
    for (const item of FILLINGS) {
      for (let n = 0; n < (this.shift.build[item] ?? 0); n++, index++) {
        const el = food(item, 'topping');
        const col = index % 4;
        const row = Math.floor(index / 4);
        el.style.left = `${8 + col * 21}%`;
        el.style.top = `${index < 4 && count <= 4 ? 24 : 6 + row * 44}%`;
        el.style.setProperty('--r', `${((index * 47) % 30) - 15}deg`);
        items.push(el);
      }
    }
    if (!items.length) items.push(h('p', {}, t('pickHint')));
    this.stage.bread.replaceChildren(...items);
  }

  private seatCustomer(seat: Seat, c: Customer): void {
    const bar = h('i');
    const portrait = h('div', { class: 'portrait' }, person(c.face, 'happy') as unknown as HTMLElement);
    const order = h('div', { class: 'order' });
    for (const item of INGREDIENTS) {
      const n = c.order[item];
      if (n) order.append(h('span', {}, food(item) as unknown as HTMLElement, n > 1 ? h('b', {}, `${n}`) : null));
    }
    const tag = c.kind === 'rush' ? t('rush') : c.kind === 'vip' ? t('vip') : '';
    const card = h(
      'button',
      { class: `customer ${c.kind}` },
      order,
      h('div', { class: 'meter' }, bar),
      portrait,
      c.grill ? h('span', { class: 'flame' }, icon('flame') as unknown as HTMLElement) : null,
      tag ? h('em', {}, tag) : null,
    );
    seat.root.replaceChildren(card);
    seat.bar = bar;
    seat.portrait = portrait;
    seat.id = c.id;
    seat.mood = 'happy';
  }

  private leaving(seat: Seat, c: Customer, mood: Mood): void {
    const ghost = h('div', { class: `ghost ${mood}` }, person(c.face, mood) as unknown as HTMLElement);
    seat.root.replaceChildren(ghost);
    seat.id = 0;
    setTimeout(() => ghost.remove(), 700);
  }

  private update(): void {
    const s = this.shift!;
    const stage = this.stage!;
    s.slots.forEach((c, i) => {
      const seat = stage.seats[i];
      if (!c) return;
      if (seat.id !== c.id) this.seatCustomer(seat, c);
      const ratio = Math.max(0, c.patience / c.maxPatience);
      seat.bar!.style.width = `${ratio * 100}%`;
      seat.bar!.style.background = ratio > 0.55 ? '#4cc46a' : ratio > 0.25 ? '#ffb627' : '#ff4d5e';
      const mood: Mood = ratio > 0.55 ? 'happy' : ratio > 0.25 ? 'ok' : 'angry';
      if (mood !== seat.mood) {
        seat.mood = mood;
        seat.portrait!.replaceChildren(person(c.face, mood));
      }
    });

    const match = matchingSlot(s);
    stage.seats.forEach((seat, i) => seat.root.classList.toggle('match', i === match));
    stage.serve.classList.toggle('ready', match >= 0);
    const toGrill = match >= 0 && s.slots[match]!.grill;
    stage.serve.classList.toggle('grilling', toGrill);
    const label = t(toGrill ? 'toGrill' : 'serve');
    if (stage.serve.textContent !== label) stage.serve.textContent = label;
    this.updateExtras(s);
    // Çırak kimin siparişiyle uğraşıyorsa kartında görünür.
    stage.seats.forEach((seat, i) => {
      const busy = s.helper !== null && s.slots[i]?.id === s.helper.id;
      seat.root.classList.toggle('helping', busy);
      if (busy) seat.root.style.setProperty('--p', `${(s.helper!.t / s.perks.helperWork) * 100}%`);
    });
    stage.crew.cirak?.style.setProperty('--p', `${s.helper ? (s.helper.t / s.perks.helperWork) * 100 : 0}%`);
    this.hint(s, match);

    const set = (el: HTMLElement, text: string) => {
      if (el.textContent !== text) el.textContent = text;
    };
    set(stage.coins, String(this.save.coins + s.earned));
    set(stage.left, s.endless ? t('served', s.served) : t('customers', s.remaining + s.slots.filter(Boolean).length));
    if (stage.hearts.childElementCount !== s.maxHearts || stage.hearts.dataset.n !== String(s.hearts)) {
      stage.hearts.dataset.n = String(s.hearts);
      stage.hearts.replaceChildren(
        ...Array.from({ length: s.maxHearts }, (_, i) => {
          const heart = icon('heart');
          if (i >= s.hearts) heart.classList.add('lost');
          return heart;
        }),
      );
    }
    this.root.classList.toggle('fever', s.feverLeft > 0);
  }

  private updateExtras(s: Shift): void {
    const stage = this.stage!;
    stage.grills.forEach((view, i) => {
      const wrap = s.grill[i];
      if (view.filled !== Boolean(wrap)) {
        view.filled = Boolean(wrap);
        if (!wrap) view.content.replaceChildren(icon('flame'), h('span', {}, t('grill')));
        else {
          const items = INGREDIENTS.filter((item) => wrap.order[item]).slice(0, 4);
          view.content.replaceChildren(...items.map((item) => food(item)));
        }
      }
      const state = wrap ? grillState(wrap) : 'empty';
      view.button.dataset.state = state;
      const ratio = !wrap
        ? 0
        : state === 'raw'
          ? wrap.t / wrap.cook
          : Math.max(0, 1 - (wrap.t - wrap.cook) / TUNING.grillWindow);
      view.fill.style.width = `${ratio * 100}%`;
    });
    for (const id of ['cay', 'cirak'] as const) {
      const count = this.save.boosters[id] ?? 0;
      const el = stage.boosters[id];
      el.lastElementChild!.textContent = String(count);
      el.classList.toggle('empty', count <= 0);
    }
  }

  /** İlk gün öğretici: sıradaki düğme zıplar, yazı okutmadan öğretir. */
  private hint(s: Shift, match: number): void {
    const stage = this.stage!;
    const target = !s.endless && s.day === 1 ? s.slots.find(Boolean) : undefined;
    const next = target && match < 0 ? INGREDIENTS.find((i) => (s.build[i] ?? 0) < (target.order[i] ?? 0)) : undefined;
    for (const [item, button] of stage.buttons) button.classList.toggle('hint', item === next);
  }

  // ---- küçük efektler ----

  private pulse(el: Element | undefined | null, cls: string): void {
    if (!el) return;
    el.classList.remove(cls);
    void el.getBoundingClientRect(); // animasyonu baştan başlat
    el.classList.add(cls);
  }

  private float(anchor: HTMLElement, text: string, cls: string, name: 'coin' | 'tea' = 'coin'): void {
    const el = h('div', { class: `float ${cls}` }, icon(name) as unknown as HTMLElement, text);
    anchor.parentElement!.append(el);
    el.style.left = `${anchor.offsetLeft + anchor.offsetWidth / 2}px`;
    setTimeout(() => el.remove(), 900);
  }

  private banner(text: string, cls: string): void {
    if (!this.stage) return;
    this.stage.banner.textContent = text;
    this.stage.banner.className = 'banner';
    this.pulse(this.stage.banner, cls);
  }

  private toast(message: string): void {
    const el = h('div', { class: 'toast' }, message);
    document.body.append(el);
    setTimeout(() => el.remove(), 1600);
  }

  // ---- ekranlar ----

  private show(screen: Screen): void {
    const from = this.screen;
    this.screen = screen;
    this.screenShownAt = performance.now();
    this.last = 0;
    this.root.dataset.screen = screen;
    this.root.dataset.venue = String(this.save.venue);
    if (screen !== 'play' && screen !== 'pause') this.root.classList.remove('fever');
    this.root.querySelector('.overlay')?.remove();

    if (screen === 'play') {
      if (!this.stage || from !== 'pause') {
        // ikinci şans sonrası da sahne yeniden kurulur
        this.root.replaceChildren(this.buildStage());
        this.update();
      }
      return;
    }
    if (screen === 'pause' || screen === 'revive') {
      this.root.append(h('div', { class: 'overlay' }, ...this.view(screen)));
      return;
    }
    this.stage = null;
    this.root.replaceChildren(h('div', { class: `page ${screen}` }, ...this.view(screen)));
  }

  private button(label: string, action: () => void, cls = '', disabled = false): HTMLElement {
    return h(
      'button',
      {
        class: cls,
        disabled,
        onClick: () => {
          // Hızlı oyun dokunuşları yeni ekrandaki düğmeye taşmasın.
          if (this.busy || performance.now() - this.screenShownAt < 350) return;
          action();
        },
      },
      label,
    );
  }

  private view(screen: Exclude<Screen, 'play'>): HTMLElement[] {
    const save = this.save;
    const art = (el: Element) => el as unknown as HTMLElement;
    const wallet = () => h('div', { class: 'pill wallet' }, art(icon('coin')), String(save.coins));
    const tile = (name: Parameters<typeof icon>[0], label: TextKey, target: Screen, dot: boolean) => {
      const b = this.button('', () => this.show(target), `tile ${dot ? 'dot' : ''}`);
      b.append(icon(name), h('span', {}, t(label)));
      return b;
    };
    const panel = (title: TextKey, ...children: HTMLElement[]) => {
      const back = this.button('', () => this.show('home'), 'round');
      back.append(icon('back'));
      return [h('header', {}, back, h('h2', {}, t(title)), wallet()), h('div', { class: 'panel' }, ...children)];
    };
    const refresh = () => {
      this.persist();
      this.show(screen);
    };

    switch (screen) {
      case 'home': {
        const gift = giftState(save).available;
        const claimable =
          save.missions.some((m) => m.progress >= m.target) ||
          ACHIEVEMENTS.some((a) => {
            const x = achievementState(save, a);
            return x.target !== undefined && x.value >= x.target;
          });
        const gear = this.button('', () => this.show('settings'), 'round');
        gear.append(icon('gear'));
        const venueNext = nextVenue(save.venue);
        const canMove = venueNext !== undefined && save.day >= venueNext.day && save.coins >= venueNext.price;
        const canBuy = canMove || UPGRADES.some((u) => affordable(u, save.upgrades, save.day, save.coins));
        const hired = UPGRADES.filter((u) => u.group !== 'shop' && (save.upgrades[u.id] ?? 0) > 0);
        const upcoming = unlocks().find((u) => u.day > save.day);
        const awning = awningById(save.awning);
        const stripes = h('div', { class: 'awning' });
        stripes.style.setProperty('--a', awning.a);
        stripes.style.setProperty('--b', awning.b);
        const open = this.button(t('openShop'), () => this.start(false), 'green huge');
        const event = dayEvent(save.day);
        open.append(h('small', {}, event ? `${t('dayN', save.day)} · ${t(EVENT_TEXT[event][0])}` : t('dayN', save.day)));
        const unlocked = save.day > 3;
        const night = this.button(
          unlocked
            ? `${t('nightShift')}${save.nightDay === dayKey() ? ` · ${save.nightToday}` : ''}`
            : t('nightLocked'),
          () => this.start(true),
          'purple',
          !unlocked,
        );
        night.prepend(icon('moon'));
        return [
          h('div', { class: 'topbar' }, gear, h('div', { class: 'pill' }, art(icon('star')), `${totalStars(save)}`), wallet()),
          h('div', { class: 'sign' }, h('h1', {}, 'DÜRÜMCÜ'), h('p', {}, t(venueAt(save.venue).name))),
          stripes,
          h(
            'div',
            { class: 'hero' },
            art(person('teyze', 'happy')),
            art(spit()),
            art(person('amca', 'happy')),
          ),
          h('div', { class: 'front' }),
          h('div', { class: 'team' }, ...hired.map((u) => upgradeArt(u.id))),
          h(
            'div',
            { class: 'bottom' },
            upcoming ? h('p', { class: 'next-crew' }, t('nextCrew', unlockName(upcoming), upcoming.day)) : null,
            event ? h('p', { class: 'event' }, t(EVENT_TEXT[event][1])) : null,
            open,
            night,
            h(
              'nav',
              {},
              tile('shop', 'dukkan', 'shop', canBuy),
              tile('map', 'map', 'map', chestReady(save)),
              tile('book', 'book', 'book', false),
              tile('list', 'missions', 'missions', claimable),
              tile('gift', 'gift', 'gift', gift),
            ),
          ),
        ];
      }

      case 'pause':
        return [
          h(
            'div',
            { class: 'modal' },
            h('h2', {}, t('paused')),
            this.shift!.endless
              ? null
              : h('ul', { class: 'goals' }, ...goalsFor(this.shift!.day).map((g) => h('li', {}, `★ ${goalText(g)}`))),
            this.button(t('resume'), () => this.show('play'), 'green huge'),
            this.button(
              t('quit'),
              () => {
                this.shift!.over = true;
                this.finishShift();
              },
              'link',
            ),
          ),
        ];

      case 'revive': {
        const bar = h('i');
        bar.addEventListener('animationend', () => {
          if (this.screen === 'revive' && !this.busy) this.finishShift();
        });
        const meter = h('div', { class: 'countdown' }, bar);
        const again = this.button(
          t('revive'),
          () =>
            void this.exclusive(async () => {
              meter.remove();
              if (await this.watchRewarded()) {
                revive(this.shift!);
                this.stage = null;
                this.show('play');
              } else this.finishShift();
            }),
          'green huge',
        );
        again.append(h('small', {}, t('watchAd')));
        return [
          h(
            'div',
            { class: 'modal' },
            h('h2', {}, t('dayFail')),
            art(person('amca', 'angry')),
            meter,
            again,
            this.button(t('skip'), () => this.finishShift(), 'link'),
          ),
        ];
      }

      case 'end': {
        const s = this.shift!;
        const won = s.won;
        const title = s.endless ? t(this.result.newBest ? 'newBest' : 'nightOver') : t(won ? 'dayDone' : 'dayFail');
        const { met, ups, advanced } = this.result;
        const starRow = h('div', { class: 'stars' });
        for (let i = 0; i < 3; i++) {
          const star = icon('star');
          if (i >= met.filter(Boolean).length) star.classList.add('lost');
          star.style.animationDelay = `${0.25 + i * 0.25}s`;
          starRow.append(star);
        }
        const fresh = advanced ? INGREDIENTS.filter((i) => unlockDay(i) === save.day) : [];
        const next = () => this.start(s.endless, won && !s.endless ? s.day + 1 : s.day);
        const arrived = advanced ? unlocks().flatMap((u) => (u.upgrade && u.day === save.day ? [{ ...u, upgrade: u.upgrade }] : [])) : [];
        const venueNext = nextVenue(save.venue);
        const newVenue = advanced && venueNext?.day === save.day ? venueNext : null;
        const canGrow =
          (venueNext !== undefined && save.day >= venueNext.day && save.coins >= venueNext.price) ||
          UPGRADES.some((u) => u.group !== 'shop' && affordable(u, save.upgrades, save.day, save.coins));
        return [
          wallet(),
          h(
            'div',
            { class: 'modal' },
            h('h2', {}, title),
            s.endless ? null : starRow,
            art(person(won ? 'teyze' : 'usta', won || this.result.newBest ? 'happy' : 'ok')),
            s.endless
              ? null
              : h('ul', { class: 'goals' }, ...goalsFor(s.day).map((g, i) => h('li', { class: met[i] ? 'met' : '' }, `${met[i] ? '✓' : '○'} ${goalText(g)}`))),
            h('p', {}, t('served', s.served)),
            h('div', { class: 'earned' }, art(icon('coin')), `+${this.result.doubled ? s.earned * 2 : s.earned}`),
            fresh.length
              ? h('div', { class: 'unlock' }, h('b', {}, t('newItem')), ...fresh.map((i) => art(food(i))))
              : null,
            ...ups.map((u) =>
              h('div', { class: 'unlock' }, art(person(u.face, 'happy')), h('b', {}, `${t('friendUp', regularName(u.face))} +${u.reward}`)),
            ),
            newVenue ? h('div', { class: 'unlock' }, h('b', {}, t('newVenue', t(newVenue.name)))) : null,
            ...arrived.map((u) => h('div', { class: 'unlock' }, upgradeArt(u.upgrade.id), h('b', {}, t('newCrew', unlockName(u))))),
          ),
          h(
            'div',
            { class: 'bottom' },
            canGrow ? this.button(t('grow'), () => void this.leaveResults(() => this.show('shop')), 'purple') : null,
            !this.result.doubled && s.earned > 0
              ? this.button(
                  t('double'),
                  () =>
                    void this.exclusive(async () => {
                      if (await this.watchRewarded()) {
                        save.coins += s.earned;
                        this.result.doubled = true;
                        refresh();
                      }
                    }),
                  'orange',
                )
              : null,
            this.button(
              t(won && !s.endless ? 'next' : 'retry'),
              () => void this.leaveResults(next),
              'green huge',
            ),
            this.button(t('menu'), () => void this.leaveResults(() => this.show('home')), 'link'),
          ),
        ];
      }

      case 'shop': {
        const places = VENUES.map((v, i) => {
          const owned = i <= save.venue;
          const isNext = i === save.venue + 1;
          const locked = save.day < v.day;
          const preview = h('div', { class: 'venue-art' });
          preview.dataset.v = String(i);
          let action: HTMLElement;
          if (owned) action = h('b', { class: 'tick' }, i === save.venue ? '★' : '✓');
          else {
            action = this.button(
              locked ? t('opensDay', v.day) : String(v.price),
              () => {
                if (!moveVenue(save)) return;
                this.persist();
                this.show('home');
                this.toast(t(v.moved));
                this.feedback.fever();
              },
              'green small',
              !isNext || locked || save.coins < v.price,
            );
            if (!locked) action.prepend(icon('coin'));
          }
          const perk = t('vPerk', Math.round(v.tip * 100), Math.round(v.patience * 100));
          return h(
            'div',
            { class: `row venue ${!owned && !isNext ? 'locked' : ''}` },
            preview,
            h('div', {}, h('b', {}, t(v.name)), h('small', {}, perk)),
            action,
          );
        });
        const card = (u: Upgrade) => {
          const level = save.upgrades[u.id] ?? 0;
          const price = u.prices[level];
          const opens = u.days[level];
          const locked = opens !== undefined && save.day < opens;
          const buy = this.button(
            locked ? t('opensDay', opens) : price === undefined ? t('max') : String(price),
            () => {
              if (buyUpgrade(save, u.id)) refresh();
            },
            'green small',
            locked || price === undefined || save.coins < price,
          );
          if (price !== undefined && !locked) buy.prepend(icon('coin'));
          const pips = u.prices.map((_, i) => h('i', { class: i < level ? 'on' : '' }));
          return h(
            'div',
            { class: locked ? 'row locked' : 'row' },
            u.group === 'shop' ? null : upgradeArt(u.id),
            h('div', {}, h('b', {}, t(u.name)), h('small', {}, t(u.desc)), h('div', { class: 'pips' }, ...pips)),
            buy,
          );
        };
        const group = (g: Upgrade['group']) => UPGRADES.filter((u) => u.group === g).map(card);
        const awnings = AWNINGS.map((a) => {
          const owned = save.owned.includes(a.id);
          const selected = save.awning === a.id;
          const preview = h('div', { class: 'awning mini' });
          preview.style.setProperty('--a', a.a);
          preview.style.setProperty('--b', a.b);
          const b = this.button(
            selected ? t('selected') : owned ? t('select') : a.premium ? '★' : String(a.price),
            () => {
              if (buyOrSelectAwning(save, a.id)) refresh();
            },
            owned ? 'blue small' : 'orange small',
            !owned && (a.premium || save.coins < a.price),
          );
          if (!owned && !a.premium) b.prepend(icon('coin'));
          return h('div', { class: selected ? 'card selected' : 'card' }, preview, b);
        });
        const products = (Object.keys(PRODUCT_LABELS) as ProductId[]).map((id) => {
          const bought =
            (id === 'remove_ads' && save.removeAds) || (id === 'starter_pack' && save.owned.includes('altin'));
          const label = PRODUCT_LABELS[id]();
          const price = this.store.prices[id];
          return this.button(
            bought ? `${label} ✓` : price ? `${label} · ${price}` : label,
            () =>
              void this.exclusive(async () => {
                if (await this.store.purchase(id, this.grant)) refresh();
              }),
            'blue',
            bought,
          );
        });
        const treats = BOOSTERS.map((b) => {
          const buy = this.button(
            String(b.price),
            () => {
              if (buyBooster(save, b.id)) refresh();
            },
            'green small',
            save.coins < b.price,
          );
          buy.prepend(icon('coin'));
          const ad = this.button(
            t('freeAd'),
            () =>
              void this.exclusive(async () => {
                if (await this.watchRewarded()) {
                  addBooster(save, b.id, 2);
                  refresh();
                }
              }),
            'orange small',
          );
          return h(
            'div',
            { class: 'row' },
            h('div', {}, h('b', {}, `${t(b.name)} (${save.boosters[b.id] ?? 0})`), h('small', {}, t(b.desc))),
            h('div', { class: 'stack' }, buy, ad),
          );
        });
        return panel(
          'dukkan',
          h('h3', {}, t('venue')),
          ...places,
          h('h3', {}, t('crew')),
          ...group('crew'),
          h('h3', {}, t('kitchen')),
          ...group('kitchen'),
          h('h3', {}, t('boosters')),
          ...treats,
          h('h3', {}, t('shopGroup')),
          ...group('shop'),
          h('h3', {}, t('awnings')),
          h('div', { class: 'grid' }, ...awnings),
          // Mağaza yoksa (ör. ürünler henüz tanımlanmadı) satın alma düğmeleri hiç görünmez.
          ...(this.store.available ? products : []),
        );
      }

      case 'map': {
        const have = totalStars(save);
        const need = (save.chests + 1) * CHEST_STARS;
        const chestButton = this.button(
          String(chestReward(save.chests)),
          () => {
            if (claimChest(save)) refresh();
          },
          'orange small',
          !chestReady(save),
        );
        chestButton.prepend(icon('coin'));
        const chestFill = h('i');
        chestFill.style.width = `${Math.min(100, ((have - save.chests * CHEST_STARS) / CHEST_STARS) * 100)}%`;
        const chest = h(
          'div',
          { class: 'row' },
          art(icon('gift')),
          h('div', {}, h('b', {}, t('chest')), h('div', { class: 'meter' }, chestFill), h('small', {}, t('chestNeed', have, need))),
          chestButton,
        );
        const blocks: HTMLElement[] = [];
        for (let block = Math.floor((save.day - 1) / 10); block >= 0; block--) {
          const name = t(`d${(block % 5) as 0 | 1 | 2 | 3 | 4}`);
          const days = Array.from({ length: 10 }, (_, i) => {
            const day = block * 10 + i + 1;
            const locked = day > save.day;
            const got = save.stars[day] ?? 0;
            const b = this.button(
              '',
              () => this.start(false, day),
              `day-node ${day === save.day ? 'current' : ''} ${dayEvent(day) ?? ''}`,
              locked,
            );
            b.append(h('b', {}, String(day)), h('small', {}, locked ? '·' : '★'.repeat(got) + '☆'.repeat(3 - got)));
            return b;
          });
          blocks.push(h('h3', {}, block >= 5 ? `${name} ${Math.floor(block / 5) + 1}` : name), h('div', { class: 'days' }, ...days));
        }
        return panel('map', chest, ...blocks);
      }

      case 'book':
        return panel(
          'book',
          ...REGULARS.map((face) => {
            const serves = save.friends[face] ?? 0;
            const level = friendLevel(serves);
            const next = FRIEND_LEVELS[level];
            const fill = h('i');
            fill.style.width = `${next ? (serves / next.serves) * 100 : 100}%`;
            return h(
              'div',
              { class: `row regular ${serves ? '' : 'locked'}` },
              h('span', { class: 'who' }, art(person(face, 'happy'))),
              h(
                'div',
                {},
                h('b', {}, `${serves ? regularName(face) : '???'} ${'❤'.repeat(level)}`),
                h('small', {}, serves ? (level ? `“${regularLine(face, level)}”` : '…') : t('unknown')),
                h('div', { class: 'meter' }, fill),
                h('small', {}, next ? `${serves}/${next.serves}` : String(serves)),
              ),
            );
          }),
        );

      case 'missions': {
        const keys = { serve: 'mServe', fast: 'mFast', fever: 'mFever', day: 'mDay', coin: 'mCoin' } as const;
        return panel(
          'missions',
          ...[...save.missions.map((m, i) => {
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
            claim.prepend(icon('coin'));
            return h(
              'div',
              { class: 'row' },
              h('div', {}, h('b', {}, t(keys[m.kind], m.target)), h('div', { class: 'meter' }, fill), h('small', {}, `${m.progress}/${m.target}`)),
              claim,
            );
          })],
          h('h3', {}, t('achievements')),
          ...ACHIEVEMENTS.map((a) => {
            const x = achievementState(save, a);
            const fill = h('i');
            fill.style.width = `${x.target ? Math.min(100, (x.value / x.target) * 100) : 100}%`;
            const claim = this.button(
              x.target === undefined ? t('max') : String(x.reward),
              () => {
                if (claimAchievement(save, a.id)) refresh();
              },
              'green small',
              x.target === undefined || x.value < x.target,
            );
            if (x.target !== undefined) claim.prepend(icon('coin'));
            const goal = x.target ?? a.tiers[a.tiers.length - 1];
            return h(
              'div',
              { class: 'row' },
              h('div', {}, h('b', {}, t(a.name, goal)), h('div', { class: 'meter' }, fill), h('small', {}, `${Math.min(x.value, goal)}/${goal}`)),
              claim,
            );
          }),
        );
      }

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
                art(icon('coin')),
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
