import { INGREDIENTS } from './config';
import { addItem, serve, trash, type Shift, type ShiftEvent } from './shift';

/** İnsan hızında tek dokunuşluk hamle: en sabırsız müşterinin siparişini tamamlar. */
export function botMove(shift: Shift): ShiftEvent[] {
  const target = shift.slots.filter((c) => c !== null).sort((a, b) => a.patience - b.patience)[0];
  if (!target) return [];
  if (INGREDIENTS.some((i) => (shift.build[i] ?? 0) > (target.order[i] ?? 0))) return trash(shift);
  const missing = INGREDIENTS.find((i) => (shift.build[i] ?? 0) < (target.order[i] ?? 0));
  return missing ? addItem(shift, missing) : serve(shift);
}
