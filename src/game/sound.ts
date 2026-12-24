class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions until next gesture
      });
    }
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startOffset = 0,
    endFrequency?: number
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCatch(isGolden = false): void {
    if (isGolden) {
      this.tone(784, 0.14, 'triangle', 0.16, 0, 1046);
      this.tone(1046, 0.18, 'sine', 0.14, 0.06, 1318);
      return;
    }
    // Crisp snappy pop chime for crispy pork rind
    this.tone(520, 0.09, 'triangle', 0.14, 0, 740);
    this.tone(860, 0.07, 'sine', 0.08, 0.03, 980);
  }

  public playHit(): void {
    this.tone(210, 0.22, 'sawtooth', 0.13, 0, 92);
    this.tone(140, 0.18, 'square', 0.06, 0.04, 70);
  }

  public playBonus(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.16, idx * 0.07);
    });
  }

  public playTick(): void {
    this.tone(880, 0.055, 'sine', 0.06);
  }

  public playStart(): void {
    this.tone(440, 0.1, 'triangle', 0.12, 0, 587.33);
    this.tone(587.33, 0.14, 'triangle', 0.14, 0.08, 880);
  }

  public playGameOver(): void {
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === 4 ? 0.4 : 0.14, 'triangle', 0.15, idx * 0.1);
    });
  }
}

export const soundFx = new SoundEffects();
