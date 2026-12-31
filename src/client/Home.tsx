import { useEffect, useState } from 'react';
import { MAX_SIZE, MIN_SIZE, TEAMS } from '../core/board';
import { PRESETS, type Mode, type Settings } from '../core/game';
import { defaultStyle, recolor, type Style } from '../core/colors';
import { call, paint, store } from './net';
import { Swatches } from './ui';
import { go } from './main';
import { link } from './paths';

const MODES: { id: Mode; name: string; line: string }[] = [
  { id: 'family', name: 'العائلة', line: 'أسئلة للصغار والكبار معًا، أول من يكسب جولتين' },
  { id: 'friends', name: 'الأصحاب', line: 'جرس سريع وخلايا مرقمة أكثر، أول من يكسب 3 جولات' },
  { id: 'school', name: 'المدرسة', line: 'بلا أجهزة للطلاب، جولة واحدة بوقت أطول' },
];
type Opt = [string | number | boolean, string];
const BOARDS: Record<number, { label: string; opts: Opt[] }> = {
  3: { label: 'حجم اللوحة السداسية', opts: [[1, 'صغيرة، 18 خلية'], [2, 'متوسطة، 36 خلية'], [3, 'كبيرة، 60 خلية']] },
  4: { label: 'حجم اللوحة المثمّنة', opts: [[1, 'صغيرة، 16 خلية'], [2, 'متوسطة، 34 خلية'], [3, 'كبيرة، 58 خلية']] },
};
const ORD = { A: 'الأول', B: 'الثاني', C: 'الثالث', D: 'الرابع' };
const FIELDS: { k: keyof Settings; label: string; opts: Opt[] }[] = [
  { k: 'bestOf', label: 'كم جولة يكسبها الفريق ليفوز بالمباراة؟', opts: [[1, '1'], [3, '2'], [5, '3'], [7, '4']] },
  { k: 'size', label: 'حجم اللوحة (كلما كبرت طالت الجولة)', opts: Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => [MIN_SIZE + i, `${MIN_SIZE + i}×${MIN_SIZE + i}`] as Opt) },
  { k: 'firstSec', label: 'وقت الإجابة بالثواني', opts: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] },
  { k: 'secondSec', label: 'وقت الفرصة الأخيرة بعد خطأ غيره', opts: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] },
  { k: 'audience', label: 'الأسئلة', opts: [['kids', 'للصغار'], ['adults', 'للكبار'], ['mixed', 'مختلطة']] },
  { k: 'level', label: 'الصعوبة', opts: [['easy', 'سهلة'], ['medium', 'متوسطة'], ['hard', 'صعبة'], ['mixed', 'مختلطة']] },
  { k: 'numbered', label: 'خلايا مرقمة (حرفها مخفي)', opts: [[0, 'بلا'], [5, '5'], [9, '9']] },
  { k: 'golden', label: 'خلايا ذهبية (50 نقطة إضافية)', opts: [[0, 'بلا'], [1, '1'], [2, '2'], [3, '3']] },
  { k: 'picker', label: 'من يختار الحرف التالي من جواله؟', opts: [['answerer', 'من أجاب'], ['team', 'أي لاعب في فريقه'], ['host', 'المقدم فقط']] },
  { k: 'interrupt', label: 'الجرس أثناء قراءة السؤال', opts: [[true, 'مسموح'], [false, 'بعد القراءة فقط']] },
  { k: 'showQuestion', label: 'نص السؤال على شاشة العرض', opts: [[true, 'يظهر'], [false, 'لا يظهر']] },
];

export function Home() {
  const [code, setCode] = useState(''); const [s, setS] = useState<Settings | null>(null);
  const [look, setLook] = useState<Style>(defaultStyle); useEffect(() => paint(look.colors), [look.colors]); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true); const r = await call('create', { settings: s, teamNames: look.names, teamColors: look.colors }); setBusy(false);
    if (!r.ok) return setErr(r.error ?? '');
    store.set(`host:${r.code}`, String(r.hostToken)); go(link('host', String(r.code)));
  };
  if (s) return (
    <main className="page narrow">
      <button className="link" onClick={() => setS(null)}>رجوع</button>
      <h1>إعداد {MODES.find((m) => m.id === s.mode)!.name}</h1>
      <fieldset><legend>عدد الفرق</legend><div className="seg">{([2, 3, 4] as const).map((n) => <button key={n} type="button" aria-pressed={s.teams === n} onClick={() => setS({ ...s, teams: n, size: n === 2 ? (s.teams === 2 ? s.size : 5) : s.teams === 2 ? 1 : s.size })}>{n === 2 ? 'فريقان' : `${n} فرق`}</button>)}</div>
        <p className="rule">{s.teams === 2 ? 'كل فريق يصل ضلعين متقابلين من اللوحة.' : `سباق التاج على لوحة ${s.teams === 3 ? 'سداسية' : 'مثمّنة'}: لكل فريق ضلعان متقابلان، بعدد خلايا متساوٍ لكل الفرق، ويفوز من يصل من أحدهما إلى التاج في الوسط.`}</p></fieldset>
      <div className="names">{TEAMS.slice(0, s.teams).map((t) => <div key={t} className={`t${t}`}><label htmlFor={`n${t}`}>اسم الفريق {ORD[t]}</label><input id={`n${t}`} maxLength={20} value={look.names[t]} onChange={(e) => setLook({ ...look, names: { ...look.names, [t]: e.target.value } })} />
        <Swatches t={t} colors={look.colors} teams={TEAMS.slice(0, s.teams)} onPick={(c) => setLook(recolor(look, t, c))} /></div>)}</div>
      {FIELDS.map((f) => (f.k === 'size' && BOARDS[s.teams] ? { ...f, ...BOARDS[s.teams]! } : f)).map((f) => <fieldset key={f.k}><legend>{f.label}</legend><div className="seg">{f.opts.map(([val, l]) =>
        <button key={l} type="button" aria-pressed={s[f.k] === val} onClick={() => setS({ ...s, [f.k]: val })}>{l}</button>)}</div></fieldset>)}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="big" disabled={busy} onClick={create}>أنشئ الغرفة</button>
    </main>
  );
  return (
    <main className="page home">
      <div className="title"><h1>حروف<br />كلاسيكية</h1><p>فريقان أو أكثر، ولوحة وجرس. أجيبوا بكلمة تبدأ بالحرف، وشقّوا طريقكم في اللوحة قبل غيركم.</p></div>
      <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.trim().length === 5) go(link('play', code.trim().toUpperCase())); else setErr('الكود من 5 خانات'); }}>
        <label htmlFor="code">عندك كود غرفة؟</label>
        <div><input id="code" dir="ltr" maxLength={5} autoComplete="off" autoCapitalize="characters" value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }} /><button className="big">ادخل</button></div>
        <p className="tvlinks">صفحات جاهزة للتلفاز: {([['screen', 'الشاشة الكاملة'], ['board', 'اللوحة فقط'], ['questions', 'الأسئلة فقط']] as const).map(([p, n]) =>
          <button key={p} type="button" className="link" onClick={() => go(link(p, code.trim().length === 5 ? code.trim().toUpperCase() : undefined))}>{n}</button>)}</p>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
      <section><h2>قدّم مسابقة جديدة</h2><div className="modes">{MODES.map((m) => <button key={m.id} onClick={() => setS({ ...PRESETS[m.id] })}><b>{m.name}</b><span>{m.line}</span></button>)}</div></section>
    </main>
  );
}
