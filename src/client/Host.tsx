import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Board } from './Board';
import { store, useRoom, useWakeLock } from './net';
import { Letter, Mark, Notices, Score, Summary, Timer, status } from './ui';

export function useQr(url: string) { const [q, set] = useState(''); useEffect(() => { void QRCode.toDataURL(url, { margin: 1, width: 480, color: { dark: '#2a1912', light: '#fbf1d6' } }).then(set); }, [url]); return q; }

export function Host({ code }: { code: string }) {
  const hash = location.hash.slice(1);
  if (hash) { store.set(`host:${code}`, hash); history.replaceState(null, '', location.pathname); }
  const token = store.get(`host:${code}`) ?? '';
  const hello = useMemo(() => ({ event: 'host', data: { code, token } }), [code, token]);
  const { view: v, error, online, toast, act } = useRoom(hello);
  const [peek, setPeek] = useState(false); const [copied, setCopied] = useState('');
  const join = `${location.origin}/play/${code}`, screen = `${location.origin}/screen/${code}`, qr = useQr(join);
  useWakeLock();
  const qText = v?.question?.text;
  useEffect(() => setPeek(false), [qText]);
  if (error) return <main className="page narrow"><h1>تعذر فتح الغرفة</h1><p>{error}</p><a className="big" href="/">الصفحة الرئيسية</a></main>;
  if (!v) return <main className="page narrow"><p>جارٍ الاتصال…</p></main>;
  const copy = async (k: string, t: string) => { try { await navigator.clipboard.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 1500); } catch { window.prompt('انسخ الرابط', t); } };
  const school = v.settings.mode === 'school', hide = school && !peek;

  if (v.phase === 'lobby') return (
    <main className="page lobby"><Notices online={online} toast={toast} />
      <div className="invite"><img src={qr} alt="رمز الانضمام" /><div><p>كود الغرفة</p><strong className="code" dir="ltr">{code}</strong>
        <button onClick={() => copy('j', join)}>{copied === 'j' ? 'نُسخ' : 'نسخ رابط اللاعبين'}</button>
        <a className="btn" href={screen} target="_blank" rel="noreferrer">افتح شاشة العرض</a>
        <button onClick={() => copy('h', `${location.origin}/host/${code}#${token}`)}>{copied === 'h' ? 'نُسخ' : 'نسخ رابط المقدم لجهاز آخر'}</button>
        <small>رابط المقدم يكشف الإجابات، فلا ترسله للاعبين.</small></div></div>
      <div className="teams">{(['A', 'B'] as const).map((t) => <section key={t} className={`t${t}`}><h2><Mark t={t} />{v.teamNames[t]}</h2>
        <ul>{v.players.filter((p) => p.team === t).map((p) => <li key={p.id} className={p.online ? '' : 'off'}>{p.name}<button className="link" aria-label={`إخراج ${p.name}`} onClick={() => act('kick', { id: p.id })}>إخراج</button></li>)}
          {!v.players.some((p) => p.team === t) && <li className="empty">{school ? 'يكفي زر الفريق عندك، والانضمام اختياري' : 'لم ينضم أحد بعد'}</li>}</ul></section>)}</div>
      <button className="big" onClick={() => act('start')}>ابدأ المباراة</button>
    </main>
  );
  const answering = v.phase === 'first' || v.phase === 'second', q = v.question, live = ['reading', 'buzz', 'first', 'second'].includes(v.phase);
  return (
    <main className="play host"><Notices online={online} toast={toast} /><Score v={v} />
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
          {v.phase === 'picking' && <p className="hint">{v.last && <>صحيح: <b>{v.last.answer}</b>. </>}اضغط الخلية التي يختارها الفريق.</p>}
          <div className="controls">
            {(v.phase === 'reading' || (v.phase === 'buzz' && v.remaining === null)) && <button className="big" onClick={() => act('openBuzz')}>{v.phase === 'reading' ? 'افتح الجرس' : 'انتهيت من القراءة'}</button>}
            {v.phase === 'buzz' && <div className="pair">{(['A', 'B'] as const).map((t) => <button key={t} className={`teambtn t${t}`} onClick={() => act('buzz', { team: t })}>سبق {v.teamNames[t]}</button>)}</div>}
            {answering && <div className="pair"><button className="yes" onClick={() => act('judge', { ok: true })}>صحيح</button><button className="no" onClick={() => act('judge', { ok: false })}>خطأ</button></div>}
            {v.phase === 'reveal' && <button className="big" onClick={() => act('retry')}>سؤال جديد على الخلية</button>}
            {v.phase === 'roundWon' && <button className="big" onClick={() => act('nextRound')}>ابدأ الجولة {v.round + 1}</button>}
            {v.phase === 'matchEnd' && <><Summary v={v} /><button className="big" onClick={() => act('start')}>مباراة جديدة بالفرق نفسها</button></>}
          </div></>}
        <div className="minor"><button disabled={!v.canUndo || v.paused} onClick={() => act('undo')}>تراجع</button>{live && !v.paused && <button onClick={() => act('swap')}>سؤال آخر</button>}
          {!v.paused && v.phase !== 'matchEnd' && <button onClick={() => act('pause')}>إيقاف مؤقت</button>}<span>الكود <b dir="ltr">{code}</b></span></div>
      </section>
      <Board v={v} onPick={v.phase === 'picking' && !v.paused ? (i) => act('pick', { cell: i }) : undefined} />
    </main>
  );
}
