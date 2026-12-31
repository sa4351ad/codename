import { useState } from 'react';
import { MAX_SIZE, MIN_SIZE } from '../core/board';
import { PRESETS, type Mode, type Settings } from '../core/game';
import { call, store } from './net';
import { go } from './main';

const MODES: { id: Mode; name: string; line: string }[] = [
  { id: 'family', name: 'العائلة', line: 'أسئلة للصغار والكبار معًا، من أفضل 3 جولات' },
  { id: 'friends', name: 'الأصحاب', line: 'جرس سريع وخلايا مرقمة أكثر، من أفضل 5 جولات' },
  { id: 'school', name: 'المدرسة', line: 'بلا أجهزة للطلاب، جولة واحدة بوقت أطول' },
];
type Opt = [string | number | boolean, string];
const FIELDS: { k: keyof Settings; label: string; opts: Opt[] }[] = [
  { k: 'bestOf', label: 'عدد الجولات (الأفضل من)', opts: [[1, '1'], [3, '3'], [5, '5'], [7, '7']] },
  { k: 'size', label: 'حجم اللوحة (كلما كبرت طالت الجولة)', opts: Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => [MIN_SIZE + i, `${MIN_SIZE + i}×${MIN_SIZE + i}`] as Opt) },
  { k: 'firstSec', label: 'وقت الإجابة بالثواني', opts: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] },
  { k: 'secondSec', label: 'وقت الفريق الآخر بعد الخطأ', opts: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] },
  { k: 'audience', label: 'الأسئلة', opts: [['kids', 'للصغار'], ['adults', 'للكبار'], ['mixed', 'مختلطة']] },
  { k: 'level', label: 'الصعوبة', opts: [['easy', 'سهلة'], ['medium', 'متوسطة'], ['hard', 'صعبة'], ['mixed', 'مختلطة']] },
  { k: 'numbered', label: 'خلايا مرقمة (حرفها مخفي)', opts: [[0, 'بلا'], [5, '5'], [9, '9']] },
  { k: 'golden', label: 'خلايا ذهبية (50 نقطة إضافية)', opts: [[0, 'بلا'], [1, '1'], [2, '2'], [3, '3']] },
  { k: 'interrupt', label: 'الجرس أثناء قراءة السؤال', opts: [[true, 'مسموح'], [false, 'بعد القراءة فقط']] },
  { k: 'showQuestion', label: 'نص السؤال على شاشة العرض', opts: [[true, 'يظهر'], [false, 'لا يظهر']] },
];

export function Home() {
  const [code, setCode] = useState(''); const [s, setS] = useState<Settings | null>(null);
  const [names, setNames] = useState({ A: 'الأخضر', B: 'الأحمر' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true); const r = await call('create', { settings: s, teamNames: names }); setBusy(false);
    if (!r.ok) return setErr(r.error ?? '');
    store.set(`host:${r.code}`, String(r.hostToken)); go(`/host/${r.code}`);
  };
  if (s) return (
    <main className="page narrow">
      <button className="link" onClick={() => setS(null)}>رجوع</button>
      <h1>إعداد {MODES.find((m) => m.id === s.mode)!.name}</h1>
      <div className="names">{(['A', 'B'] as const).map((t) => <label key={t} className={`t${t}`}>اسم الفريق {t === 'A' ? 'الأول' : 'الثاني'}<input maxLength={20} value={names[t]} onChange={(e) => setNames({ ...names, [t]: e.target.value })} /></label>)}</div>
      {FIELDS.map((f) => <fieldset key={f.k}><legend>{f.label}</legend><div className="seg">{f.opts.map(([val, l]) =>
        <button key={l} type="button" aria-pressed={s[f.k] === val} onClick={() => setS({ ...s, [f.k]: val })}>{l}</button>)}</div></fieldset>)}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="big" disabled={busy} onClick={create}>أنشئ الغرفة</button>
    </main>
  );
  return (
    <main className="page home">
      <div className="title"><h1>حروف<br />كلاسيكية</h1><p>فريقان ولوحة وجرس. أجيبوا بكلمة تبدأ بالحرف، وصِلوا طرفي اللوحة قبل الفريق الآخر.</p></div>
      <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.trim().length === 5) go(`/play/${code.trim().toUpperCase()}`); else setErr('الكود من 5 خانات'); }}>
        <label htmlFor="code">عندك كود غرفة؟</label>
        <div><input id="code" dir="ltr" maxLength={5} autoComplete="off" autoCapitalize="characters" value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }} /><button className="big">ادخل</button></div>
        <p className="tvlinks">أو اعرض الغرفة على التلفاز: {([['screen', 'الشاشة الكاملة'], ['board', 'اللوحة فقط'], ['questions', 'الأسئلة فقط']] as const).map(([p, n]) =>
          <button key={p} type="button" className="link" onClick={() => (code.trim().length === 5 ? go(`/${p}/${code.trim().toUpperCase()}`) : setErr('اكتب الكود أولًا'))}>{n}</button>)}</p>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
      <section><h2>قدّم مسابقة جديدة</h2><div className="modes">{MODES.map((m) => <button key={m.id} onClick={() => setS({ ...PRESETS[m.id] })}><b>{m.name}</b><span>{m.line}</span></button>)}</div></section>
    </main>
  );
}
