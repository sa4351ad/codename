import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Team } from '../core/board';
import { COLOR_IDS, COLORS, type Color } from '../core/colors';
import { useInk } from './ink';
import { MenuButton } from './app/App';
import { isApp } from './app/native';
import { useCountdown, type View } from './net';

/** شاشة الانتظار، وتوضح السبب إن طالت */
export function Connecting() {
  const [slow, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), 4000); return () => clearTimeout(t); }, []);
  return <main className="page narrow"><p role="status">{slow ? 'ما زلنا نحاول الاتصال. قد يستيقظ الخادم من خموله خلال دقيقة…' : 'جارٍ الاتصال…'}</p>{isApp && <MenuButton />}</main>;
}
export function Letter({ ch }: { ch: string }) {
  const ink = useInk();
  return <svg className="qletter" viewBox="0 0 100 100" role="img" aria-label={`حرف ${ch}`}><text x="50" y="50" dy={`${ink(ch).toFixed(3)}em`}>{ch}</text></svg>;
}
/** ألوان الفريق. اختيار لون مستخدم يبادله مع صاحبه */
export function Swatches({ t, colors, teams, onPick }: { t: Team; colors: Record<Team, Color>; teams: Team[]; onPick: (c: Color) => void }) {
  return <div className="swatches" role="group" aria-label="لون الفريق">{COLOR_IDS.map((c) => { const used = teams.some((x) => x !== t && colors[x] === c);
    return <button key={c} type="button" style={{ '--c': COLORS[c].hex } as CSSProperties} className={used ? 'used' : ''} aria-pressed={colors[t] === c} aria-label={COLORS[c].name + (used ? '، مستخدم وسيتبادل الفريقان لونيهما' : '')} title={COLORS[c].name} onClick={() => onPick(c)} />; })}</div>;
}
export const Mark = ({ t }: { t: Team }) => <i className={`mark t${t}`} aria-hidden />;
const DIR_TEXT = { v: 'من الأعلى إلى الأسفل', h: 'من اليمين إلى اليسار', d1: 'أعلى اليمين وأسفل اليسار', d2: 'أعلى اليسار وأسفل اليمين' };
const TURN = { h: 0, v: 90, d1: -45, d2: 45 };
// اللوحة المثمّنة: أربعة مسارات مائلة، اثنان من الأعلى واثنان من الجانبين
const DIR_TEXT4 = { h: 'اليسار العلوي واليمين السفلي', d2: 'الأعلى الأيسر والأسفل الأيمن', v: 'الأعلى الأيمن والأسفل الأيسر', d1: 'اليمين العلوي واليسار السفلي' };
const TURN4 = { h: 25, d2: 65, v: -65, d1: -25 };
export const dirText = (v: View, t: Team) => { const d = v.dirs[t]; return d ? (v.board.teams === 4 ? DIR_TEXT4 : DIR_TEXT)[d] : ''; };
/** سهم برأسين يبيّن ضلعَي الفريق */
export function DirArrow({ v, t }: { v: View; t: Team }) {
  const d = v.dirs[t]; if (!d) return null;
  return <svg className="arrow" viewBox="0 0 40 40" role="img" aria-label={dirText(v, t)}><path transform={`rotate(${(v.board.teams === 4 ? TURN4 : TURN)[d]} 20 20)`} d="M2 20 13 9v7h14V9l11 11-11 11v-7H13v7z" fill="currentColor" /></svg>;
}
export function Score({ v }: { v: View }) {
  const side = (t: Team) => (
    <div className={`side t${t}${v.turn === t && v.phase === 'picking' ? ' turn' : ''}`}>
      <span className="tname"><Mark t={t} />{v.teamNames[t]}</span>
      <span className="wins" aria-label={`${v.wins[t]} جولات من ${v.winsNeeded}`}>{Array.from({ length: v.winsNeeded }, (_, i) => <b key={i} className={i < v.wins[t] ? 'on' : ''} />)}</span>
      <span className="dir"><DirArrow v={v} t={t} />{v.blocked.includes(t) ? 'طريقه مسدود، له الخطف' : v.dirs[t] && <span className="dirtext">{dirText(v, t)}</span>}</span>
      <span className="pts">{v.points[t]} نقطة</span>
    </div>
  );
  return <header className={`score n${v.teams.length}`}>{v.teams.map((t) => <Fragment key={t}>{side(t)}</Fragment>)}</header>;
}
export function Timer({ v }: { v: View }) {
  const c = useCountdown(v); if (!c) return null;
  return <div className={`timer${c.sec <= 3 ? ' low' : ''}`} role="timer"><span style={{ transform: `scaleX(${c.ratio})` }} /><b>{c.sec}</b></div>;
}
export const who = (v: View) => v.players.find((p) => p.id === v.buzzedBy)?.name ?? null;
export function status(v: View): string {
  const n = v.teamNames;
  if (v.paused) return v.hostOnline ? 'اللعبة متوقفة مؤقتًا' : 'بانتظار عودة المقدم';
  switch (v.phase) {
    case 'lobby': return 'بانتظار بدء المباراة';
    case 'picking': { const p = v.players.find((x) => x.id === v.picker); if (p && !v.blocked.includes(v.turn)) return `الاختيار عند ${p.name}، فريق ${n[v.turn]}`; }
      return v.blocked.includes(v.turn) ? `الاختيار لفريق ${n[v.turn]}، وله أن يخطف خلية خصم` : `الاختيار لفريق ${n[v.turn]}`;
    case 'reading': return 'استمعوا إلى السؤال';
    case 'buzz': return v.out.length ? `الجرس مفتوح لفريق ${v.teams.filter((t) => !v.out.includes(t)).map((t) => n[t]).join(' أو ')}` : 'الجرس مفتوح';
    case 'first': return who(v) ? `الجواب عند ${who(v)}، فريق ${n[v.answering!]}` : `الإجابة لفريق ${n[v.answering!]}`;
    case 'second': return `الفرصة انتقلت إلى فريق ${n[v.answering!]}`;
    case 'reveal': return 'لم تُعرف الإجابة';
    case 'roundWon': return !v.winner ? `انتهت الجولة ${v.round} بلا فائز` : `فاز فريق ${n[v.winner!]} بالجولة ${v.round}`;
    case 'matchEnd': return !v.winner ? 'انتهت المباراة بالتعادل' : `فاز فريق ${n[v.winner!]} بالمباراة`;
    case 'spot': return v.cur === null ? `دائرة الضوء: بطل ${n[v.turn]} يختار حرفًا` : `دائرة الضوء: أجب يا بطل ${n[v.turn]}`;
    case 'spotEnd': return v.path ? `بطل ${n[v.turn]} عبَر اللوحة!` : 'انتهت دائرة الضوء';
  }
}
export function Missed({ v }: { v: View }) { return v.missed.length ? <div className="missed"><b>إجابات لم تُعرف</b>{v.missed.slice(-6).map((m) => <p key={m.text}>{m.text} <strong>{m.answer}</strong></p>)}</div> : null; }
export interface Ask { title: string; body: string; yes: string; run: () => void }
export function Confirm({ ask, onClose }: { ask: Ask | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (ask) ref.current?.showModal(); else ref.current?.close(); }, [ask]);
  return <dialog ref={ref} onClose={onClose} aria-labelledby="ask-t">{ask && <><h2 id="ask-t">{ask.title}</h2><p>{ask.body}</p>
    <div className="pair"><button autoFocus className="big" onClick={onClose}>متابعة اللعب</button><button className="danger" onClick={() => { ask.run(); onClose(); }}>{ask.yes}</button></div></>}</dialog>;
}
export function Notices({ online, toast }: { online: boolean; toast: string }) {
  return <>{!online && <div className="offline" role="status">انقطع الاتصال، نعيد المحاولة… مكانك محفوظ</div>}{toast && <div className="toast" role="alert">{toast}</div>}</>;
}
export function Summary({ v }: { v: View }) {
  const top = v.players.slice().sort((a, b) => b.points - a.points || b.correct - a.correct).slice(0, 5);
  if (!top.length) return null;
  return <table className="summary"><thead><tr><th>اللاعب</th><th>إجابات</th><th>ضغطات</th><th>نقاط</th></tr></thead>
    <tbody>{top.map((p) => <tr key={p.id}><td><Mark t={p.team} />{p.name}</td><td>{p.correct}</td><td>{p.buzzes}</td><td>{p.points}</td></tr>)}</tbody></table>;
}
