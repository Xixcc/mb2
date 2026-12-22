import { CONFIG } from '../core/config';
import { captureRadius, currentNode } from '../core/world';
import type { World } from '../core/types';
import type { Skin } from '../meta/skins';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

/** Skor yükseldikçe arka plan rengi değişir: "bir sonraki bölgeyi göreyim" merakı. */
const ZONES = [225, 265, 310, 350, 20, 165];
export const ZONE_SIZE = 40;

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private popups: Popup[] = [];
  private trail: { x: number; y: number }[] = [];
  private stars = Array.from({ length: 70 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: 0.1 + Math.random() * 0.4,
  }));
  private scale = 1;
  private viewHeight = 800;
  private camY = 0;
  private shake = 0;
  private hue = ZONES[0];

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = this.canvas.width / CONFIG.width;
    this.viewHeight = this.canvas.height / this.scale;
  }

  reset(world: World): void {
    this.particles = [];
    this.popups = [];
    this.trail = [];
    this.camY = currentNode(world).y;
  }

  burst(x: number, y: number, color: string, count: number, speed = 220): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, color });
    }
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  popup(x: number, y: number, text: string, color: string): void {
    this.popups.push({ x, y, text, color, life: 0.8 });
  }

  addShake(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  draw(world: World, skin: Skin, dt: number): void {
    const { ctx } = this;
    const node = currentNode(world);
    this.camY += (node.y - this.camY) * Math.min(1, dt * 6);
    const fever = world.feverLeft > 0;

    const targetHue = fever ? 320 : ZONES[Math.floor(world.score / ZONE_SIZE) % ZONES.length];
    this.hue += ((((targetHue - this.hue) % 360) + 540) % 360 - 180) * Math.min(1, dt * 3);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    bg.addColorStop(0, `hsl(${this.hue} 55% ${fever ? 16 : 7}%)`);
    bg.addColorStop(1, `hsl(${this.hue + 40} 65% ${fever ? 24 : 14}%)`);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.scale(this.scale, this.scale);
    // Odak çekirdeği ekranın %68'inde: baş parmağın üstünde, önü açık.
    const anchor = this.viewHeight * 0.68;
    const sy = (y: number) => anchor - (y - this.camY);

    ctx.fillStyle = '#ffffff';
    for (const s of this.stars) {
      ctx.globalAlpha = s.depth;
      const y = (((s.y * this.viewHeight + this.camY * s.depth) % this.viewHeight) + this.viewHeight) % this.viewHeight;
      ctx.fillRect(s.x * CONFIG.width, y, 1.5 + s.depth * 2, 1.5 + s.depth * 2);
    }
    ctx.globalAlpha = 1;

    this.shake = Math.max(0, this.shake - dt * 40);
    ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    const capture = captureRadius(world);
    for (const n of world.nodes) {
      const y = sy(n.y);
      if (n.broken || y < -80 || y > this.viewHeight + 80) continue;
      const active = n.index === world.current;
      const hue = n.kind === 'fragile' ? 15 : n.kind === 'moving' ? 135 : this.hue + 160;
      ctx.strokeStyle = `hsl(${hue} 100% 70% / ${active ? 0.55 : 0.28})`;
      ctx.lineWidth = 2;
      ctx.setLineDash(n.kind === 'fragile' ? [8, 8] : []);
      ctx.beginPath();
      ctx.arc(n.x, y, active ? CONFIG.orbitRadius : capture, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      this.glow(n.x, y, active ? 30 : 24, `hsl(${hue} 100% 65%)`);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(n.x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      if (active && n.kind === 'fragile') {
        ctx.strokeStyle = '#ff6b3d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(n.x, y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - world.orbitTime / CONFIG.fragileTime));
        ctx.stroke();
      }
    }

    for (const s of world.shards) {
      if (s.taken) continue;
      const y = sy(s.y);
      const r = 7 + Math.sin(world.time * 6 + s.id) * 1.5;
      this.glow(s.x, y, 16, '#ffe45e');
      ctx.fillStyle = '#ffe45e';
      ctx.beginPath();
      ctx.moveTo(s.x, y - r);
      ctx.lineTo(s.x + r * 0.7, y);
      ctx.lineTo(s.x, y + r);
      ctx.lineTo(s.x - r * 0.7, y);
      ctx.fill();
    }

    for (const m of world.mines) {
      const y = sy(m.y);
      this.glow(m.x, y, 24, '#ff2d55');
      ctx.strokeStyle = '#ff2d55';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + world.time;
        ctx.moveTo(m.x, y);
        ctx.lineTo(m.x + Math.cos(a) * CONFIG.mineRadius * 1.4, y + Math.sin(a) * CONFIG.mineRadius * 1.4);
      }
      ctx.stroke();
    }

    // İlk birkaç zıplamada nişan çizgisi: öğretici metin yerine.
    if (world.phase === 'orbit' && world.captures < 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 9]);
      ctx.beginPath();
      ctx.moveTo(world.spark.x, sy(world.spark.y));
      ctx.lineTo(
        world.spark.x - Math.sin(world.angle) * world.spin * 150,
        sy(world.spark.y + Math.cos(world.angle) * world.spin * 150),
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (world.phase !== 'dead') {
      this.trail.push({ ...world.spark });
      if (this.trail.length > 18) this.trail.shift();
      this.trail.forEach((p, i) => {
        ctx.globalAlpha = (i / this.trail.length) * 0.6;
        ctx.fillStyle = skin.trail;
        ctx.beginPath();
        ctx.arc(p.x, sy(p.y), (CONFIG.sparkRadius * (i + 2)) / (this.trail.length + 2), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      this.glow(world.spark.x, sy(world.spark.y), fever ? 36 : 24, skin.trail);
      ctx.fillStyle = skin.color;
      ctx.beginPath();
      ctx.arc(world.spark.x, sy(world.spark.y), CONFIG.sparkRadius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.trail = [];
    }

    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, sy(p.y) - 2, 4, 4);
    }

    ctx.textAlign = 'center';
    ctx.font = '800 18px system-ui, sans-serif';
    this.popups = this.popups.filter((p) => (p.life -= dt) > 0);
    for (const p of this.popups) {
      p.y += 50 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, Math.max(70, Math.min(CONFIG.width - 70, p.x)), sy(p.y));
    }
    ctx.globalAlpha = 1;

    // Yükselen boşluk.
    const top = sy(world.voidY);
    if (top < this.viewHeight + 40) {
      const grad = ctx.createLinearGradient(0, top - 40, 0, top + 80);
      grad.addColorStop(0, 'rgba(255,40,110,0)');
      grad.addColorStop(0.35, 'rgba(255,40,110,0.75)');
      grad.addColorStop(1, 'rgba(10,0,20,0.97)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, this.viewHeight + 60);
      for (let x = -20; x <= CONFIG.width + 20; x += 20) {
        ctx.lineTo(x, top + Math.sin(x * 0.05 + world.time * 5) * 7);
      }
      ctx.lineTo(CONFIG.width + 20, this.viewHeight + 60);
      ctx.fill();
    }
  }

  private glow(x: number, y: number, radius: number, color: string): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = color;
    for (const k of [1, 0.65, 0.4]) {
      ctx.beginPath();
      ctx.arc(x, y, radius * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
