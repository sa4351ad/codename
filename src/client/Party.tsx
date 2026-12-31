import { useEffect, useRef, useState } from 'react';
import type { Team } from '../core/board';
import { COLORS } from '../core/colors';
import { sock, type View } from './net';
import { play } from './sound';

/** درجات من لون الفريق لقصاصات الاحتفال */
const shades = (hex: string) => { const n = parseInt(hex.slice(1), 16), mix = (k: number) => `rgb(${[16, 8, 0].map((b) => { const x = (n >> b) & 255; return Math.round(x + (255 - x) * k); }).join(',')})`; return [mix(0.3), hex, mix(0.7), '#ffffff']; };
const GOLD = ['#ffc53d', '#ffe08a', '#fff3c4', '#ff9f1a'];
interface P { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; c: string; life: number; round: boolean; drag: number }

/** قصاصات وألعاب نارية وذهب متساقط على لوحة canvas واحدة */
class Stage {
  ps: P[] = []; raf = 0; last = 0; timers: ReturnType<typeof setTimeout>[] = [];
  constructor(private cv: HTMLCanvasElement) {}
  private add(n: number, f: () => Partial<P>) { for (let i = 0; i < n && this.ps.length < 900; i++) this.ps.push({ x: 0, y: 0, vx: 0, vy: 0, s: 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, c: '#fff', life: 3, round: false, drag: 0.985, ...f() }); this.run(); }
  private pick(c: string[]) { return c[Math.floor(Math.random() * c.length)]!; }
  cannons(cols: string[], n: number) { const { innerWidth: w, innerHeight: h } = window, u = Math.min(w, h) / 700; [0, 1].forEach((side) => this.add(n, () => { const a = (side ? -1 : 1) * (0.25 + Math.random() * 0.75), v = (650 + Math.random() * 650) * u; return { x: side ? w : 0, y: h * 0.9, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, s: (6 + Math.random() * 8) * u, c: this.pick(cols), life: 3.5 }; })); }
  rain(cols: string[], n: number) { const w = innerWidth, u = Math.min(w, innerHeight) / 700; this.add(n, () => ({ x: Math.random() * w, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 60, vy: 180 + Math.random() * 160, s: (9 + Math.random() * 8) * u, c: this.pick(cols), life: 4.5, round: true, drag: 1 })); }
  burst(cols: string[]) { const w = innerWidth, h = innerHeight, x = w * (0.15 + Math.random() * 0.7), y = h * (0.12 + Math.random() * 0.4), c = this.pick(cols), u = Math.min(w, h) / 700; this.add(70, () => { const a = Math.random() * 6.283, v = (120 + Math.random() * 330) * u; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (3 + Math.random() * 4) * u, c, life: 1.5, round: true, drag: 0.965 }; }); }
  fireworks(cols: string[], secs: number) { for (let t = 0; t < secs * 1000; t += 380) this.timers.push(setTimeout(() => this.burst(cols), t)); }
  private run() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  private frame = (now: number) => {
    const cv = this.cv, g = cv.getContext('2d')!, dt = Math.min(0.04, (now - this.last) / 1000); this.last = now;
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    g.clearRect(0, 0, cv.width, cv.height);
    this.ps = this.ps.filter((p) => (p.life -= dt) > 0 && p.y < cv.height + 40);
    for (const p of this.ps) {
      const k = p.drag ** (dt * 60); p.vx *= k; p.vy = p.vy * k + (p.drag === 1 ? 60 : p.life < 1.5 && p.round ? 160 : 520) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.globalAlpha = Math.min(1, p.life * 1.6); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      if (p.round) { g.beginPath(); g.ellipse(0, 0, p.s, p.drag === 1 ? p.s * Math.abs(Math.cos(p.r * 1.5)) + 1 : p.s, 0, 0, 7); g.fill(); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s * 0.55);
      g.restore();
    }
    g.globalAlpha = 1; this.raf = this.ps.length ? requestAnimationFrame(this.frame) : 0; if (!this.raf) g.clearRect(0, 0, cv.width, cv.height);
  };
  clear() { this.timers.forEach(clearTimeout); this.timers = []; this.ps.forEach((p) => { p.life = Math.min(p.life, 0.4); }); }
  stop() { cancelAnimationFrame(this.raf); this.timers.forEach(clearTimeout); }
}

const Trophy = () => <svg className="trophy" viewBox="0 0 100 100" aria-hidden><path d="M27 14h46v20c0 17-9 28-23 28S27 51 27 34z" fill="#ffc53d" /><path d="M27 20H12c0 17 6 26 18 27M73 20h15c0 17-6 26-18 27" fill="none" stroke="#ffc53d" strokeWidth="7" /><path d="M46 60h8v16h-8z" fill="#e39b12" /><path d="M30 76h40v12H30z" fill="#ffe08a" /><path d="M35 20v15c0 8 2 13 5 17" fill="none" stroke="#fff3c4" strokeWidth="5" strokeLinecap="round" /></svg>;

