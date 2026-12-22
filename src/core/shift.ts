/** Bir mesai: deterministik, DOM'suz oyun mantığı. */
import { TUNING, dayEvent, dayPlan, type DayPlan, type Ingredient } from './config';
import { nextRandom } from './rng';

export type Order = Partial<Record<Ingredient, number>>;
export type Kind = 'normal' | 'rush' | 'vip' | 'cat';
export const FACES = ['teyze', 'amca', 'ogrenci', 'abla', 'cocuk', 'usta'] as const;
export type Face = (typeof FACES)[number] | 'kedi';

export interface Customer {
  id: number;
  kind: Kind;
  face: Face;
  order: Order;
  /** Dürüm ızgarada kızartılmış istiyor. */
  grill: boolean;
  patience: number;
  maxPatience: number;
}

export interface Perks {
  patienceBonus: number;
  tipBonus: number;
  extraHearts: number;
  feverComboCut: number;
}
export const NO_PERKS: Perks = { patienceBonus: 0, tipBonus: 0, extraHearts: 0, feverComboCut: 0 };

export interface Wrap {
  order: Order;
  /** Izgarada geçen süre. */
  t: number;
}

export type GrillState = 'raw' | 'ready' | 'burnt';
export type Booster = 'cay' | 'cirak';

export function grillState(wrap: Wrap): GrillState {
  if (wrap.t < TUNING.grillTime) return 'raw';
  return wrap.t < TUNING.grillTime + TUNING.grillWindow ? 'ready' : 'burnt';
}

export interface Shift {
  seed: number;
  day: number;
  /** Gece mesaisi: müşteri bitmez, zorluk servis sayısıyla artar. */
  endless: boolean;
  perks: Perks;
  time: number;
  slots: (Customer | null)[];
  delays: number[];
  remaining: number;
  nextId: number;
  build: Order;
  grill: (Wrap | null)[];
  /** Izgaralı ilk müşteri geldi mi (öğretici için ilk seferde garanti edilir). */
  grillShown: boolean;
  hearts: number;
  maxHearts: number;
  earned: number;
  served: number;
  fastServes: number;
  combo: number;
  feverLeft: number;
  fevers: number;
  over: boolean;
  won: boolean;
  revived: boolean;
}

export type ShiftEvent =
  | { type: 'arrive'; slot: number }
  | { type: 'add'; item: Ingredient }
  | { type: 'trash' }
  | { type: 'served'; slot: number; pay: number; fast: boolean; crispy: boolean; combo: number; customer: Customer }
  | { type: 'grill'; index: number }
  | { type: 'ready'; index: number }
  | { type: 'burnt'; index: number }
  | { type: 'raw'; index: number }
  | { type: 'wasted'; index: number }
  | { type: 'full' }
  | { type: 'boost'; booster: Booster }
  | { type: 'wrong' }
  | { type: 'left'; slot: number; customer: Customer }
  | { type: 'fever' }
  | { type: 'end'; won: boolean };

export function createShift(day: number, seed: number, perks: Perks = NO_PERKS, endless = false): Shift {
  const hearts = TUNING.hearts + perks.extraHearts;
  return {
    seed,
    day: endless ? 1 : day,
    endless,
    perks,
    time: 0,
    slots: Array.from({ length: TUNING.slots }, () => null),
    delays: Array.from({ length: TUNING.slots }, (_, i) => 0.2 + i * 0.6),
    remaining: endless ? Infinity : dayPlan(day).customers,
    nextId: 1,
    build: {},
    grill: Array.from({ length: TUNING.grillSlots }, () => null),
    grillShown: false,
    hearts,
    maxHearts: hearts,
    earned: 0,
    served: 0,
    fastServes: 0,
    combo: 0,
    feverLeft: 0,
    fevers: 0,
    over: false,
    won: false,
    revived: false,
  };
}

export const itemCount = (order: Order): number => Object.values(order).reduce((a, b) => a + (b ?? 0), 0);

export function sameOrder(a: Order, b: Order): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<Ingredient>;
  return [...keys].every((k) => (a[k] ?? 0) === (b[k] ?? 0));
}

