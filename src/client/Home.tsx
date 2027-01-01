import { useEffect, useRef, useState } from 'react';
import { MAX_SIZE, MIN_SIZE, TEAMS, type Team } from '../core/board';
import { PRESETS, type Mode, type Settings } from '../core/game';
import { COLORS, defaultStyle, recolor, type Style } from '../core/colors';
import { callAwake, paint, store } from './net';
import { Swatches } from './ui';
import { go } from './main';
import { link } from './paths';
import { Landing, MODES, WAKING } from './Landing';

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

const WINS: Record<number, string> = { 1: 'جولة واحدة', 3: 'جولتين', 5: '3 جولات', 7: '4 جولات' };
const AUD = { kids: 'للصغار', adults: 'للكبار', mixed: 'للصغار والكبار' };
type Draft = { s: Settings; look: Style };
/** ما اختاره المقدم يبقى إن رجع إلى الصفحة الرئيسية ثم عاد */
let draft: Draft | null = null;
const opened = () => (history.state as { setup?: Mode } | null)?.setup ?? null;
const draftFor = (m: Mode) => (draft?.s.mode === m ? draft : { s: { ...PRESETS[m] }, look: draft?.look ?? defaultStyle() });

/** الإعداد خطوة في سجل المتصفح، فزر الرجوع يعيد إلى ما قبله ولا يُخرج من الموقع */
export function useSetup() {
  const [mode, setMode] = useState(opened);
  useEffect(() => { const f = () => setMode(opened()); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const open = (m: Mode) => { history.pushState({ setup: m }, '', location.pathname); setMode(m); scrollTo(0, 0); };
  return [mode && <Setup key={mode} mode={mode} />, open, mode] as const;
}
export function Home() {
  const [setup, open, mode] = useSetup(), last = useRef(mode);
  useEffect(() => {
    if (mode) scrollTo(0, 0);
    else if (last.current) document.querySelector<HTMLElement>(`#start [data-mode=${last.current}]`)?.focus();
    last.current = mode;
  }, [mode]);
  return setup ?? <Landing onMode={open} />;
}

function Setup({ mode }: { mode: Mode }) {
  const [{ s, look }, set] = useState<Draft>(() => draftFor(mode)), [err, setErr] = useState(''), [wait, setWait] = useState(''), [bad, setBad] = useState<Partial<Record<Team, string>>>({}), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { draft = { s, look }; paint(look.colors); }, [s, look]);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  const setS = (x: Settings) => set({ s: x, look }), setLook = (x: Style) => { setBad({}); set({ s, look: x }); }, active = TEAMS.slice(0, s.teams);
  const create = async () => {
    if (wait) return;
    const wrong: Partial<Record<Team, string>> = {};
    active.forEach((t, i) => { const n = look.names[t].trim(); if (!n) wrong[t] = `اكتب اسم الفريق ${ORD[t]}`; else if (active.slice(0, i).some((x) => look.names[x].trim() === n)) wrong[t] = 'هذا اسم فريق آخر، اختر غيره'; });
    setBad(wrong); setErr(''); const first = active.find((t) => wrong[t]); if (first) return document.getElementById(`n${first}`)?.focus();
    setWait('ننشئ الغرفة…');
    const names = Object.fromEntries(TEAMS.map((t) => [t, look.names[t].trim() || COLORS[look.colors[t]].name]));
    const r = await callAwake('create', { settings: s, teamNames: names, teamColors: look.colors }, () => setWait(WAKING)); setWait('');
    if (!r.ok) return setErr(r.error ?? '');
    store.set(`host:${r.code}`, String(r.hostToken)); history.replaceState(null, ''); go(link('host', String(r.code)));
  };
  const size = s.teams === 2 ? `لوحة ${s.size}×${s.size}` : `لوحة ${BOARDS[s.teams]!.opts.find(([x]) => x === s.size)?.[1]}`;
  return (
    <main className="page narrow setup">
      <button className="link" onClick={() => history.back()}>رجوع</button>
      <h1 ref={head} tabIndex={-1}>إعداد {MODES.find((m) => m.id === mode)!.name}</h1>
      <fieldset><legend>عدد الفرق</legend><div className="seg">{([2, 3, 4] as const).map((n) => <button key={n} type="button" aria-pressed={s.teams === n} onClick={() => { setBad({}); setS({ ...s, teams: n, size: n === 2 ? (s.teams === 2 ? s.size : 5) : s.teams === 2 ? 1 : s.size }); }}>{n === 2 ? 'فريقان' : `${n} فرق`}</button>)}</div>
        <p className="rule">{s.teams === 2 ? 'كل فريق يصل ضلعين متقابلين من اللوحة.' : `سباق التاج على لوحة ${s.teams === 3 ? 'سداسية' : 'مثمّنة'}: لكل فريق ضلعان متقابلان، بعدد خلايا متساوٍ لكل الفرق، ويفوز من يصل من أحدهما إلى التاج في الوسط.`}</p></fieldset>
      <div className="names">{active.map((t) => <div key={t} className={`t${t}`}><label htmlFor={`n${t}`}>اسم الفريق {ORD[t]}</label><input id={`n${t}`} maxLength={20} aria-invalid={!!bad[t]} aria-describedby={bad[t] && `e${t}`} value={look.names[t]} onChange={(e) => setLook({ ...look, names: { ...look.names, [t]: e.target.value } })} />
        {bad[t] && <p id={`e${t}`} className="err" role="alert">{bad[t]}</p>}<Swatches t={t} colors={look.colors} teams={active} onPick={(c) => setLook(recolor(look, t, c))} /></div>)}</div>
      <details className="more"><summary>تغيير بقية الإعدادات<small>{size}، والفوز لمن يكسب {WINS[s.bestOf]}، و{s.firstSec} {s.firstSec > 10 ? 'ثانية' : 'ثوانٍ'} للإجابة، وأسئلة {AUD[s.audience]}</small></summary>
        {FIELDS.map((f) => (f.k === 'size' && BOARDS[s.teams] ? { ...f, ...BOARDS[s.teams]! } : f)).map((f) => <fieldset key={f.k}><legend>{f.label}</legend><div className="seg">{f.opts.map(([val, l]) =>
          <button key={l} type="button" aria-pressed={s[f.k] === val} onClick={() => setS({ ...s, [f.k]: val })}>{l}</button>)}</div></fieldset>)}</details>
      <div className="go"><button className="big" aria-disabled={!!wait} onClick={create}>أنشئ الغرفة</button><p className={err ? 'err' : ''} role="status">{err || wait}</p></div>
    </main>
  );
}
