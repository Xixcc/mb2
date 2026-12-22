import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/** Ses dosyası yok: her şey WebAudio ile üretilir (telif riski ve indirme boyutu sıfır). */
export class Feedback {
  sound = true;
  haptics = true;
  private ctx: AudioContext | null = null;

  unlock(): void {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, slide = 1, delay = 0): void {
    if (this.sound) this.play(freq, duration, type, volume, slide, delay);
  }

  private play(freq: number, duration: number, type: OscillatorType, volume: number, slide = 1, delay = 0): void {
    if (!this.ctx) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * slide, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  private buzz(style: ImpactStyle, ms: number): void {
    if (!this.haptics) return;
    if (Capacitor.isNativePlatform()) void Haptics.impact({ style });
    else navigator.vibrate?.(ms);
  }

  private musicTimer = 0;
  private beat = 0;

  /** Sakin, zıp zıp bir döngü; dosya yok. */
  setMusic(on: boolean): void {
    window.clearInterval(this.musicTimer);
    this.musicTimer = 0;
    if (!on) return;
    const melody = [0, 4, 7, 9, 7, 4, 2, -1, 0, 4, 7, 12, 9, 7, 4, -1];
    const bass = [0, -3, -7, -5];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || document.hidden) return;
      const step = this.beat++ % 64;
      const note = melody[step % melody.length];
      if (note >= 0) this.play(523 * Math.pow(2, note / 12), 0.18, 'triangle', 0.035);
      if (step % 4 === 0) this.play(131 * Math.pow(2, bass[Math.floor(step / 16)] / 12), 0.35, 'sine', 0.09);
    }, 230);
  }

  add(count: number): void {
    // Her malzemede nota bir basamak çıkar: sipariş "tamamlanıyor" hissi.
    this.tone(330 * Math.pow(2, Math.min(count, 10) / 12), 0.09, 'triangle', 0.18, 1.25);
    this.buzz(ImpactStyle.Light, 8);
  }

  serve(fast: boolean, combo: number): void {
    const base = 660 * Math.pow(2, Math.min(combo, 8) / 12);
    this.tone(base, 0.1, 'square', 0.08);
    this.tone(base * 1.5, 0.22, 'square', 0.08, 1, 0.07);
    if (fast) this.tone(base * 2, 0.2, 'sine', 0.12, 1, 0.14);
    this.buzz(ImpactStyle.Medium, 20);
  }

  trash(): void {
    this.tone(200, 0.15, 'triangle', 0.15, 0.5);
  }

  wrong(): void {
    this.tone(160, 0.25, 'sawtooth', 0.15, 0.8);
    this.buzz(ImpactStyle.Heavy, 40);
  }

  angry(): void {
    this.tone(300, 0.35, 'sawtooth', 0.15, 0.4);
    this.buzz(ImpactStyle.Heavy, 70);
  }

  arrive(): void {
    this.tone(880, 0.08, 'sine', 0.08);
    this.tone(1175, 0.12, 'sine', 0.08, 1, 0.08);
  }

  fever(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'sawtooth', 0.07, 1, i * 0.07));
    this.buzz(ImpactStyle.Heavy, 40);
  }

  sizzle(): void {
    for (let i = 0; i < 6; i++) this.tone(2400 + Math.random() * 1600, 0.05, 'sawtooth', 0.025, 0.6, i * 0.03);
  }

  ding(): void {
    this.tone(1568, 0.35, 'sine', 0.18);
    this.tone(2093, 0.4, 'sine', 0.1, 1, 0.08);
  }
}
