/**
 * Original procedural Web Audio API ambience for Spider Life scenes.
 * Safe no-op in headless/Node environments and suspends when hidden or paused.
 */
export class LifeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.source = null;
    this.filter = null;
    this.enabled = false;
    this.volume = 0.25;
    this.profile = '';
    this.active = false;
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;

      source.connect(filter);
      filter.connect(master);
      source.start();

      this.ctx = ctx;
      this.master = master;
      this.source = source;
      this.filter = filter;
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) this.ensureContext();
    this.applyGain();
  }

  setVolume(volume) {
    const next = Number(volume);
    if (Number.isFinite(next)) this.volume = Math.max(0, Math.min(1, next));
    this.applyGain();
  }

  sync({ profile = 'wind', active = true } = {}) {
    this.profile = profile;
    this.active = Boolean(active);
    if (this.filter && this.ctx) {
      const freq = profile === 'rain' ? 920 : profile === 'lab' ? 210 : 420;
      this.filter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.15);
    }
    this.applyGain();
  }

  applyGain() {
    if (!this.ctx || !this.master) return;
    const shouldPlay = this.enabled && this.active && !globalThis.document?.hidden;
    if (shouldPlay && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const target = shouldPlay ? this.volume * 0.35 : 0;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  destroy() {
    try { this.source?.stop(); } catch {}
    try { this.ctx?.close(); } catch {}
    this.ctx = null;
    this.master = null;
    this.source = null;
    this.filter = null;
  }
}
