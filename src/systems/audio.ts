// Procedural audio: generative melancholic music, ambience (sea, rain, wind) and sfx. No audio files.
import { settings } from './state';

type Theme = 'title' | 'hub' | 'station' | 'garden' | 'library' | 'woods' | 'lighthouse' | 'memory' | 'night' | 'silent';
const NOTE = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const THEMES: Record<Theme, { root: number; scale: number[]; chords: number[][]; bpm: number; density: number; bell?: boolean; pad: number }> = {
  title: { root: 57, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [-9, -5, 0, 3], [-2, 2, 5, 9]], bpm: 62, density: 0.45, pad: 0.9 },
  hub: { root: 57, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 3, 7, 10], [5, 9, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]], bpm: 72, density: 0.55, pad: 0.7 },
  station: { root: 50, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -1, 2, 5]], bpm: 60, density: 0.4, pad: 0.8 },
  garden: { root: 60, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 4, 7, 11], [2, 6, 9, 14], [-3, 0, 4, 7], [5, 9, 12, 16]], bpm: 76, density: 0.6, pad: 0.6 },
  library: { root: 52, scale: [0, 1, 3, 5, 7, 8, 10], chords: [[0, 3, 7], [1, 5, 8], [-4, 0, 3], [-2, 1, 5]], bpm: 54, density: 0.32, pad: 0.9 },
  woods: { root: 62, scale: [0, 2, 5, 7, 9], chords: [[0, 7, 14], [-3, 4, 9], [-5, 2, 7], [-7, 0, 5]], bpm: 50, density: 0.3, bell: true, pad: 0.7 },
  lighthouse: { root: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], bpm: 58, density: 0.45, pad: 1 },
  memory: { root: 64, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7, 11], [-3, 0, 4, 9], [-8, -5, 0, 4], [-5, -1, 2, 7]], bpm: 56, density: 0.5, bell: true, pad: 1 },
  night: { root: 55, scale: [0, 2, 3, 7, 9], chords: [[0, 3, 7], [-4, 0, 3, 7], [-2, 2, 5], [-5, -2, 2]], bpm: 56, density: 0.3, bell: true, pad: 0.8 },
  silent: { root: 57, scale: [0], chords: [[0]], bpm: 60, density: 0, pad: 0 },
};

