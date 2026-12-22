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
    if (!this.sound || !this.ctx) return;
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

  release(): void {
    this.tone(220, 0.12, 'triangle', 0.12, 2.2);
  }

  capture(combo: number): void {
    // Kombo arttıkça nota yükselir: bağımlılık hissinin ucuz ve güçlü parçası.
    const freq = 440 * Math.pow(2, Math.min(combo, 12) / 12);
    this.tone(freq, 0.18, 'sine', 0.2);
    if (combo > 0) this.tone(freq * 1.5, 0.22, 'sine', 0.12, 1, 0.05);
    this.buzz(combo > 0 ? ImpactStyle.Medium : ImpactStyle.Light, 12);
  }

  shard(): void {
    this.tone(1320, 0.08, 'square', 0.05, 1.5);
  }

  fever(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'sawtooth', 0.07, 1, i * 0.07));
    this.buzz(ImpactStyle.Heavy, 40);
  }

  death(): void {
    this.tone(180, 0.5, 'sawtooth', 0.2, 0.25);
    this.buzz(ImpactStyle.Heavy, 80);
  }
}
