/** موسيقى ومؤثرات مولّدة برمجيًا بالكامل، بلا ملفات ولا حقوق لأحد */
export type Mood = 'off' | 'lobby' | 'pick' | 'read' | 'buzz' | 'answer' | 'decisive';

// مقام قريب من الحجاز على ري
const HZ = (semi: number) => 146.83 * 2 ** (semi / 12);
interface Style { bpm: number; bass: (number | null)[]; lead: (number | null)[]; dum: number[]; tek: number[]; pulse: boolean; level: number }
const _ = null;
const STYLES: Record<Exclude<Mood, 'off'>, Style> = {
  // 16 خانة لكل مازورة، والمازورات تتوالى
  lobby: { bpm: 96, bass: [0, _, _, _, 0, _, _, 7, 5, _, _, _, 4, _, 1, _], lead: [12, _, _, 13, _, _, 16, _, 17, _, 16, _, 13, _, 12, _, _, _, 19, _, 17, _, 16, _, 13, _, 16, _, 12, _, _, _], dum: [0, 8], tek: [4, 12, 14], pulse: false, level: 0.8 },
  pick: { bpm: 108, bass: [0, _, 0, _, _, _, 7, _, 5, _, 5, _, 4, _, 1, _], lead: [_, _, 12, _, _, 16, _, _, _, _, 17, _, 16, _, 13, _], dum: [0, 8, 10], tek: [2, 6, 12, 14], pulse: false, level: 0.8 },
  read: { bpm: 84, bass: [0, _, _, _, _, _, _, _, 1, _, _, _, _, _, _, _], lead: [], dum: [0], tek: [], pulse: false, level: 0.45 },
  buzz: { bpm: 124, bass: [0, _, 0, 0, _, 0, 1, _, 0, _, 0, 0, _, 4, 1, _], lead: [_, _, _, _, 12, _, 13, _, _, _, _, _, 16, _, 13, _], dum: [0, 6, 8], tek: [2, 4, 10, 12, 14, 15], pulse: false, level: 0.85 },
  answer: { bpm: 132, bass: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1], lead: [_, _, _, _, 12, _, _, _, _, _, _, _, 13, _, _, _], dum: [0, 3, 8, 11], tek: [4, 12], pulse: true, level: 0.8 },
  decisive: { bpm: 146, bass: [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 4, 4, 5, 5], lead: [12, _, 13, _, 12, _, 13, _, 16, _, 13, _, 17, _, 16, _], dum: [0, 3, 6, 8, 11, 14], tek: [2, 4, 10, 12, 13, 15], pulse: true, level: 0.9 },
};