class AudioMgr {
  ctx: AudioContext | null = null; master!: GainNode; music!: GainNode; sfx!: GainNode; amb!: GainNode; verb!: ConvolverNode; verbIn!: GainNode;
  theme: Theme = 'silent'; nextBeat = 0; beat = 0; chordIdx = 0; lastNote = 0; timer: number | null = null;
  sea?: GainNode; rain?: GainNode; wind?: GainNode; noise!: AudioBuffer;
  started = false;

  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { this.ctx = null; return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(this.master);
    this.music = c.createGain(); this.sfx = c.createGain(); this.amb = c.createGain();
    this.music.connect(comp); this.sfx.connect(comp); this.amb.connect(comp);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(3.2); this.verbIn = c.createGain(); this.verbIn.gain.value = 0.9;
    this.verbIn.connect(this.verb); const vOut = c.createGain(); vOut.gain.value = 0.55; this.verb.connect(vOut); vOut.connect(comp);
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.noise.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 2; }
    this.applyVolumes();
    // ambience beds
    this.sea = this.bed(380, 0.6, 0.09); this.rain = this.bed(5200, 0.3, 0, 'highpass'); this.wind = this.bed(700, 2.5, 0, 'bandpass');
    this.timer = window.setInterval(() => this.tick(), 60);
  }
  resume() { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); this.started = true; }
  applyVolumes() { if (!this.ctx) return; this.master.gain.value = settings.master; this.music.gain.value = settings.music * 0.55; this.sfx.gain.value = settings.sfx * 0.9; this.amb.gain.value = settings.sfx * 0.8; }
  impulse(sec: number) { const c = this.ctx!; const len = c.sampleRate * sec; const buf = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } return buf; }
  bed(freq: number, lfo: number, gain: number, type: BiquadFilterType = 'lowpass') {
    const c = this.ctx!; const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = type === 'bandpass' ? 0.8 : 0.5;
    const g = c.createGain(); g.gain.value = gain; const mod = c.createGain(); mod.gain.value = 0;
    const o = c.createOscillator(); o.frequency.value = 1 / (lfo * 8); const og = c.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(mod.gain);
    src.connect(f); f.connect(mod); mod.connect(g); g.connect(this.amb);
    const base = c.createConstantSource ? c.createConstantSource() : null; if (base) { base.offset.value = 0.6; base.connect(mod.gain); base.start(); }
    if (type === 'bandpass') { const o2 = c.createOscillator(); o2.frequency.value = 0.07; const o2g = c.createGain(); o2g.gain.value = 300; o2.connect(o2g); o2g.connect(f.frequency); o2.start(); }
    o.start(); src.start(); return g;
  }
  setAmb(sea: number, rain: number, wind: number) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.sea!.gain.setTargetAtTime(sea * 0.16, t, 1.2); this.rain!.gain.setTargetAtTime(rain * 0.12, t, 1.2); this.wind!.gain.setTargetAtTime(wind * 0.18, t, 1.5);
  }
  setTheme(t: Theme) { if (t === this.theme) return; this.theme = t; this.chordIdx = 0; this.beat = 0; }
  tick() {
    const c = this.ctx; if (!c || this.theme === 'silent') return;
    const th = THEMES[this.theme]; const spb = 60 / th.bpm;
    if (this.nextBeat < c.currentTime) this.nextBeat = c.currentTime + 0.05;
    while (this.nextBeat < c.currentTime + 0.25) {
      const t = this.nextBeat; const bar = this.beat % 8;
      if (bar === 0) { const ch = th.chords[this.chordIdx % th.chords.length]; this.chordIdx++; this.pad(ch.map(n => th.root - 12 + n), t, spb * 8, th.pad); this.piano(th.root - 24 + ch[0], t, 0.16, 3.5); }
      if (Math.random() < th.density && bar !== 7) {
        const ch = th.chords[(this.chordIdx - 1 + th.chords.length) % th.chords.length];
        let idx = this.lastNote + Math.floor(Math.random() * 5) - 2; idx = Math.max(0, Math.min(th.scale.length * 2 - 1, idx)); this.lastNote = idx;
        let m = th.root + 12 + th.scale[idx % th.scale.length] + Math.floor(idx / th.scale.length) * 12;
        if (Math.random() < 0.35) m = th.root + 12 + ch[Math.floor(Math.random() * ch.length)];
        const off = Math.random() < 0.3 ? spb / 2 : 0;
        if (th.bell) this.bell(m + 12, t + off, 0.07); else this.piano(m, t + off, 0.11, 2.4);
      }
      this.beat++; this.nextBeat += spb;
    }
  }
  pad(notes: number[], t: number, dur: number, amt: number) {
    if (!this.ctx || amt <= 0) return; const c = this.ctx;
    for (const n of notes) {
      for (const det of [-6, 6]) {
        const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = NOTE(n); o.detune.value = det;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018 * amt, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur * 1.05);
        o.connect(f); f.connect(g); g.connect(this.music); g.connect(this.verbIn); o.start(t); o.stop(t + dur * 1.1);
      }
    }
  }
  piano(m: number, t: number, vol: number, dec: number, out?: AudioNode) {
    if (!this.ctx) return; const c = this.ctx; const fr = NOTE(m);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dec);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(fr * 6, t); f.frequency.exponentialRampToValueAtTime(fr * 1.5, t + dec * 0.6);
    for (const [mult, a] of [[1, 1], [2, 0.35], [3, 0.12], [4.01, 0.06]]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fr * mult; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(f); o.start(t); o.stop(t + dec + 0.1); }
    f.connect(g); g.connect(out || this.music); g.connect(this.verbIn);
  }
  bell(m: number, t: number, vol: number, out?: AudioNode, pan = 0) {
    if (!this.ctx) return; const c = this.ctx; const fr = NOTE(m);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + 4);
    const p = c.createStereoPanner(); p.pan.value = pan;
    for (const [mult, a] of [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.93, 0.08]]) { const o = c.createOscillator(); o.frequency.value = fr * mult; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 4.1); }
    g.connect(p); p.connect(out || this.music); p.connect(this.verbIn);
  }
  // ---------------- sfx
  sfxPlay(name: string, opt: { pan?: number; vol?: number } = {}) {
    if (!this.ctx) return; const c = this.ctx; const t = c.currentTime; const vol = opt.vol ?? 1;
    const noiseHit = (freq: number, dur: number, v: number, type: BiquadFilterType = 'bandpass', q = 1) => {
      const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
    };
    switch (name) {
      case 'step_grass': noiseHit(900 + Math.random() * 300, 0.07, 0.05); break;
      case 'step_stone': noiseHit(2200 + Math.random() * 500, 0.05, 0.05, 'bandpass', 2); break;
      case 'step_wood': noiseHit(500 + Math.random() * 100, 0.08, 0.09, 'bandpass', 3); break;
      case 'step_sand': noiseHit(3000, 0.09, 0.03, 'highpass'); break;
      case 'blip': { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 520 + Math.random() * 40; const g = c.createGain(); g.gain.setValueAtTime(0.025 * vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.06); break; }
      case 'select': this.bell(84, t, 0.035, this.sfx); break;
      case 'confirm': this.bell(79, t, 0.05, this.sfx); this.bell(86, t + 0.07, 0.04, this.sfx); break;
      case 'item': [72, 76, 79, 84].forEach((n, i) => this.bell(n, t + i * 0.08, 0.05, this.sfx)); break;
      case 'memory': [64, 71, 76, 79, 83, 88].forEach((n, i) => this.bell(n, t + i * 0.13, 0.05, this.sfx)); noiseHit(6000, 1.6, 0.02, 'highpass'); break;
      case 'page': noiseHit(3500, 0.25, 0.08, 'bandpass', 0.6); break;
      case 'door': noiseHit(180, 0.35, 0.25, 'lowpass'); noiseHit(900, 0.25, 0.05, 'bandpass', 8); break;
      case 'chime': this.bell(88 + [0, 3, 5, 7][Math.floor(Math.random() * 4)], t, 0.06 * vol, this.sfx, opt.pan || 0); break;
      case 'water': noiseHit(1400, 0.6, 0.12, 'bandpass', 0.7); break;
      case 'clock': [0, 0.5].forEach(d => { const o = c.createOscillator(); o.frequency.value = 2400; const g = c.createGain(); g.gain.setValueAtTime(0.03, t + d); g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.03); o.connect(g); g.connect(this.sfx); o.start(t + d); o.stop(t + d + 0.05); }); break;
      case 'whistle': { for (const fr of [523, 659]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr * 2; f.Q.value = 2; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.1); g.gain.setValueAtTime(0.03, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.5); o.connect(f); f.connect(g); g.connect(this.sfx); g.connect(this.verbIn); o.start(t); o.stop(t + 1.6); } break; }
      case 'fail': { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.25); const g = c.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.32); break; }
      case 'splash': noiseHit(800, 0.5, 0.15, 'lowpass'); break;
      case 'whoosh': noiseHit(600, 0.9, 0.08, 'bandpass', 0.5); break;
    }
  }
}
export const audio = new AudioMgr();
export type { Theme };
