import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './Board';
import { SCREENS } from './Connect';
import { useQr } from './Host';
import { useCountdown, useRoom, useWakeLock, type View } from './net';
import { link, PATH } from './paths';
import { mood, play, setMusic, setSound, soundState, type Mood } from './sound';
import { Floaters, Party } from './Party';
import { MenuButton } from './app/App';
import { getPrefs, isApp, remember, setPrefs } from './app/native';
import { Connecting, Letter, Missed, Mark, Notices, Score, Summary, Timer, status } from './ui';

export type Kind = 'screen' | 'board' | 'questions';
function moodOf(v: View): Mood {
  if (v.paused) return 'off';
  if (v.phase === 'first' || v.phase === 'second') return v.answering && v.decisive.includes(v.answering) ? 'decisive' : 'answer';
  if (v.phase === 'buzz') return v.remaining === null ? 'read' : 'buzz';
  if (v.phase === 'spot') return 'decisive';
  if (v.phase === 'reading' || v.phase === 'reveal') return 'read';
  return v.phase === 'picking' ? 'pick' : 'lobby';
}
function useShow(v: View | null) {
  const c = useCountdown(v), prev = useRef(''), phase = v?.phase, cell = v && v.cur !== null ? v.cells[v.cur] : null, sec = c?.sec;
  useEffect(() => {
    if (!v || !phase) return; const was = prev.current; prev.current = phase; if (!was || was === phase) return;
    const asking = phase === 'buzz' || phase === 'reading';
    if (phase === 'first') play('buzz');
    else if (phase === 'second' || phase === 'reveal' || (asking && was === 'first')) play('wrong');
    else if (phase === 'picking' && v.last) play('right');
    else if (phase === 'spot') play('tense');
    else if (phase === 'roundWon' || phase === 'matchEnd') { if (v.winner) play('win'); }
    else if (asking && was !== 'reading' && cell?.golden) play('gold');
    else if (asking && was !== 'reading' && v.decisive.length) play('tense');
  // eslint-disable-next-line
  }, [phase]);
  useEffect(() => { if (sec && sec <= 5 && (phase === 'first' || phase === 'second' || phase === 'spot')) play('tick'); }, [sec, phase]);
  const m = v ? moodOf(v) : 'off'; useEffect(() => mood(m), [m]);
  useEffect(() => { if (isApp) setSound(getPrefs().sound); return () => { mood('off'); setSound(false); }; }, []);
}
function FullButton() {
  const [full, set] = useState(!!document.fullscreenElement);
  useEffect(() => { const f = () => set(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  if (isApp || !document.fullscreenEnabled) return null;
  return <button aria-pressed={full} onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>{full ? 'تصغير' : 'ملء الشاشة'}</button>;
}
/** أزرار اللوحة تختفي بعد ثوانٍ كي لا تغطي حرفًا، وتعود عند اللمس أو الفأرة أو الريموت */
function useAwake() {
  const [awake, set] = useState(true);
  useEffect(() => {
    let t = 0; const on = () => { set(true); clearTimeout(t); t = window.setTimeout(() => set(false), 6000); }, ev = ['pointermove', 'pointerdown', 'keydown'] as const;
    on(); ev.forEach((e) => addEventListener(e, on)); return () => { clearTimeout(t); ev.forEach((e) => removeEventListener(e, on)); };
  }, []);
  return awake;
}
function SoundButtons() {
  const [on, setOn] = useState(() => (isApp ? getPrefs().sound : soundState().on)), [mus, setMus] = useState(() => soundState().music);
  return <div className="sound"><button aria-pressed={on} onClick={() => { setSound(!on); setOn(!on); if (isApp) setPrefs({ sound: !on }); }}>{on ? 'كتم الصوت' : 'تشغيل الصوت'}</button>
    {on && !isApp && <button aria-pressed={mus} onClick={() => { setMusic(!mus); setMus(!mus); if (isApp) setPrefs({ music: !mus }); }}>{mus ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى'}</button>}<FullButton />{isApp && <MenuButton />}</div>;
}

export function Screen({ code, kind }: { code: string; kind: Kind }) {
  const hello = useMemo(() => ({ event: 'watch', data: { code, questions: kind === 'questions' } }), [code, kind]);
  const { view: v, error, online, toast } = useRoom(hello), qr = useQr(location.origin + link('play', code));
  const inside = !!v; useEffect(() => { if (inside) remember(PATH[kind], code); }, [inside, kind, code]);
  useWakeLock(); useShow(v); const awake = useAwake();
  if (error) return <main className="page narrow"><h1>{SCREENS[kind].title}</h1><p>{error}</p><a className="big" href={link(kind)}>اكتب كود لعبة أخرى</a></main>;
  if (!v) return <Connecting />;
  const sound = <SoundButtons key="sound" />, notices = <><Notices online={online} toast={toast} /><Party key="party" v={v} /><Floaters /></>;
  if (v.phase === 'lobby') return (
    <main className="tvlobby">{notices}{sound}
      <div className="title"><h1>حروف<br />كلاسيكية</h1><p>{v.teams.length > 2 ? 'سباق التاج: من يصل من ضلعه إلى الوسط أولًا؟' : 'امسحوا الرمز بالجوال، أو ادخلوا بالكود'}</p><strong className="code" dir="ltr">{code}</strong><small dir="ltr">{location.host}</small></div>
      <img src={qr} alt="رمز الانضمام" />
      <div className="teams">{v.teams.map((t) => <section key={t} className={`t${t}`}><h2><Mark t={t} />{v.teamNames[t]}</h2><p>{v.players.filter((p) => p.team === t).map((p) => p.name).join('، ') || 'بانتظار اللاعبين'}</p></section>)}</div>
    </main>
  );
  const q = v.question, cell = v.cur !== null ? v.cells[v.cur] : null;
  if (kind === 'board') return <main className={`onlyboard${awake ? '' : ' idle'}`}>{notices}<Board v={v} stretch />{v.phase === 'spot' && <Timer v={v} />}{v.paused && <p className="veil">{status(v)}</p>}{sound}</main>;

  const flags = <>{cell?.golden && q && <p className="flag">خلية ذهبية، 50 نقطة إضافية</p>}
    {!v.paused && v.decisive.map((t) => <p key={t} className={`flag t${t}`}>إجابة واحدة تفصل {v.teamNames[t]} عن الفوز</p>)}</>;
  const answer = q?.answer ?? (!q ? v.last?.answer : null);
  if (kind === 'questions') return (
    <main className={`onlyq${v.answering ? ` t${v.answering}` : ''}`}>{notices}
      <header><p className="status" role="status">{status(v)}</p>{sound}</header>
      <section>
        {q && <div className={`tvq${cell?.golden ? ' gold' : ''}`}><Letter ch={q.letter} /><span>{q.category}</span></div>}
        {flags}
        {q?.text && <p className="qtext">{q.text}</p>}
        {answer && <p className="answer">{!q && <small>الإجابة الصحيحة</small>}{answer}</p>}
        {v.phase === 'spotEnd' && <Missed v={v} />}{(v.phase === 'matchEnd' || v.phase === 'spotEnd') && <Summary v={v} />}
      </section>
      <Timer v={v} />
    </main>
  );
  return (
    <main className="play tv">{notices}<Score v={v} />
      <Board v={v} stretch />
      <aside className={v.answering ? `t${v.answering}` : ''}>
        <p className="status" role="status">{status(v)}</p>
        {q && <div className={`tvq${cell?.golden ? ' gold' : ''}`}><Letter ch={q.letter} /><span>{q.category}</span></div>}
        {flags}<Timer v={v} />
        {q?.text && <p className="qtext">{q.text}</p>}
        {answer && <p className="answer">{answer}</p>}
        {v.phase === 'spotEnd' && <Missed v={v} />}{(v.phase === 'matchEnd' || v.phase === 'spotEnd') && <Summary v={v} />}
        <footer>{sound}<span>للانضمام <b dir="ltr">{code}</b></span></footer>
      </aside>
    </main>
  );
}
