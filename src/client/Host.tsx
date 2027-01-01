import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Board } from './Board';
import { SCREENS } from './Connect';
import { store, useRoom, useWakeLock } from './net';
import { go } from './main';
import { link } from './paths';
import { Party } from './Party';
import { MenuButton } from './app/App';
import { forget, isApp, remember } from './app/native';
import { Confirm, Connecting, Letter, Missed, Swatches, type Ask, Mark, Notices, Score, Summary, Timer, status } from './ui';

export function useQr(url: string) { const [q, set] = useState(''); useEffect(() => { void QRCode.toDataURL(url, { margin: 1, width: 480, color: { dark: '#1d2b5c', light: '#ffffff' } }).then(set); }, [url]); return q; }

export function Host({ code }: { code: string }) {
  const hash = location.hash.slice(1);
  if (hash) { store.set(`host:${code}`, hash); history.replaceState(null, '', location.pathname); }
  const token = store.get(`host:${code}`) ?? '';
  const hello = useMemo(() => ({ event: 'host', data: { code, token } }), [code, token]);
  const { view: v, error, online, toast, act } = useRoom(hello);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [peek, setPeek] = useState(false); const [copied, setCopied] = useState('');
  const join = location.origin + link('play', code), qr = useQr(join);
  useWakeLock();
  const inside = !!v; useEffect(() => { if (inside) { store.set('room', `host:${code}`); remember('hs', code); } }, [inside, code]);
  const qText = v?.question?.text;
  useEffect(() => setPeek(false), [qText]);
  if (error) return <main className="page narrow"><h1>تعذر فتح الغرفة</h1><p>{error}</p><a className="big" href="/">الصفحة الرئيسية</a></main>;
  if (!v) return <Connecting />;
  const copy = async (k: string, t: string) => { try { await navigator.clipboard.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 1500); } catch { window.prompt('انسخ الرابط', t); } };
  const school = v.settings.mode === 'school', hide = school && !peek;

  const screens = <><p className="rule">على التلفاز: افتح عنوان الشاشة التي تريدها، واكتب الكود مرة واحدة.</p><div className="screens">{(['screen', 'board', 'questions'] as const).map((p) => [p, SCREENS[p].title] as const).map(([p, n]) => <div key={p}><a href={link(p, code)} target="_blank" rel="noreferrer"><b>{n}</b><span dir="ltr">{location.host}{link(p)}</span></a>
    <button onClick={() => copy(p, location.origin + link(p, code))} aria-label={`نسخ رابط ${n}`}>{copied === p ? 'نُسخ' : 'نسخ'}</button></div>)}</div></>;

  const leave = async () => { if (await act('close')) { store.del(`host:${code}`); store.del('room'); forget(); go('/'); } };
  const askClose = () => setAsk({ title: 'إغلاق الغرفة والخروج؟', body: 'يخرج جميع اللاعبين ولا يعود الكود صالحًا.', yes: 'أغلق الغرفة', run: () => void leave() });
  const dialog = <Confirm ask={ask} onClose={() => setAsk(null)} />;

  if (v.phase === 'lobby') return (
    <main className="page lobby"><Notices online={online} toast={toast} />
      <div className="invite"><img src={qr} alt="رمز الانضمام" /><div><p>كود الغرفة</p><strong className="code" dir="ltr">{code}</strong>
        <button onClick={() => copy('j', join)}>{copied === 'j' ? 'نُسخ' : 'نسخ رابط اللاعبين'}</button>
        <button onClick={() => copy('h', `${location.origin}${link('host', code)}#${token}`)}>{copied === 'h' ? 'نُسخ' : 'نسخ رابط المقدم لجهاز آخر'}</button>
        <small>رابط المقدم يكشف الإجابات، فلا ترسله للاعبين.</small>{isApp && <MenuButton />}</div></div>
      {screens}
      <div className="teams">{v.teams.map((t) => <section key={t} className={`t${t}`}><h2><Mark t={t} />{v.teamNames[t]}</h2>
        <Swatches t={t} colors={v.teamColors} teams={v.teams} onPick={(c) => act('color', { team: t, color: c })} />
        <ul>{v.players.filter((p) => p.team === t).map((p) => <li key={p.id} className={p.online ? '' : 'off'}>{p.name}<button className="link" aria-label={`إخراج ${p.name}`} onClick={() => act('kick', { id: p.id })}>إخراج</button></li>)}
          {!v.players.some((p) => p.team === t) && <li className="empty">{school ? 'يكفي زر الفريق عندك، والانضمام اختياري' : 'لم ينضم أحد بعد'}</li>}</ul></section>)}</div>
      {v.teams.length > 2 && <p className="rule">سباق التاج: لكل فريق ضلعان متقابلان بلونه، ويفوز من يصل من أحدهما إلى التاج في الوسط. من انسدّ طريقه يحق له خطف خلية خصم.</p>}
      <button className="big" onClick={() => act('start')}>ابدأ المباراة</button>
      <button className="link" onClick={askClose}>إغلاق الغرفة والخروج</button>{dialog}
    </main>
  );
  const answering = v.phase === 'first' || v.phase === 'second', q = v.question, live = ['reading', 'buzz', 'first', 'second'].includes(v.phase);
  return (
    <main className="play host"><Party v={v} quiet /><Notices online={online} toast={toast} /><Score v={v} />
      <section className="console">
        <p className="status" role="status">{status(v)}</p>
        {v.paused ? <button className="big" onClick={() => act('resume')}>متابعة اللعب</button> : <>
          <Timer v={v} />
          {q && <article className={`qcard${v.cells[v.cur!]!.golden ? ' gold' : ''}`}>
            <div className="qmeta"><Letter ch={q.letter} /><span>{q.category}</span>{v.cells[v.cur!]!.golden && <em>خلية ذهبية</em>}
              {v.decisive.map((t) => <em key={t} className={`t${t}`}>سؤال حسم لفريق {v.teamNames[t]}</em>)}</div>
            <p className="qtext">{q.text}</p>
            {hide && v.phase !== 'reveal' ? <button className="answer hidden" onClick={() => setPeek(true)}>إظهار الإجابة</button> : <p className="answer">{q.answer}</p>}
          </article>}
          {v.phase === 'picking' && <p className="hint">{v.last && <>صحيح: <b>{v.last.answer}</b>. </>}{v.blocked.includes(v.turn) ? 'طريق الفريق مسدود: يحق له اختيار خلية حرة أو خطف خلية خصم.' : 'اضغط الخلية التي يختارها الفريق.'}</p>}
          <div className="controls">
            {(v.phase === 'reading' || (v.phase === 'buzz' && v.remaining === null)) && <button className="big" onClick={() => act('openBuzz')}>{v.phase === 'reading' ? 'افتح الجرس' : 'انتهيت من القراءة'}</button>}
            {v.phase === 'buzz' && <div className="pair teamset">{v.teams.map((t) => <button key={t} className={`teambtn t${t}`} disabled={v.out.includes(t)} onClick={() => act('buzz', { team: t })}>سبق {v.teamNames[t]}</button>)}</div>}
            {answering && <div className="pair"><button className="yes" onClick={() => act('judge', { ok: true })}>صحيح</button><button className="no" onClick={() => act('judge', { ok: false })}>خطأ</button></div>}
            {v.phase === 'reveal' && <button className="big" onClick={() => act('retry')}>سؤال جديد على الخلية</button>}
            {v.phase === 'roundWon' && <button className="big" onClick={() => act('nextRound')}>ابدأ الجولة {v.round + 1}</button>}
            {v.phase === 'spot' && q && <div className="pair"><button className="yes" onClick={() => act('judge', { ok: true })}>صحيح</button><button className="no" onClick={() => act('judge', { ok: false })}>خطأ أو تخطٍّ</button></div>}
            {v.phase === 'spot' && !q && <p className="hint">اضغط الحرف الذي يطلبه البطل، ليعبر من اليمين إلى اليسار.</p>}
            {v.phase === 'spotEnd' && <Missed v={v} />}
            {v.phase === 'matchEnd' && v.winner && <button className="big spotbtn" onClick={() => act('startSpot')}>دائرة الضوء: 60 ثانية للبطل</button>}
            {(v.phase === 'matchEnd' || v.phase === 'spotEnd') && <><Summary v={v} /><button className="big" onClick={() => act('start')}>مباراة جديدة بالفرق نفسها</button><button onClick={askClose}>إغلاق الغرفة والخروج</button></>}
          </div></>}
        <div className="minor"><button disabled={!v.canUndo || v.paused} onClick={() => act('undo')}>تراجع</button>{live && !v.paused && <button onClick={() => act('swap')}>سؤال آخر</button>}
          {!v.paused && v.phase !== 'matchEnd' && v.phase !== 'spotEnd' && <button onClick={() => act('pause')}>إيقاف مؤقت</button>}<span>الكود <b dir="ltr">{code}</b></span>{isApp && <MenuButton />}</div>
        {v.phase !== 'matchEnd' && v.phase !== 'spotEnd' && <div className="minor">
          {v.phase !== 'roundWon' && v.phase !== 'spot' && <button className="danger" onClick={() => setAsk({ title: 'إنهاء الجولة؟', body: 'تُلغى الجولة الحالية بلا فائز، وتبقى نتيجة الجولات السابقة. تبدأ الجولة التالية بلوحة جديدة.', yes: 'أنهِ الجولة', run: () => void act('endRound') })}>إنهاء الجولة</button>}
          <button className="danger" onClick={() => setAsk({ title: 'إنهاء اللعب؟', body: `تنتهي المباراة الآن وتظهر النتيجة: ${v.teams.map((t) => `${v.teamNames[t]} ${v.wins[t]}`).join('، ')}.`, yes: 'أنهِ اللعب', run: () => void act('endMatch') })}>إنهاء اللعب</button></div>}
        {dialog}
        <details><summary>شاشات العرض</summary>{screens}</details>
      </section>
      <Board v={v} onPick={(v.phase === 'picking' || (v.phase === 'spot' && v.cur === null)) && !v.paused ? (i) => act('pick', { cell: i }) : undefined} />
    </main>
  );
}
