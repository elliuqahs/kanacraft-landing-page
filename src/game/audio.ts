/** WebAudio: generated room tone + UI sounds. Silent until the visitor turns sound on. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private amb: AudioNode[] = [];
  private muted = true;
  unlock() { if (this.ctx || this.muted) return; this.start(); }
  setMuted(m: boolean) { this.muted = m; if (!m && !this.ctx) this.start(); if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.2); }
  private start() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return;
    const ctx = new AC(); this.ctx = ctx; const master = ctx.createGain(); master.gain.value = this.muted ? 0 : 0.9; master.connect(ctx.destination); this.master = master;
    // brown noise room tone / distant city
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; const g = ctx.createGain(); g.gain.value = 0.16;
    src.connect(lp).connect(g).connect(master); src.start();
    // soft keyboard ticks from the desk
    const tick = () => { if (!this.ctx) return; this.blip(1800 + Math.random() * 600, 0.018, 0.02, 'square', 0.6); setTimeout(tick, 90 + Math.random() * 380); };
    setTimeout(tick, 600);
    this.amb = [src, lp, g];
  }
  private blip(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', slide = 1) {
    const ctx = this.ctx, m = this.master; if (!ctx || !m || this.muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(m); o.start(t); o.stop(t + dur + 0.02);
  }
  place() { this.blip(520, 0.12, 0.14, 'triangle', 1.6); }
  erase() { this.blip(420, 0.14, 0.12, 'triangle', 0.5); }
  no() { this.blip(180, 0.12, 0.1, 'square', 0.8); }
  ui() { this.blip(880, 0.05, 0.06, 'sine', 1.2); }
  dispose() { const c = this.ctx; this.ctx = null; this.amb = []; c?.close().catch(() => {}); }
}