export class Band {
  music: GainNode; fx: GainNode; private noise: AudioBuffer; private step = 0; private next = 0; private mood: Mood = 'off';
  constructor(public ctx: BaseAudioContext) {
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; const trim = ctx.createGain(); trim.gain.value = 0.85; out.connect(trim).connect(ctx.destination);
    this.music = ctx.createGain(); this.fx = ctx.createGain(); this.music.gain.value = 1.25; this.fx.gain.value = 1.25; this.music.connect(out); this.fx.connect(out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  tone(f: number, t: number, dur: number, type: OscillatorType, vol: number, to: AudioNode, slide?: number) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  hit(t: number, dur: number, freq: number, vol: number, to: AudioNode) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  setMood(m: Mood, now = this.ctx.currentTime) { if (m === this.mood) return; this.mood = m; this.step = 0; this.next = Math.max(now + 0.05, 0); }
  /** يجدول النغمات حتى اللحظة until */
  schedule(until: number) {
    if (this.mood === 'off') return; const s = STYLES[this.mood], dt = 60 / s.bpm / 4, m = this.music, v = s.level;
    if (this.next < this.ctx.currentTime - 0.2) this.next = this.ctx.currentTime + 0.05; // بعد نوم التبويب
    for (; this.next < until; this.next += dt, this.step++) {
      const t = this.next, k = this.step % 16, b = s.bass[k], l = s.lead.length ? s.lead[this.step % s.lead.length] : null;
      if (b != null) this.tone(HZ(b - 12), t, dt * (s.pulse ? 0.9 : 2.2), s.pulse ? 'sawtooth' : 'triangle', (s.pulse ? 0.13 : 0.34) * v, m);
      if (l != null) { this.tone(HZ(l), t, dt * 3, 'triangle', 0.17 * v, m); this.tone(HZ(l + 12), t, dt * 1.4, 'sine', 0.05 * v, m); }
      if (s.dum.includes(k)) this.tone(130, t, 0.2, 'sine', 0.6 * v, m, 52);
      if (s.tek.includes(k)) this.hit(t, 0.07, 3200, 0.3 * v, m);
      if (this.mood === 'read' && k === 0) [0, 7, 13].forEach((n) => this.tone(HZ(n), t, dt * 15, 'sine', 0.06, m));
    }
  }
  play(k: Fx, t = this.ctx.currentTime + 0.01) {
    const f = this.fx, claps = (n: number, len: number) => { for (let i = 0; i < n; i++) this.hit(t + 0.15 + Math.random() * len, 0.05 + Math.random() * 0.05, 900 + Math.random() * 1500, 0.1 + 0.12 * Math.random(), f); };
    if (k === 'buzz') { this.tone(740, t, 0.45, 'square', 0.13, f); this.tone(1110, t, 0.55, 'triangle', 0.3, f); this.tone(90, t, 0.35, 'sine', 0.6, f, 45); }
    if (k === 'right') { [0, 4, 7, 12].forEach((n, i) => this.tone(523 * 2 ** (n / 12), t + i * 0.085, 0.4, 'triangle', 0.3, f)); claps(45, 1.1); }
    if (k === 'wrong') { this.tone(233, t, 0.28, 'sawtooth', 0.16, f, 185); this.tone(175, t + 0.24, 0.6, 'sawtooth', 0.18, f, 98); }
    if (k === 'tick') { this.tone(1250, t, 0.07, 'square', 0.12, f); this.tone(95, t, 0.16, 'sine', 0.6, f, 50); }
    if (k === 'tense') { this.tone(110, t, 1.1, 'sawtooth', 0.14, f, 220); this.hit(t + 0.9, 0.5, 5200, 0.25, f); this.tone(65, t + 0.95, 0.6, 'sine', 0.7, f, 38); }
    if (k === 'gold') { [0, 4, 7, 11, 14, 19].forEach((n, i) => { this.tone(784 * 2 ** (n / 12), t + i * 0.06, 0.5, 'sine', 0.2, f); }); this.hit(t + 0.3, 0.6, 8000, 0.12, f); }
    if (k === 'win') { ([[0, 0], [0, 0.14], [0, 0.28], [5, 0.42], [4, 0.7], [5, 0.84], [9, 0.98], [12, 1.2]] as const).forEach(([n, d]) => { this.tone(392 * 2 ** (n / 12), t + d, 0.45, 'triangle', 0.3, f); this.tone(196 * 2 ** (n / 12), t + d, 0.4, 'sawtooth', 0.09, f); }); [0, 0.42, 0.7, 1.2].forEach((d) => this.tone(120, t + d, 0.25, 'sine', 0.6, f, 48)); claps(170, 3); }
  }
}
export type Fx = 'buzz' | 'right' | 'wrong' | 'tick' | 'tense' | 'gold' | 'win';

let band: Band | null = null, live = false, music = true, want: Mood = 'off', hold = 0;
/** يجب أن يُستدعى من ضغطة: المتصفحات تمنع الصوت قبلها */
export function setSound(on: boolean) {
  live = on;
  if (on && !band) { const c = new AudioContext(); band = new Band(c); setInterval(() => { if (live && music && band && c.currentTime >= hold) { band.setMood(want); band.schedule(c.currentTime + 0.25); } }, 60); }
  const c = band?.ctx as AudioContext | undefined; if (on) void c?.resume(); else void c?.suspend();
}
export function setMusic(on: boolean) { music = on; if (band) { band.music.gain.setTargetAtTime(on ? 1.25 : 0, band.ctx.currentTime, 0.05); if (!on) band.setMood('off'); } }
export const soundState = () => ({ on: live, music });
export function mood(m: Mood) { want = m; }
export function play(k: Fx) {
  if (!live || !band) return; band.play(k);
  // تسكت الموسيقى لحظة كي يُسمع الفوز والحكم
  const quiet = { win: 3.4, wrong: 0.7, right: 0.6, buzz: 0.35, tense: 0, gold: 0, tick: 0 }[k];
  if (quiet) { hold = band.ctx.currentTime + quiet; band.setMood('off'); }
}