function makeCustomer(shift: Shift, plan: DayPlan): Customer {
  const roll = nextRandom(shift);
  let kind: Kind = 'normal';
  const match = !shift.endless && dayEvent(shift.day) === 'mac';
  const rushShare = match ? 0.48 : 0.36;
  if (shift.day >= 2 && roll < 0.08) kind = 'cat';
  else if (shift.day >= 5 && roll < 0.18) kind = 'vip';
  else if (shift.day >= 3 && roll < rushShare) kind = 'rush';

  const order: Order = {};
  if (kind === 'cat') order.et = 2;
  else {
    let count = plan.minItems + Math.floor(nextRandom(shift) * (plan.maxItems - plan.minItems + 1));
    if (kind === 'vip') count = Math.min(6, plan.maxItems + 1);
    order.et = 1; // dürüm etsiz olmaz
    for (let n = 1; n < count; ) {
      const item = plan.ingredients[Math.floor(nextRandom(shift) * plan.ingredients.length)];
      const limit = item === 'et' ? 2 : 1;
      if ((order[item] ?? 0) < limit) {
        order[item] = (order[item] ?? 0) + 1;
        n++;
      } else if (itemCount(order) >= plan.ingredients.length + 1) break;
    }
  }

  let patience = (plan.patience + itemCount(order) * TUNING.patiencePerItem) * (1 + shift.perks.patienceBonus);
  // Gece mesaisi hiç durmadan sertleşir, yoksa iyi oyuncu için bitmez.
  if (shift.endless) patience *= Math.max(0.3, 1 - shift.served * 0.008);
  if (kind === 'rush') patience *= match ? 0.75 : 0.65;
  const face: Face = kind === 'cat' ? 'kedi' : FACES[Math.floor(nextRandom(shift) * FACES.length)];
  let grill = false;
  if (shift.day >= TUNING.grillFromDay && kind !== 'cat') {
    grill = !shift.grillShown || nextRandom(shift) < TUNING.grillShare;
    if (grill) {
      shift.grillShown = true;
      patience += TUNING.grillTime;
    }
  }
  return { id: shift.nextId++, kind, face, order, grill, patience, maxPatience: patience };
}

function payFor(shift: Shift, c: Customer, fast: boolean, crispy: boolean): number {
  let pay = 4 + itemCount(c.order) * 2;
  if (c.kind === 'rush') pay *= 1.6;
  if (c.kind === 'vip') pay *= 2.5;
  if (fast) pay *= 1.5;
  if (crispy) pay *= TUNING.grillBonus;
  if (!shift.endless && dayEvent(shift.day)) pay *= 1.5;
  if (shift.feverLeft > 0) pay *= 2;
  return Math.round(pay * (1 + shift.perks.tipBonus));
}

export function addItem(shift: Shift, item: Ingredient): ShiftEvent[] {
  // Gece mesaisinde tezgâhın tamamı açık.
  if (shift.over || (!shift.endless && !dayPlan(shift.day).ingredients.includes(item))) return [];
  if (itemCount(shift.build) >= 7) return [];
  shift.build[item] = (shift.build[item] ?? 0) + 1;
  return [{ type: 'add', item }];
}

export function trash(shift: Shift): ShiftEvent[] {
  if (itemCount(shift.build) === 0) return [];
  shift.build = {};
  return [{ type: 'trash' }];
}

/** Izgaradaki dürümlerin karşıladığı müşterilerin koltuk numaraları. */
export function coveredSlots(shift: Shift): Set<number> {
  const covered = new Set<number>();
  for (const wrap of shift.grill) {
    if (!wrap || grillState(wrap) === 'burnt') continue;
    const slot = waiting(shift, wrap.order, (c, i) => c.grill && !covered.has(i));
    if (slot >= 0) covered.add(slot);
  }
  return covered;
}

/** Siparişi tutan müşterilerden en sabırsızı; yoksa -1. */
function waiting(shift: Shift, order: Order, allow: (c: Customer, slot: number) => boolean): number {
  let best = -1;
  shift.slots.forEach((c, i) => {
    if (c && allow(c, i) && sameOrder(c.order, order) && (best < 0 || c.patience < shift.slots[best]!.patience)) best = i;
  });
  return best;
}

/** Tezgâhtaki dürümün gideceği müşteri; yoksa -1. */
export function matchingSlot(shift: Shift): number {
  if (itemCount(shift.build) === 0) return -1;
  const covered = coveredSlots(shift);
  return waiting(shift, shift.build, (_, i) => !covered.has(i));
}

function finish(shift: Shift, won: boolean, events: ShiftEvent[]): void {
  shift.over = true;
  shift.won = won;
  events.push({ type: 'end', won });
}

function free(shift: Shift, slot: number, events: ShiftEvent[]): void {
  shift.slots[slot] = null;
  shift.delays[slot] = TUNING.arrivalDelay;
  if (shift.remaining <= 0 && shift.slots.every((c) => !c) && !shift.over) finish(shift, true, events);
}

