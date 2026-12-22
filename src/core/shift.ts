/** Bir mesai: deterministik, DOM'suz oyun mantığı. */
import { TUNING, dayPlan, type DayPlan, type Ingredient } from './config';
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
  | { type: 'served'; slot: number; pay: number; fast: boolean; combo: number; customer: Customer }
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
    delays: Array.from({ length: TUNING.slots }, (_, i) => 0.3 + i * 1.6),
    remaining: endless ? Infinity : dayPlan(day).customers,
    nextId: 1,
    build: {},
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
  if (shift.day >= 2 && roll < 0.08) kind = 'cat';
  else if (shift.day >= 5 && roll < 0.18) kind = 'vip';
  else if (shift.day >= 3 && roll < 0.36) kind = 'rush';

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
  if (kind === 'rush') patience *= 0.65;
  const face: Face = kind === 'cat' ? 'kedi' : FACES[Math.floor(nextRandom(shift) * FACES.length)];
  return { id: shift.nextId++, kind, face, order, patience, maxPatience: patience };
}

function payFor(shift: Shift, c: Customer, fast: boolean): number {
  let pay = 4 + itemCount(c.order) * 2;
  if (c.kind === 'rush') pay *= 1.6;
  if (c.kind === 'vip') pay *= 2.5;
  if (fast) pay *= 1.5;
  if (shift.feverLeft > 0) pay *= 2;
  return Math.round(pay * (1 + shift.perks.tipBonus));
}

export function addItem(shift: Shift, item: Ingredient): ShiftEvent[] {
  if (shift.over || !dayPlan(shift.day).ingredients.includes(item)) return [];
  if (itemCount(shift.build) >= 7) return [];
  shift.build[item] = (shift.build[item] ?? 0) + 1;
  return [{ type: 'add', item }];
}

export function trash(shift: Shift): ShiftEvent[] {
  if (itemCount(shift.build) === 0) return [];
  shift.build = {};
  return [{ type: 'trash' }];
}

/** Bu siparişi bekleyenlerden en sabırsızı; yoksa -1. */
export function matchingSlot(shift: Shift): number {
  let best = -1;
  shift.slots.forEach((c, i) => {
    if (c && sameOrder(c.order, shift.build) && (best < 0 || c.patience < shift.slots[best]!.patience)) best = i;
  });
  return best;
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

export function serve(shift: Shift): ShiftEvent[] {
  if (shift.over || itemCount(shift.build) === 0) return [];
  const slot = matchingSlot(shift);
  if (slot < 0) {
    shift.build = {};
    shift.combo = 0;
    return [{ type: 'wrong' }];
  }
  const customer = shift.slots[slot]!;
  const fast = customer.patience / customer.maxPatience >= TUNING.fastRatio;
  const pay = payFor(shift, customer, fast);
  shift.earned += pay;
  shift.served++;
  if (fast) shift.fastServes++;
  shift.combo = fast ? shift.combo + 1 : 0;
  shift.build = {};
  if (shift.endless) shift.day = 1 + Math.floor(shift.served / 5);

  const events: ShiftEvent[] = [{ type: 'served', slot, pay, fast, combo: shift.combo, customer }];
  if (shift.feverLeft <= 0 && shift.combo >= TUNING.feverCombo - shift.perks.feverComboCut) {
    shift.feverLeft = TUNING.feverDuration;
    shift.fevers++;
    shift.combo = 0;
    events.push({ type: 'fever' });
  }
  free(shift, slot, events);
  return events;
}

export function step(shift: Shift, dt: number): ShiftEvent[] {
  const events: ShiftEvent[] = [];
  if (shift.over) return events;
  shift.time += dt;
  const drain = shift.feverLeft > 0 ? TUNING.feverPatienceDrain : 1;
  shift.feverLeft = Math.max(0, shift.feverLeft - dt);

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
    } else if (shift.remaining > 0 && (shift.delays[slot] -= dt) <= 0) {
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
  for (const c of shift.slots) if (c) c.patience = c.maxPatience;
  return true;
}

export function stars(shift: Shift): number {
  if (!shift.won) return 0;
  return Math.max(1, 3 - (shift.maxHearts - shift.hearts));
}
