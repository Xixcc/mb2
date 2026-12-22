/** Bütün çizimler kodla: dış görsel yok, telif riski yok. Koordinatlar ekran yönünde (y aşağı). */
import type { Cat } from '../meta/skins';

export const INK = '#3a2140';
type Ctx = CanvasRenderingContext2D;

export type Mood = 'normal' | 'happy' | 'scared' | 'wet' | 'dizzy' | 'sleep';

function disc(ctx: Ctx, x: number, y: number, r: number, fill: string, stroke = true): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke = false): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}

function line(ctx: Ctx, ...p: number[]): void {
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  if (p.length === 4) ctx.lineTo(p[2], p[3]);
  else ctx.quadraticCurveTo(p[2], p[3], p[4], p[5]);
  ctx.stroke();
}

export interface CatPose {
  x: number;
  y: number;
  /** Baş yarıçapı. */
  r: number;
  tilt?: number;
  stretch?: number;
  mood?: Mood;
  time?: number;
}

export function drawCat(ctx: Ctx, cat: Cat, pose: CatPose): void {
  const { x, y, r, tilt = 0, stretch = 1, mood = 'normal', time = 0 } = pose;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(1 / Math.sqrt(stretch), stretch);
  ctx.scale(r / 20, r / 20);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // kuyruk (önce kalın mürekkep, sonra tüy rengi)
  const wag = Math.sin(time * 7) * 6;
  for (const [width, color] of [[11, INK], [6, cat.points ?? cat.fur]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    line(ctx, 8, 22, 30, 28, 24 + wag, 6);
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  oval(ctx, 0, 17, 13, 12, cat.fur, true); // gövde
  oval(ctx, 0, 19, 7, 8, cat.belly);
  for (const side of [-1, 1]) oval(ctx, side * 7, 28, 5.5, 4, cat.points ?? cat.belly, true); // patiler

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 19, -5);
    ctx.lineTo(side * 17, -26);
    ctx.lineTo(side * 4, -17);
    ctx.closePath();
    ctx.fillStyle = cat.points ?? cat.fur;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 15, -12);
    ctx.lineTo(side * 15, -20);
    ctx.lineTo(side * 8, -16);
    ctx.fillStyle = '#ff9db5';
    ctx.fill();
  }

  oval(ctx, 0, 0, 21, 18, cat.fur, true); // baş
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 19.7, 16.7, 0, 0, Math.PI * 2);
  ctx.clip();
  if (cat.stripe) {
    ctx.strokeStyle = cat.stripe;
    ctx.lineWidth = 3.4;
    for (const dx of [-7, 0, 7]) line(ctx, dx, -18, dx * 0.8, -10);
    for (const side of [-1, 1]) {
      line(ctx, side * 21, -1, side * 14, 1);
      line(ctx, side * 21, 6, side * 14, 6);
    }
  }
  if (cat.patch) {
    oval(ctx, -13, -10, 11, 10, cat.patch[0]);
    oval(ctx, 14, -9, 10, 11, cat.patch[1]);
  }
  if (cat.points) oval(ctx, 0, 4, 12, 11, cat.points);
  oval(ctx, 0, 9, 10, 7, cat.belly);
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  const blink = mood === 'normal' && time % 3.4 < 0.12;
  for (const side of [-1, 1]) {
    const ex = side * 8.5;
    if (mood === 'happy' || mood === 'sleep' || blink) {
      line(ctx, ex - 4, 0, ex, mood === 'sleep' || blink ? 3 : -5, ex + 4, 0);
    } else if (mood === 'dizzy') {
      line(ctx, ex - 3, -4, ex + 3, 2);
      line(ctx, ex + 3, -4, ex - 3, 2);
    } else {
      const big = mood === 'scared' ? 1.25 : 1;
      ctx.lineWidth = 1.4;
      oval(ctx, ex, -1, 5 * big, 6 * big, mood === 'scared' ? '#fff' : cat.eye, true);
      oval(ctx, ex, -0.5, mood === 'scared' ? 1.8 : 3, mood === 'scared' ? 1.8 : 4.6, INK);
      oval(ctx, ex + 1.5, -3, 1.5, 1.5, '#fff');
      ctx.lineWidth = 2.2;
    }
    oval(ctx, side * 14, 7, 3.2, 2, 'rgba(255,110,140,.55)');
    ctx.lineWidth = 1;
    line(ctx, side * 13, 9, side * 27, 7);
    line(ctx, side * 13, 11, side * 26, 13);
    ctx.lineWidth = 2.2;
  }
  oval(ctx, 0, 5.5, 2.4, 1.7, '#ff6f91');
  ctx.lineWidth = 1.6;
  if (mood === 'scared' || mood === 'wet') oval(ctx, 0, 11.5, 3, 3.6, '#7a2942', true);
  else {
    line(ctx, -5, 9, -2.5, 12, 0, 8.5);
    line(ctx, 0, 8.5, 2.5, 12, 5, 9);
  }

  if (cat.hat === 'crown') {
    ctx.beginPath();
    [[-10, -16], [-12, -29], [-5, -23], [0, -31], [5, -23], [12, -29], [10, -16]].forEach(([px, py], i) =>
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py),
    );
    ctx.closePath();
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
    ctx.stroke();
  } else if (cat.hat === 'helmet') {
    ctx.lineWidth = 2.6;
    disc(ctx, 0, -1, 29, 'rgba(170,225,255,.28)');
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -1, 23, -2.7, -1.9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawYarn(ctx: Ctx, x: number, y: number, r: number, color: string, spin: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  disc(ctx, 0, 0, r, color);
  ctx.beginPath();
  ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(spin);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  for (const d of [-14, -4, 6, 16]) line(ctx, -r, d - 6, 0, d + 10, r, d - 4);
  ctx.strokeStyle = 'rgba(58,33,64,.28)';
  for (const d of [-10, 2, 14]) line(ctx, d - 8, -r, d + 10, 0, d - 6, r);
  ctx.restore();
}

export function drawBalloon(ctx: Ctx, x: number, y: number, r: number, danger: number, time: number): void {
  ctx.save();
  // patlamaya yaklaştıkça titrer ve şişer
  const k = 1 + danger * 0.22;
  ctx.translate(x + Math.sin(time * 40) * danger * 2.5, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  line(ctx, 0, r * k, -8, r + 14, 2, r + 30);
  ctx.lineWidth = 3;
  oval(ctx, 0, 0, r * k * 0.94, r * k * 1.06, `hsl(${355 - danger * 10} 90% ${66 - danger * 14}%)`, true);
  oval(ctx, -r * 0.35, -r * 0.45, r * 0.18, r * 0.28, 'rgba(255,255,255,.8)');
  ctx.restore();
}

export function drawCactus(ctx: Ctx, x: number, y: number, r: number, time: number): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2 + x) * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  oval(ctx, -r * 0.75, -r * 0.4, r * 0.38, r * 0.6, '#3fae5a', true);
  oval(ctx, 0, -r * 0.45, r * 0.65, r * 1.05, '#4cc46a', true);
  disc(ctx, r * 0.1, -r * 1.55, r * 0.28, '#ff5d9e');
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.3);
  ctx.lineTo(r, r * 0.3);
  ctx.lineTo(r * 0.7, r * 1.3);
  ctx.lineTo(-r * 0.7, r * 1.3);
  ctx.closePath();
  ctx.fillStyle = '#e0703f';
  ctx.fill();
  ctx.stroke();
  for (const side of [-1, 1]) line(ctx, side * 5 - side * 2, -9, side * 5 + side * 2, -7); // çatık kaş
  disc(ctx, -4, -4, 1.7, INK, false);
  disc(ctx, 4, -4, 1.7, INK, false);
  ctx.restore();
}

export function drawFish(ctx: Ctx, x: number, y: number, s: number, tilt = 0, color = '#ffb627'): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(s * 0.6, 0);
  ctx.lineTo(s * 1.45, -s * 0.65);
  ctx.lineTo(s * 1.45, s * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  oval(ctx, -s * 0.15, 0, s, s * 0.66, color, true);
  disc(ctx, -s * 0.6, -s * 0.12, s * 0.14, INK, false);
  ctx.restore();
}

export function drawDuck(ctx: Ctx, x: number, y: number, tilt: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  oval(ctx, 0, 0, 20, 13, '#ffd93d', true);
  disc(ctx, 11, -15, 10, '#ffd93d');
  oval(ctx, 23, -13, 7, 3.6, '#ff8a3d', true);
  disc(ctx, 13, -18, 2, INK, false);
  line(ctx, -10, -1, -2, 7, 8, 0);
  ctx.restore();
}
