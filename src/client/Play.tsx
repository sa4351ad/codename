import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './Board';
import type { Team } from '../core/board';
import { call, store, useRoom, useWakeLock } from './net';
import { Mark, Notices, Summary, Timer, status, who } from './ui';

export function Play({ code }: { code: string }) {
  const [token, setToken] = useState(() => store.get(`play:${code}`));
  const [name, setName] = useState(() => store.get('name') ?? ''); const [err, setErr] = useState('');
  const hello = useMemo(() => (token ? { event: 'join', data: { code, token } } : { event: 'watch', data: { code } }), [code, token]);
  const { view: v, error, online, toast, act } = useRoom(hello);
  useWakeLock();
  const me = v?.players.find((p) => p.id === v.you.id);
  const mine = v?.phase === 'first' && !!me && v.buzzedBy === me.id;
  const was = useRef(false);
  useEffect(() => { if (mine && !was.current) navigator.vibrate?.(120); was.current = mine; }, [mine]);
  useEffect(() => { if (error && token) { store.del(`play:${code}`); setToken(null); } }, [error, token, code]);

  const join = async (team: Team) => {
    if (!name.trim()) return setErr('اكتب اسمك أولًا');
    const r = await call('join', { code, name, team });
    if (!r.ok) return setErr(r.error ?? '');
    store.set('name', name.trim()); store.set(`play:${code}`, String(r.token)); setToken(String(r.token));
  };
  if (error && !token) return <main className="page narrow"><h1>تعذر الدخول</h1><p>{error}</p><a className="big" href="/">الصفحة الرئيسية</a></main>;
  if (!v) return <main className="page narrow"><p>جارٍ الاتصال…</p></main>;
  if (!me) return (
    <main className="page narrow joinform"><h1>انضم إلى الغرفة <span dir="ltr">{code}</span></h1>
      <label>اسمك<input autoFocus maxLength={20} value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      {err && <p className="err" role="alert">{err}</p>}<p>اختر فريقك</p>
      <div className="pair">{(['A', 'B'] as const).map((t) => <button key={t} className={`teambtn t${t}`} onClick={() => join(t)}>{v.teamNames[t]}<small>عدد اللاعبين: {v.players.filter((p) => p.team === t).length}</small></button>)}</div>
    </main>
  );
  const myPick = v.phase === 'picking' && v.turn === me.team && !v.paused;
  let state = 'closed', label = 'انتظر', sub = status(v);
  if (!v.paused) {
    if (v.phase === 'buzz') { state = 'open'; label = 'اضغط!'; sub = v.question ? `حرف ${v.question.letter}` : ''; }
    else if (mine) { state = 'mine'; label = 'أجب الآن'; sub = 'أنت الأول'; }
    else if (v.phase === 'first') { label = v.answering === me.team ? 'فريقك يجيب' : 'سبقوكم'; sub = who(v) ?? v.teamNames[v.answering!]; }
    else if (v.phase === 'second' && v.answering === me.team) { state = 'mine'; label = 'فرصتكم'; sub = 'أخطأ الفريق الآخر، أجيبوا الآن'; }
    else if (v.phase === 'second') { label = 'انتقلت الفرصة'; sub = `إلى فريق ${v.teamNames[v.answering!]}`; }
  }
  const showBuzzer = ['reading', 'buzz', 'first', 'second'].includes(v.phase) || v.paused;
  return (
    <main className={`play player t${me.team}`}><Notices online={online} toast={toast} />
      <header className="mebar"><span><Mark t={me.team} />{me.name}</span><span>{v.dirs[me.team] === 'v' ? 'مساركم: أعلى إلى أسفل' : 'مساركم: يمين إلى يسار'}</span></header>
      {v.phase === 'lobby' ? <section className="wait"><h1>أنت في فريق {v.teamNames[me.team]}</h1><p>انتظر حتى يبدأ المقدم المباراة.</p><button onClick={() => act('team', { team: me.team === 'A' ? 'B' : 'A' })}>انتقل إلى الفريق الآخر</button></section>
        : showBuzzer ? <><Timer v={v} />{v.question?.text && <p className="ptext">{v.question.text}</p>}
          <button className={`buzzer ${state}`} disabled={state !== 'open'} onPointerDown={() => state === 'open' && act('buzz')} onKeyDown={(e) => { if (state === 'open' && !e.repeat && (e.key === 'Enter' || e.key === ' ')) void act('buzz'); }}><b>{label}</b><span>{sub}</span></button></>
          : <section className="between"><p className="status" role="status">{myPick ? 'دوركم: اختاروا خلية' : status(v)}</p>
            {(v.phase === 'reveal' ? v.question?.answer : v.last?.answer) && <p className="answer">{v.phase === 'reveal' ? v.question!.answer : v.last!.answer}</p>}
            {v.phase === 'matchEnd' ? <Summary v={v} /> : <Board v={v} onPick={myPick ? (i) => act('pick', { cell: i }) : undefined} />}</section>}
    </main>
  );
}
