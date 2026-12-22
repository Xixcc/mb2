import { CONFIG } from '../core/config';
import { captureRadius, currentNode } from '../core/world';
import type { CoreNode, World } from '../core/types';
import { ROOMS, roomIndex, type Room } from '../meta/rooms';
import type { Cat } from '../meta/skins';
import { INK, drawBalloon, drawCactus, drawCat, drawDuck, drawFish, drawYarn, type Mood } from './art';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  age: number;
  color: string;
  size: number;
}

export const FONT = "'Fredoka', system-ui, sans-serif";
const YARNS = ['#ff6f91', '#7a8cff', '#ff9f43', '#c56cf0', '#2ec4b6'];
const YARN_R = 21;
const CAT_R = 19;

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private popups: Popup[] = [];
  private thread: { x: number; y: number }[] = [];
  private scale = 1;
  private viewHeight = 800;
  private camY = 0;
  private anchor = 0.68;
  private shake = 0;
  private flash = 0;
  private squash = 0;
  private happy = 0;
  private clock = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.scale = this.canvas.width / CONFIG.width;
    this.viewHeight = this.canvas.height / this.scale;
  }

  reset(world: World): void {
    this.particles = [];
    this.popups = [];
    this.thread = [];
    this.camY = currentNode(world).y;
  }

  burst(x: number, y: number, color: string, count: number, speed = 220): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, color, size: 3 + Math.random() * 4 });
    }
    if (this.particles.length > 300) this.particles.splice(0, this.particles.length - 300);
  }

  popup(x: number, y: number, text: string, color: string, size = 22): void {
    this.popups.push({ x, y, text, color, size, age: 0 });
  }

  addShake(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  /** Yakalama anı: kedi ezilip esner ve sevinir. */
  land(perfect: boolean): void {
    this.squash = 1;
    if (perfect) {
      this.happy = 0.6;
      this.flash = 0.18;
    }
  }

  draw(world: World, cat: Cat, dt: number, inMenu: boolean): void {
    const { ctx } = this;
    this.clock += dt;
    const node = currentNode(world);
    this.camY += (node.y - this.camY) * Math.min(1, dt * 6);
    this.anchor += ((inMenu ? 0.54 : 0.68) - this.anchor) * Math.min(1, dt * 8);
    const fever = world.feverLeft > 0;
    const sy = (y: number) => this.viewHeight * this.anchor - (y - this.camY);

    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.background(ROOMS[roomIndex(world.score) % ROOMS.length], fever);

    this.shake = Math.max(0, this.shake - dt * 40);
    ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    for (const n of world.nodes) {
      const y = sy(n.y);
      if (!n.broken && y > -90 && y < this.viewHeight + 90) this.node(world, n, y);
    }

    for (const s of world.shards) {
      if (s.taken) continue;
      const bob = Math.sin(world.time * 5 + s.id) * 3;
      drawFish(ctx, s.x, sy(s.y) + bob, 10, Math.sin(world.time * 3 + s.id) * 0.25);
    }
    for (const m of world.mines) drawCactus(ctx, m.x, sy(m.y), CONFIG.mineRadius, world.time);

    if (world.phase === 'orbit' && world.captures < 4) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 6; i++) {
        const d = i * 26 + ((this.clock * 40) % 26);
        ctx.beginPath();
        ctx.arc(
          world.spark.x - Math.sin(world.angle) * world.spin * d,
          sy(world.spark.y + Math.cos(world.angle) * world.spin * d),
          4.5 - i * 0.4,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
    }

    this.cat(world, cat, node, sy, dt, fever);

    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 420 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, sy(p.y), p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.water(world, sy(world.voidY));
    // Boğulan kedi su yüzeyinde kalır.
    if (world.phase === 'dead' && world.deathCause === 'void') {
      const bob = Math.sin(this.clock * 4) * 4;
      drawCat(ctx, cat, {
        x: world.spark.x,
        y: Math.min(sy(world.voidY), this.viewHeight - 60) - 4 + bob,
        r: CAT_R,
        mood: 'wet',
        time: this.clock,
      });
    }

    this.drawPopups(sy, dt);

    this.flash = Math.max(0, this.flash - dt);
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash * 2})`;
      ctx.fillRect(-20, -20, CONFIG.width + 40, this.viewHeight + 40);
    }
  }

  private background(room: Room, fever: boolean): void {
    const { ctx } = this;
    const w = CONFIG.width;
    const h = this.viewHeight;
    ctx.fillStyle = room.wall;
    ctx.fillRect(0, 0, w, h);

    if (fever) {
      // Çılgın kedi: dönen gökkuşağı ışınları.
      ctx.save();
      ctx.translate(w / 2, h * 0.55);
      ctx.rotate(this.clock * 0.8);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = `hsl(${(i * 30 + this.clock * 120) % 360} 90% 80% / .45)`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, h, (i / 12) * Math.PI * 2, ((i + 0.6) / 12) * Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = room.stripe;
      for (let x = 10; x < w; x += 50) ctx.fillRect(x, 0, 24, h);
    }

    // Duvar süsleri: yarı hızda kayar (derinlik), oyun nesneleriyle karışmasın diye soluk.
    const cell = 260;
    const scroll = this.camY * 0.45;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = room.trim;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    const first = Math.floor(scroll / cell) - 1;
    for (let i = first; i < first + Math.ceil(h / cell) + 3; i++) {
      const y = h - (i * cell - scroll);
      const kind = ((i % 4) + 4) % 4;
      const left = i % 2 === 0;
      this.decor(kind, left ? 62 : w - 62, y, room);
    }
    ctx.restore();
  }

  private decor(kind: number, x: number, y: number, room: Room): void {
    const { ctx } = this;
    const box = (bx: number, by: number, bw: number, bh: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x + bx, y + by, bw, bh, 6);
      ctx.fill();
      ctx.stroke();
    };
    if (room.name === 'rGok') {
      ctx.fillStyle = '#fff';
      for (const [dx, dy, r] of [[-20, 0, 18], [4, -10, 24], [28, 2, 16]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (kind === 0) {
      box(-36, -46, 72, 92, '#bfeaff'); // pencere
      ctx.beginPath();
      ctx.moveTo(x, y - 46);
      ctx.lineTo(x, y + 46);
      ctx.moveTo(x - 36, y);
      ctx.lineTo(x + 36, y);
      ctx.stroke();
    } else if (kind === 1) {
      box(-48, 14, 96, 9, room.trim); // raf, kitaplar
      box(-40, -22, 14, 36, '#ff8fa3');
      box(-24, -14, 12, 28, '#ffd166');
      box(-10, -28, 15, 42, '#7bdcb5');
      box(18, -6, 22, 20, '#fff');
    } else if (kind === 2) {
      box(-34, -28, 68, 56, '#fff8ea'); // balık tablosu
      drawFish(ctx, x - 4, y, 17, 0, '#8fd0ff');
    } else {
      ctx.fillStyle = '#fff8ea'; // saat
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 14, y + 6);
      ctx.stroke();
    }
  }

  private node(world: World, n: CoreNode, y: number): void {
    const { ctx } = this;
    const active = n.index === world.current;
    if (n.kind === 'moving') {
      ctx.strokeStyle = 'rgba(58,33,64,.35)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(n.baseX - n.amplitude, y);
      ctx.lineTo(n.baseX + n.amplitude, y);
      ctx.stroke();
    }
    if (!active && n.index > world.current) {
      ctx.fillStyle = 'rgba(255,255,255,.38)';
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -this.clock * 14;
      ctx.beginPath();
      ctx.arc(n.x, y, captureRadius(world), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (n.kind === 'fragile') {
      drawBalloon(ctx, n.x, y, YARN_R + 2, active ? world.orbitTime / CONFIG.fragileTime : 0, this.clock);
    } else {
      const color = n.kind === 'moving' ? '#2ec4b6' : YARNS[n.index % YARNS.length];
      drawYarn(ctx, n.x, y, YARN_R, color, active ? world.angle * -0.8 : n.phase);
    }
  }

  private cat(world: World, cat: Cat, node: CoreNode, sy: (y: number) => number, dt: number, fever: boolean): void {
    const { ctx } = this;
    const { x, y } = world.spark;
    this.squash = Math.max(0, this.squash - dt * 5);
    this.happy = Math.max(0, this.happy - dt);
    if (world.phase === 'dead') {
      this.thread = [];
      if (world.deathCause !== 'void') drawCat(ctx, cat, { x, y: sy(y), r: CAT_R, mood: 'dizzy', tilt: this.clock * 3 });
      return;
    }
    const flying = world.phase === 'flight';

    this.thread.push({ x, y });
    if (this.thread.length > 14) this.thread.shift();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color] of [[6, INK], [3, YARNS[node.index % YARNS.length]]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      if (flying) this.thread.forEach((p, i) => (i ? ctx.lineTo(p.x, sy(p.y)) : ctx.moveTo(p.x, sy(p.y))));
      else {
        ctx.moveTo(node.x, sy(node.y));
        ctx.quadraticCurveTo((node.x + x) / 2, (sy(node.y) + sy(y)) / 2 + 12, x, sy(y));
      }
      ctx.stroke();
    }

    const scared = y - world.voidY < 140 && world.captures > 0;
    const mood: Mood = this.happy > 0 || fever ? 'happy' : scared ? 'scared' : 'normal';
    if (fever) {
      for (let i = 0; i < 3; i++) this.burst(x, y, `hsl(${Math.random() * 360} 95% 60%)`, 1, 60);
    }
    drawCat(ctx, cat, {
      x,
      y: sy(y),
      r: CAT_R,
      mood,
      time: this.clock,
      tilt: flying ? Math.atan2(world.velocity.x, world.velocity.y) : Math.sin(this.clock * 6) * 0.12,
      stretch: flying ? 1.18 : 1 - this.squash * 0.25,
    });
  }

  private water(world: World, top: number): void {
    const { ctx } = this;
    if (top > this.viewHeight + 50) return;
    const t = this.clock;
    const wave = (offset: number, speed: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-20, this.viewHeight + 60);
      for (let x = -20; x <= CONFIG.width + 20; x += 10) {
        ctx.lineTo(x, top + offset + Math.sin(x * 0.045 + t * speed) * 7);
      }
      ctx.lineTo(CONFIG.width + 20, this.viewHeight + 60);
      ctx.fill();
    };
    wave(-8, -2.5, 'rgba(120,210,255,.75)');
    drawDuck(ctx, 66 + Math.sin(t * 0.7) * 20, top - 6 + Math.sin(t * 2.5) * 5, Math.sin(t * 2) * 0.15);
    wave(6, 3.5, 'rgba(33,150,230,.92)');
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const by = top + 30 + ((i * 47 - t * 40) % 160 + 160) % 160;
      ctx.beginPath();
      ctx.arc((i * 67 + 30) % CONFIG.width, by, 3 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (world.phase !== 'dead' && world.captures > 0 && world.spark.y - world.voidY < 100) {
      ctx.fillStyle = `rgba(30,120,220,${0.12 + Math.sin(t * 12) * 0.08})`;
      ctx.fillRect(-20, -20, CONFIG.width + 40, this.viewHeight + 40);
    }
  }

  private drawPopups(sy: (y: number) => number, dt: number): void {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    this.popups = this.popups.filter((p) => (p.age += dt) < 1);
    for (const p of this.popups) {
      p.y += 45 * dt;
      const pop = p.age < 0.15 ? 0.5 + (p.age / 0.15) * 0.7 : Math.max(1, 1.2 - (p.age - 0.15) * 2);
      ctx.save();
      ctx.translate(Math.max(95, Math.min(CONFIG.width - 95, p.x)), sy(p.y));
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, (1 - p.age) * 3);
      ctx.font = `700 ${p.size}px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }
}
