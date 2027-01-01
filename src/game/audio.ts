/** WebAudio: generated lo-fi loop + UI sounds. Silent until the visitor turns sound on. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private amb: AudioNode[] = [];
  private muted = true;
  unlock() { if (this.ctx || this.muted) return; this.start(); }
  setMuted(m: boolean) { this.muted = m; if (!m && !this.ctx) this.start(); if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.2); }
  private timer = 0;
  private start() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return;
    const ctx = new AC(); this.ctx = ctx; const master = ctx.createGain(); master.gain.value = this.muted ? 0 : 0.9; master.connect(ctx.destination); this.master = master;
    this.lofi(ctx, master);
    // soft keyboard ticks from the desk
    const tick = () => { if (!this.ctx) return; this.blip(1800 + Math.random() * 600, 0.018, 0.012, 'square', 0.6); setTimeout(tick, 120 + Math.random() * 420); };
    setTimeout(tick, 600);
  }
  /** Generated lo-fi loop: warm electric-piano chords, round bass, swung drums, vinyl crackle, tape wobble. Written from scratch, no samples. */
  private lofi(ctx: AudioContext, out: AudioNode) {
    const bus = ctx.createGain(); bus.gain.value = 0.55;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200; tone.Q.value = 0.4;
    bus.connect(tone).connect(out);
    // tape wobble on the keys
    const keys = ctx.createGain(); keys.gain.value = 0.5; const wob = ctx.createDelay(0.05); wob.delayTime.value = 0.012;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.35; lfoG.gain.value = 0.003; lfo.connect(lfoG).connect(wob.delayTime); lfo.start();
    keys.connect(wob).connect(bus);
    // noise buffer for drums and crackle
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const crackle = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), cd = crackle.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.8 : 0) + (Math.random() * 2 - 1) * 0.012;
    const cs = ctx.createBufferSource(); cs.buffer = crackle; cs.loop = true; const cg = ctx.createGain(); cg.gain.value = 0.35; const chp = ctx.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 900; cs.connect(chp).connect(cg).connect(bus); cs.start();
    const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    // ii–V–I–vi style loop in F: Gm9, C13, Fmaj9, Dm9 (voicings as MIDI notes)
    const CH = [[55, 58, 62, 65, 69], [48, 58, 62, 64, 69], [53, 57, 60, 64, 67], [50, 57, 60, 64, 65]], BASS = [43, 36, 41, 38];
    const PENTA = [72, 74, 77, 79, 81, 84];
    const bpm = 72, beat = 60 / bpm, bar = beat * 4;
    const note = (f: number, t: number, d: number, v: number, type: OscillatorType, dest: AudioNode, det = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(v * 0.4, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.05);
    };
    const hit = (t: number, v: number, f: number, type: BiquadFilterType, d: number) => {
      const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = nb; fl.type = type; fl.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(fl).connect(g).connect(bus); n.start(t, Math.random()); n.stop(t + d + 0.02);
    };
    const kick = (t: number) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.35); };
    let next = ctx.currentTime + 0.2, k = 0;
    const schedule = () => {
      if (!this.ctx) return;
      while (next < ctx.currentTime + 1.2) {
        const t = next, ci = k % 4;
        for (const [j, m] of CH[ci].entries()) { note(mtof(m), t + j * 0.012, bar * 0.95, 0.05, 'sine', keys, (Math.random() - 0.5) * 8); note(mtof(m), t + j * 0.012, bar * 0.5, 0.012, 'triangle', keys, 7); }
        note(mtof(BASS[ci]), t, beat * 1.6, 0.22, 'sine', bus); note(mtof(BASS[ci] + 7), t + beat * 2.5, beat * 1.2, 0.16, 'sine', bus);
        for (let b = 0; b < 8; b++) {
          const sw = b % 2 ? beat * 0.58 : 0, tb = t + Math.floor(b / 2) * beat + sw;
          if (b === 0 || b === 5) kick(tb);
          if (b === 2 || b === 6) hit(tb, 0.16, 1800, 'bandpass', 0.18);
          hit(tb, b % 2 ? 0.025 : 0.04, 7000, 'highpass', 0.05);
        }
        if (k % 2 === 1) for (let i = 0; i < 3; i++) if (Math.random() < 0.6) note(mtof(PENTA[Math.floor(Math.random() * PENTA.length)]), t + beat * (1 + i) + (Math.random() < 0.5 ? beat * 0.5 : 0), beat * 1.4, 0.03, 'sine', keys);
        next += bar; k++;
      }
    };
    schedule(); this.timer = window.setInterval(schedule, 250);
    this.amb = [bus, tone, keys, wob, lfo, cs];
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
  dispose() { clearInterval(this.timer); const c = this.ctx; this.ctx = null; this.amb = []; c?.close().catch(() => {}); }
}