function deliver(shift: Shift, slot: number, crispy: boolean): ShiftEvent[] {
  const customer = shift.slots[slot]!;
  const fast = customer.patience / customer.maxPatience >= TUNING.fastRatio;
  const pay = payFor(shift, customer, fast, crispy);
  shift.earned += pay;
  shift.served++;
  if (fast) shift.fastServes++;
  shift.combo = fast ? shift.combo + 1 : 0;
  if (shift.endless) shift.day = 1 + Math.floor(shift.served / 5);

  const events: ShiftEvent[] = [{ type: 'served', slot, pay, fast, crispy, combo: shift.combo, customer }];
  if (shift.feverLeft <= 0 && shift.combo >= TUNING.feverCombo - shift.perks.feverComboCut) {
    shift.feverLeft = TUNING.feverDuration;
    shift.fevers++;
    shift.combo = 0;
    events.push({ type: 'fever' });
  }
  free(shift, slot, events);
  return events;
}

/** Ana düğme: hazır dürümü müşteriye ver ya da ızgaraya koy. */
export function serve(shift: Shift): ShiftEvent[] {
  if (shift.over || itemCount(shift.build) === 0) return [];
  const slot = matchingSlot(shift);
  if (slot < 0) {
    shift.build = {};
    shift.combo = 0;
    const events: ShiftEvent[] = [{ type: 'wrong' }];
    // Teftiş gününde hata can götürür.
    if (!shift.endless && dayEvent(shift.day) === 'teftis' && --shift.hearts <= 0) finish(shift, false, events);
    return events;
  }
  if (shift.slots[slot]!.grill) {
    const index = shift.grill.indexOf(null);
    if (index < 0) return [{ type: 'full' }];
    shift.grill[index] = { order: shift.build, t: 0 };
    shift.build = {};
    return [{ type: 'grill', index }];
  }
  shift.build = {};
  return deliver(shift, slot, false);
}

export function tapGrill(shift: Shift, index: number): ShiftEvent[] {
  const wrap = shift.grill[index];
  if (shift.over || !wrap) return [];
  const state = grillState(wrap);
  if (state === 'raw') return [{ type: 'raw', index }];
  shift.grill[index] = null;
  const slot = state === 'ready' ? waiting(shift, wrap.order, (c) => c.grill) : -1;
  if (slot < 0) return [{ type: 'wasted', index }];
  return deliver(shift, slot, true);
}

/** İkramlar. Envanterden düşmek çağıranın işi; işe yaramayacaksa boş döner. */
export function useBooster(shift: Shift, booster: Booster): ShiftEvent[] {
  if (shift.over) return [];
  const present = shift.slots.flatMap((c, slot) => (c ? [{ c, slot }] : []));
  if (!present.length) return [];
  const boost: ShiftEvent = { type: 'boost', booster };
  if (booster === 'cay') {
    for (const { c } of present) c.patience = c.maxPatience;
    return [boost];
  }
  const target = present.sort((a, b) => a.c.patience - b.c.patience)[0];
  return [boost, ...deliver(shift, target.slot, false)];
}

export function step(shift: Shift, dt: number): ShiftEvent[] {
  const events: ShiftEvent[] = [];
  if (shift.over) return events;
  shift.time += dt;
  const drain = shift.feverLeft > 0 ? TUNING.feverPatienceDrain : 1;
  shift.feverLeft = Math.max(0, shift.feverLeft - dt);

  shift.grill.forEach((wrap, index) => {
    if (!wrap) return;
    const before = grillState(wrap);
    wrap.t += dt;
    const after = grillState(wrap);
    if (before !== after) events.push({ type: after as 'ready' | 'burnt', index });
  });

  for (let slot = 0; slot < shift.slots.length; slot++) {
    if (shift.over) break;
    const c = shift.slots[slot];
    if (c) {
      c.patience -= dt * drain;
      if (c.patience <= 0) {
        shift.hearts--;
        shift.combo = 0;
        events.push({ type: 'left', slot, customer: c });
        if (shift.hearts <= 0) {
          shift.slots[slot] = null;
          finish(shift, false, events);
        } else free(shift, slot, events);
      }
    } else if (shift.remaining > 0 && ((shift.delays[slot] -= dt) <= 0 || shift.slots.every((x) => !x))) {
      // Tezgâh boş kalmasın: kimse yoksa sıradaki hemen gelir.
      shift.remaining--;
      shift.slots[slot] = makeCustomer(shift, dayPlan(shift.day));
      events.push({ type: 'arrive', slot });
    }
  }
  return events;
}

/** Ödüllü reklam sonrası: iki can geri gelir, bekleyenlerin sabrı dolar. Mesai başına bir kez. */
export function revive(shift: Shift): boolean {
  if (!shift.over || shift.won || shift.revived) return false;
  shift.revived = true;
  shift.over = false;
  shift.hearts = 2;
  shift.build = {};
  shift.grill.fill(null);
  for (const c of shift.slots) if (c) c.patience = c.maxPatience;
  return true;
}

export function stars(shift: Shift): number {
  if (!shift.won) return 0;
  return Math.max(1, 3 - (shift.maxHearts - shift.hearts));
}
