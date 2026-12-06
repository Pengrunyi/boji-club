import { loadSoundEnabled, saveSoundEnabled } from "../storage/prefs";

class Sfx {
  private ctx: AudioContext | null = null;
  enabled = loadSoundEnabled();

  unlock(): void {
    const ctx = this.context();
    if (ctx.state === "suspended") void ctx.resume();
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    saveSoundEnabled(this.enabled);
    if (this.enabled) this.ui();
    return this.enabled;
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    saveSoundEnabled(on);
  }

  ui(): void {
    this.tone(520, 0.04, "square", 0.03);
  }

  jab(): void {
    this.noise(0.04, 0.05);
    this.tone(210, 0.05, "square", 0.04);
  }

  hook(): void {
    this.noise(0.07, 0.07);
    this.tone(140, 0.09, "sawtooth", 0.04);
  }

  upper(): void {
    this.tone(180, 0.12, "square", 0.05);
    this.tone(320, 0.1, "triangle", 0.03);
  }

  charge(): void {
    this.tone(220, 0.08, "triangle", 0.03);
    this.tone(440, 0.12, "sine", 0.025);
  }

  heavy(): void {
    this.noise(0.12, 0.1);
    this.tone(78, 0.2, "sawtooth", 0.05);
    this.tone(156, 0.16, "square", 0.04);
    this.tone(320, 0.1, "triangle", 0.03);
  }

  gust(): void {
    this.noise(0.08, 0.045);
    this.tone(620, 0.07, "sine", 0.028);
    this.tone(410, 0.11, "triangle", 0.022);
  }

  hit(): void {
    this.noise(0.06, 0.08);
  }

  block(): void {
    this.tone(90, 0.08, "square", 0.04);
  }

  dodge(): void {
    this.tone(420, 0.08, "sine", 0.03);
  }

  hurt(): void {
    this.tone(110, 0.12, "sawtooth", 0.04);
  }

  ko(): void {
    this.tone(160, 0.2, "triangle", 0.05);
    this.tone(80, 0.28, "sine", 0.04);
  }

  win(): void {
    this.tone(523, 0.1, "square", 0.03);
    window.setTimeout(() => this.tone(659, 0.12, "square", 0.03), 110);
    window.setTimeout(() => this.tone(784, 0.16, "square", 0.03), 220);
  }

  private context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number): void {
    if (!this.enabled) return;
    try {
      const ctx = this.context();
      if (ctx.state !== "running") return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      /* audio is optional in this preview */
    }
  }

  private noise(dur: number, gain: number): void {
    if (!this.enabled) return;
    try {
      const ctx = this.context();
      if (ctx.state !== "running") return;
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const amp = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start();
    } catch {
      /* ignore */
    }
  }
}

export const sfx = new Sfx();
