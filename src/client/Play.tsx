import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './Board';
import type { Team } from '../core/board';
import { call, store, useRoom, useWakeLock } from './net';
import { go } from './main';
import { Party, ReactBar } from './Party';
import { MenuButton } from './app/App';
import { useBellFeel } from './app/feel';
import { forget, isApp, remember, vibe } from './app/native';
import { play } from './sound';
import { Confirm, Connecting, DirArrow, dirText, type Ask, Mark, Notices, Summary, Timer, status, who } from './ui';

export function Play({ code }: { code: string }) {
  const [token, setToken] = useState(() => store.get(`play:${code}`));
  const [name, setName] = useState(() => store.get('name') ?? ''); const [err, setErr] = useState('');
  const hello = useMemo(() => (token ? { event: 'join', data: { code, token } } : { event: 'watch', data: { code } }), [code, token]);
  const { view: v, error, online, toast, act } = useRoom(hello);
  const [ask, setAsk] = useState<Ask | null>(null);
  useWakeLock();
  const me = v?.players.find((p) => p.id === v.you.id);
  const inside = !!me; useEffect(() => { if (inside) { store.set('room', `play:${code}`); remember('pl', code); } }, [inside, code]);
  const mine = v?.phase === 'first' && !!me && v.buzzedBy === me.id;
  const was = useRef(false);
  useEffect(() => { if (mine && !was.current) vibe(isApp ? [90, 50, 160] : 120); was.current = mine; }, [mine]);
  const choosing = v?.phase === 'picking' && !!me && v.picker === me.id;
  useEffect(() => { if (choosing) vibe([80, 60, 80]); }, [choosing]);
  useEffect(() => { if (error && token) { store.del(`play:${code}`); setToken(null); } }, [error, token, code]);

  const ask0 = useRef(() => {}); useEffect(() => { const f = () => ask0.current(); addEventListener('app:quit', f); return () => removeEventListener('app:quit', f); }, []);
  const canBuzz = v?.phase === 'buzz' && !v.paused && !!me && !v.out.includes(me.team);
  const press = () => { if (!canBuzz) return; if (isApp) { vibe(45); play('buzz'); } void act('buzz'); };
  useBellFeel(v, me, press);

  const join = async (team: Team) => {
    if (!name.trim()) return setErr('اكتب اسمك أولًا');
    const r = await call('join', { code, name, team });
    if (!r.ok) return setErr(r.error ?? '');
    store.set('name', name.trim()); store.set(`play:${code}`, String(r.token)); setToken(String(r.token));
  };
  if (error && !token) return <main className="page narrow"><h1>تعذر الدخول</h1><p>{error}</p><a className="big" href="/">الصفحة الرئيسية</a></main>;
  if (!v) return <Connecting />;
  if (!me) return (
    <main className="page narrow joinform"><h1>انضم إلى الغرفة <span dir="ltr">{code}</span></h1>
      <label>اسمك<input autoFocus={!isApp} maxLength={20} value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      {err && <p className="err" role="alert">{err}</p>}<p>اختر فريقك</p>
      <div className="pair teamset">{v.teams.map((t) => <button key={t} className={`teambtn t${t}`} onClick={() => join(t)}>{v.teamNames[t]}<small>عدد اللاعبين: {v.players.filter((p) => p.team === t).length}</small></button>)}</div>
    </main>
  );
  const quit = async () => { if (await act('leave')) { store.del(`play:${code}`); store.del('room'); forget(); go('/'); } };
  ask0.current = () => setAsk({ title: 'الخروج من الغرفة؟', body: 'تفقد نقاطك في هذه المباراة، ويمكنك الانضمام من جديد بالكود.', yes: 'خروج', run: () => void quit() }); const askQuit = () => ask0.current();
  const allowed = v.phase === 'spot' ? v.cur === null : v.phase === 'picking' && v.settings.picker !== 'host' && (!v.picker || v.picker === me.id);
  const myPick = allowed && v.turn === me.team && !v.paused;
  let state = 'closed', label = 'انتظر', sub = status(v);
  if (!v.paused) {
    if (v.phase === 'buzz' && v.out.includes(me.team)) { sub = 'فريقكم أجاب، والفرصة لغيركم'; }
    else if (v.phase === 'buzz') { state = 'open'; label = 'اضغط!'; sub = v.question ? `حرف ${v.question.letter}` : ''; }
    else if (mine) { state = 'mine'; label = 'أجب الآن'; sub = 'أنت الأول'; }
    else if (v.phase === 'first') { label = v.answering === me.team ? 'فريقك يجيب' : 'سبقوكم'; sub = who(v) ?? v.teamNames[v.answering!]; }
    else if (v.phase === 'second' && v.answering === me.team) { state = 'mine'; label = 'فرصتكم'; sub = 'أخطأ غيركم، أجيبوا الآن'; }
    else if (v.phase === 'second') { label = 'انتقلت الفرصة'; sub = `إلى فريق ${v.teamNames[v.answering!]}`; }
  }
  const showBuzzer = ['reading', 'buzz', 'first', 'second'].includes(v.phase) || v.paused;
  return (
    <main className={`play player t${me.team}`}><Notices online={online} toast={toast} />
      <Party v={v} me={me.team} /><Confirm ask={ask} onClose={() => setAsk(null)} />
      <header className="mebar"><span><Mark t={me.team} />{me.name}</span><span><DirArrow v={v} t={me.team} /> {v.teams.length > 2 && v.phase !== 'spot' ? 'من ضلعيكم إلى التاج' : dirText(v, me.team)}</span>{isApp ? <MenuButton /> : <button onClick={askQuit}>خروج</button>}</header>
      {v.phase === 'lobby' ? <section className="wait"><h1>أنت في فريق {v.teamNames[me.team]}</h1><p>انتظر حتى يبدأ المقدم المباراة.</p><div className="pair teamset">{v.teams.filter((t) => t !== me.team).map((t) => <button key={t} className={`teambtn t${t}`} onClick={() => act('team', { team: t })}>انتقل إلى {v.teamNames[t]}</button>)}</div>{v.settings.mode !== 'school' && <ReactBar act={act} />}</section>
        : showBuzzer ? <><Timer v={v} />{v.question?.text && <p className="ptext">{v.question.text}</p>}
          <button className={`buzzer ${state}`} disabled={state !== 'open'} onPointerDown={press} onKeyDown={(e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) press(); }}><b>{label}</b><span>{sub}</span></button></>
          : <section className="between"><p className="status" role="status">{myPick ? v.phase === 'spot' ? 'اختر حرفًا، واعبر إلى اليسار' : v.blocked.includes(me.team) ? 'طريقكم مسدود: اخطفوا خلية خصم!' : v.picker === me.id ? 'أحسنت! اختر الحرف التالي' : 'دوركم: اختاروا خلية' : status(v)}</p>
            {(v.phase === 'reveal' ? v.question?.answer : v.last?.answer) && <p className="answer">{v.phase === 'reveal' ? v.question!.answer : v.last!.answer}</p>}
            {v.phase === 'spot' && <Timer v={v} />}{v.phase === 'spot' && v.question && <p className="ptext">{v.question.text ?? `حرف ${v.question.letter}`}</p>}
            {v.phase === 'matchEnd' || v.phase === 'spotEnd' ? <Summary v={v} /> : <Board v={v} onPick={myPick ? (i) => act('pick', { cell: i }) : undefined} />}{v.settings.mode !== 'school' && <ReactBar act={act} />}</section>}
    </main>
  );
}
