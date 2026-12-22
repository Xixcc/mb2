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

  private meow(pitch: number, volume: number, delay = 0): void {
    if (!this.sound || !this.ctx) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch * 0.8, start);
    osc.frequency.linearRampToValueAtTime(pitch * 1.25, start + 0.07);
    osc.frequency.linearRampToValueAtTime(pitch * 0.7, start + 0.28);
    filter.type = 'bandpass';
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(900, start);
    filter.frequency.linearRampToValueAtTime(2200, start + 0.1);
    filter.frequency.linearRampToValueAtTime(800, start + 0.28);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
    osc.connect(filter).connect(gain).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  }

  release(): void {
    this.tone(220, 0.12, 'triangle', 0.12, 2.2);
  }

  capture(combo: number): void {
    // Kombo arttıkça nota yükselir: bağımlılık hissinin ucuz ve güçlü parçası.
    const freq = 440 * Math.pow(2, Math.min(combo, 12) / 12);
    this.tone(freq, 0.18, 'sine', 0.2);
    if (combo > 0) this.tone(freq * 1.5, 0.22, 'sine', 0.12, 1, 0.05);
    if (combo === 3) this.meow(620, 0.2, 0.08);
    this.buzz(combo > 0 ? ImpactStyle.Medium : ImpactStyle.Light, 12);
  }

  shard(): void {
    this.tone(1320, 0.08, 'square', 0.05, 1.5);
  }

  fever(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'sawtooth', 0.07, 1, i * 0.07));
    this.meow(700, 0.3, 0.2);
    this.buzz(ImpactStyle.Heavy, 40);
  }

  death(): void {
    this.meow(520, 0.45);
    this.tone(180, 0.5, 'sine', 0.2, 0.25, 0.1);
    this.buzz(ImpactStyle.Heavy, 80);
  }
}
