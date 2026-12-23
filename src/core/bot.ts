import { INGREDIENTS } from './config';
import {
  addItem, coveredSlots, grillState, sameOrder, serve, tapGrill, trash,
  type Shift, type ShiftEvent,
} from './shift';

/** İnsan hızında tek dokunuşluk hamle. */
export function botMove(shift: Shift): ShiftEvent[] {
  for (let i = 0; i < shift.grill.length; i++) {
    const wrap = shift.grill[i];
    if (!wrap) continue;
    const state = grillState(wrap);
    const wanted = shift.slots.some((c) => c?.grill && sameOrder(c.order, wrap.order));
    if (state === 'burnt' || (state === 'ready' && wanted)) return tapGrill(shift, i);
  }
  const covered = coveredSlots(shift);
  const full = !shift.grill.includes(null);
  const target = shift.slots
    .filter((c, i) => c !== null && !covered.has(i) && !(c.grill && full) && shift.helper?.id !== c.id)
    .sort((a, b) => a!.patience - b!.patience)[0];
  if (!target) return [];
  // Ekmek aç/kapa olduğu için fazlası çöpe değil, tekrar dokunuşla gider.
  if (INGREDIENTS.some((i) => (shift.build[i] ?? 0) > (target.order[i] ?? 0))) return trash(shift);
  const missing = INGREDIENTS.find((i) => (shift.build[i] ?? 0) < (target.order[i] ?? 0));
  return missing ? addItem(shift, missing) : serve(shift);
}
