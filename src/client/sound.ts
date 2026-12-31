/** أصوات مولّدة برمجيًا، بلا ملفات */
let ctx: AudioContext | null = null, on = false;
export const soundOn = () => on;
export function setSound(v: boolean) { on = v; if (v) { ctx ??= new AudioContext(); void ctx.resume(); } }
function note(f: number, at: number, dur: number, type: OscillatorType = 'triangle', vol = 0.2) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const SOUNDS = {
  buzz: () => { note(880, 0, 0.5, 'square', 0.09); note(1320, 0.02, 0.6); },
  right: () => { note(523, 0, 0.18); note(659, 0.12, 0.18); note(784, 0.24, 0.4); },
  wrong: () => { note(196, 0, 0.28, 'sawtooth', 0.1); note(147, 0.2, 0.5, 'sawtooth', 0.1); },
  tick: () => note(1000, 0, 0.06, 'sine', 0.12),
  tense: () => { note(220, 0, 0.5); note(233, 0.35, 0.7); },
  gold: () => [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.08, 0.4)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.15, 0.4)),
};
export function play(k: keyof typeof SOUNDS) { if (on) SOUNDS[k](); }