interface Banner { key: number; title: string; sub: string; team: Team | null; trophy: boolean; big: boolean }
/** يحتفل بكل حدث جديد يصل من الخادم. me: فريق اللاعب إن كانت الشاشة جواله */
export function Party({ v, me, quiet }: { v: View; me?: Team; quiet?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<Stage>(null), seen = useRef<number | null>(null), [b, setB] = useState<Banner | null>(null), later = useRef<ReturnType<typeof setTimeout>[]>([]);
  // بداية جولة أو فقرة جديدة تُنهي الاحتفال السابق فورًا
  const over = ['roundWon', 'matchEnd', 'spotEnd'].includes(v.phase);
  useEffect(() => { if (!over) { later.current.forEach(clearTimeout); later.current = []; stage.current?.clear(); setB(null); } }, [over]);
  useEffect(() => { stage.current = new Stage(cv.current!); return () => stage.current?.stop(); }, []);
  const fx = v.fx;
  useEffect(() => {
    if (seen.current === null) { seen.current = fx.n; return; }
    if (fx.n <= seen.current) return; seen.current = fx.n;
    const st = stage.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, t = fx.team, cols = t ? shades(COLORS[v.teamColors[t]].hex) : GOLD, name = t ? v.teamNames[t] : '', score = v.teams.map((x) => `${v.teamNames[x]} ${v.wins[x]}`).join('، ');
    const mine = me && me === t, show = (title: string, sub: string, ms: number, trophy = false, big = false) => { if (quiet) return; const wait = big && !fx.kind.startsWith('spot') ? 1300 : 0; /* ليُرى المسار الفائز أولًا */ later.current.push(setTimeout(() => setB({ key: fx.n, title, sub, team: t, trophy, big }), wait)); setTimeout(() => setB((x) => (x?.key === fx.n ? null : x)), wait + ms); };
    if (fx.kind === 'right') {
      if (!still) { if (fx.gold) st.rain(GOLD, 110); else st.cannons(cols, 22); }
      if (fx.gold) show('خلية ذهبية!', `50 نقطة إضافية لفريق ${name}`, 2400);
      else if (fx.from) show('خُطفت الخلية!', `${name} ينتزعها من ${v.teamNames[fx.from]}`, 2400);
      else if (fx.streak >= 3) show(`${fx.streak} على التوالي!`, `فريق ${name} مشتعل`, 2200);
    }
    if (fx.kind === 'round') { if (!still) { st.cannons([...cols, ...GOLD], 130); st.fireworks(cols, 2); } show(mine ? 'فزتم بالجولة!' : `الجولة لفريق ${name}`, me && !mine ? 'الجولة القادمة لكم' : score, 5000, false, true); }
    if (fx.kind === 'match') { if (!still) { st.cannons([...cols, ...GOLD], 170); st.fireworks([...cols, ...GOLD], 8); } show(mine ? 'أنتم الأبطال!' : `البطل فريق ${name}`, me && !mine ? 'لعبتم مباراة جميلة' : score, 8000, true, true); }
    if (fx.kind === 'spotWin') { if (!still) { st.rain(GOLD, 220); st.fireworks(GOLD, 6); } show('عبَر اللوحة!', `100 نقطة لفريق ${name}`, 6000, true, true); }
    if (fx.kind === 'spotWin') play('win'); else if (fx.kind === 'spotRight') { play('right'); if (!still) st.cannons(cols, 16); } else if (fx.kind === 'spotWrong' || fx.kind === 'spotLose') play('wrong');
    if (fx.kind === 'wrong' && !still) { const m = document.querySelector('main'); m?.classList.remove('shake'); void m?.offsetWidth; m?.classList.add('shake'); }
  // eslint-disable-next-line
  }, [fx.n]);
  return <><canvas ref={cv} className="party" aria-hidden />{b && <div key={b.key} className={`banner${b.big ? ' big' : ''}${b.team ? ` t${b.team}` : ''}`} role="status">{b.trophy && <Trophy />}<b>{b.title}</b><span>{b.sub}</span></div>}</>;
}

export const REACTIONS = ['👏', '🔥', '😂', '😮', '💪', '🎉'];
export function ReactBar({ act }: { act: (t: string, x?: object) => Promise<boolean> }) {
  const [wait, set] = useState(false);
  return <div className="reacts" role="group" aria-label="أرسل تفاعلًا إلى الشاشة">{REACTIONS.map((e, i) => <button key={e} disabled={wait} aria-label={`تفاعل ${e}`} onClick={() => { set(true); setTimeout(() => set(false), 900); void act('react', { e: i }); }}>{e}</button>)}</div>;
}
export function Floaters() {
  const [xs, set] = useState<{ k: number; e: string; name: string; x: number }[]>([]);
  useEffect(() => { let k = 0; const f = (r: { e: number; name: string }) => { const it = { k: ++k, e: REACTIONS[r.e] ?? '👏', name: r.name, x: 6 + Math.random() * 84 }; set((a) => [...a.slice(-14), it]); setTimeout(() => set((a) => a.filter((y) => y.k !== it.k)), 4000); }; sock().on('react', f); return () => { sock().off('react', f); }; }, []);
  return <div className="floaters" aria-hidden>{xs.map((x) => <span key={x.k} style={{ right: `${x.x}%` }}>{x.e}<small>{x.name}</small></span>)}</div>;
}
