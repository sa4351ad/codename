import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './Board';
import { useQr } from './Host';
import { useCountdown, useRoom, useWakeLock } from './net';
import { play, setSound } from './sound';
import { Letter, Mark, Notices, Score, Summary, Timer, status } from './ui';

export function Screen({ code }: { code: string }) {
  const hello = useMemo(() => ({ event: 'watch', data: { code } }), [code]);
  const { view: v, error, online, toast } = useRoom(hello);
  const [snd, setSnd] = useState(false); const url = `${location.origin}/play/${code}`, qr = useQr(url);
  useWakeLock();
  const c = useCountdown(v), prev = useRef('');
  const phase = v?.phase;
  const cell = v && v.cur !== null ? v.cells[v.cur] : null;
  useEffect(() => {
    if (!v || !phase) return; const was = prev.current; prev.current = phase; if (!was || was === phase) return;
    if (phase === 'first') play('buzz');
    else if (phase === 'second' || phase === 'reveal') play('wrong');
    else if (phase === 'picking' && v.last) play('right');
    else if (phase === 'roundWon' || phase === 'matchEnd') play('win');
    else if ((phase === 'buzz' || phase === 'reading') && cell?.golden) play('gold');
    else if ((phase === 'buzz' || phase === 'reading') && v.decisive.length) play('tense');
  // eslint-disable-next-line
  }, [phase]);
  const sec = c?.sec;
  useEffect(() => { if (sec && sec <= 3 && (phase === 'first' || phase === 'second')) play('tick'); }, [sec, phase]);
  if (error) return <main className="page narrow"><h1>تعذر فتح الشاشة</h1><p>{error}</p></main>;
  if (!v) return <main className="page narrow"><p>جارٍ الاتصال…</p></main>;
  const sound = <button className="sound" aria-pressed={snd} onClick={() => { setSound(!snd); setSnd(!snd); }}>{snd ? 'كتم الصوت' : 'تشغيل الصوت'}</button>;
  if (v.phase === 'lobby') return (
    <main className="tvlobby"><Notices online={online} toast={toast} />{sound}
      <div className="title"><h1>حروف<br />كلاسيكية</h1><p>امسحوا الرمز بالجوال، أو ادخلوا بالكود</p><strong className="code" dir="ltr">{code}</strong><small dir="ltr">{location.host}</small></div>
      <img src={qr} alt="رمز الانضمام" />
      <div className="teams">{(['A', 'B'] as const).map((t) => <section key={t} className={`t${t}`}><h2><Mark t={t} />{v.teamNames[t]}</h2><p>{v.players.filter((p) => p.team === t).map((p) => p.name).join('، ') || 'بانتظار اللاعبين'}</p></section>)}</div>
    </main>
  );
  const q = v.question;
  return (
    <main className="play tv"><Notices online={online} toast={toast} /><Score v={v} />
      <Board v={v} />
      <aside className={v.answering ? `t${v.answering}` : ''}>
        <p className="status" role="status">{status(v)}</p>
        {q && <div className={`tvq${cell?.golden ? ' gold' : ''}`}><Letter ch={q.letter} /><span>{q.category}</span></div>}
        {cell?.golden && q && <p className="flag">خلية ذهبية، 50 نقطة إضافية</p>}
        {!v.paused && v.decisive.map((t) => <p key={t} className={`flag t${t}`}>إجابة واحدة تفصل {v.teamNames[t]} عن الفوز</p>)}
        <Timer v={v} />
        {q?.text && <p className="qtext">{q.text}</p>}
        {q?.answer ? <p className="answer">{q.answer}</p> : v.last && !q && <p className="answer">{v.last.answer}</p>}
        {v.phase === 'matchEnd' && <Summary v={v} />}
        <footer>{sound}<span>للانضمام <b dir="ltr">{code}</b></span></footer>
      </aside>
    </main>
  );
}
