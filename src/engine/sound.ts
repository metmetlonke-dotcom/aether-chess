type SoundName =
  | 'move'
  | 'capture'
  | 'check'
  | 'checkmate'
  | 'promotion'
  | 'start'
  | 'end';

class SoundManager {
  private ctx: AudioContext | null = null;
  private userInteracted = false;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public unlock(): void {
    this.userInteracted = true;
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public play(name: SoundName): void {
    if (!this.enabled || !this.userInteracted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    switch (name) {
      case 'move':
        this.tone(now, 240, 140, 0.065, 'triangle', 0.14);
        break;
      case 'capture':
        this.tone(now, 320, 95, 0.11, 'sawtooth', 0.16);
        this.tone(now + 0.015, 520, 220, 0.07, 'sine', 0.12);
        break;
      case 'check':
        this.tone(now, 660, 880, 0.14, 'sine', 0.18);
        this.tone(now + 0.06, 990, 740, 0.16, 'triangle', 0.12);
        break;
      case 'promotion':
        this.tone(now, 440, 554, 0.1, 'sine', 0.14);
        this.tone(now + 0.08, 554, 659, 0.1, 'sine', 0.14);
        this.tone(now + 0.16, 659, 880, 0.18, 'triangle', 0.16);
        break;
      case 'checkmate':
        this.tone(now, 220, 110, 0.35, 'sawtooth', 0.16);
        this.tone(now + 0.05, 440, 330, 0.25, 'sine', 0.16);
        this.tone(now + 0.18, 660, 880, 0.4, 'triangle', 0.18);
        break;
      case 'start':
        this.tone(now, 330, 440, 0.12, 'sine', 0.12);
        this.tone(now + 0.09, 440, 660, 0.16, 'sine', 0.14);
        break;
      case 'end':
        this.tone(now, 440, 293, 0.22, 'triangle', 0.13);
        this.tone(now + 0.12, 293, 220, 0.28, 'sine', 0.12);
        break;
    }
  }

  private tone(
    startTime: number,
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

export const soundManager = new SoundManager();
