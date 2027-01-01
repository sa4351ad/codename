import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { TEAMS, axesOf, makeBoard, winningPath, type Owner, type Team } from '../core/board';
import type { Mode } from '../core/game';
import { Board } from './Board';
import { call, callAwake, store, type View } from './net';
import { cleanCode, link } from './paths';
import { go } from './main';
import './landing.css';

export const MODES: { id: Mode; name: string; line: string }[] = [
  { id: 'family', name: 'العائلة', line: 'أسئلة للصغار والكبار معًا، أول من يكسب جولتين' },
  { id: 'friends', name: 'الأصحاب', line: 'جرس سريع وخلايا مرقمة أكثر، أول من يكسب 3 جولات' },
  { id: 'school', name: 'المدرسة', line: 'بلا أجهزة للطلاب، جولة واحدة بوقت أطول' },
];
const fake = (teams: 2 | 3 | 4, size: number, letters: string[], owners: Owner[], more: object = {}) => ({
  board: { teams, size }, teams: TEAMS.slice(0, teams), dirs: Object.fromEntries(TEAMS.map((t, i) => [t, axesOf(teams)[i] ?? null])),
  cells: letters.map((letter, i) => ({ letter, num: null, golden: false, dead: false, owner: owners[i] ?? null })),
  phase: 'buzz', turn: 'A', blocked: [], decisive: [], cur: null, path: null, ...more,
}) as unknown as View;

/* جولة قصيرة تُلعب وحدها بمكوّن اللوحة الحقيقي. الأسئلة هنا للعرض فقط */
const L = [...'مسقحكلبدنرعفطوثج'], START: [number, Team][] = [[6, 'A'], [10, 'A'], [5, 'B'], [11, 'B']];
const PLAYS: { cell: number; team: Team; who: string; q: string; a: string }[] = [
  { cell: 2, team: 'A', who: 'نورة', q: 'ما عاصمة مصر؟', a: 'القاهرة' },
  { cell: 8, team: 'B', who: 'فهد', q: 'ما أكبر طائر في العالم؟', a: 'النعامة' },
  { cell: 14, team: 'A', who: 'سارة', q: 'ما الجرم الفلكي الذي لا يفلت منه حتى الضوء؟', a: 'الثقب الأسود' },
];
const BEATS = [2800, 1500, 1900], WIN = PLAYS.length * 3, NAME = { A: 'الأخضر', B: 'الأحمر' } as Record<Team, string>;
function Demo() {
  const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? WIN : 0)), [run, setRun] = useState(n === 0);
  useEffect(() => { if (!run) return; const t = setTimeout(() => setN(n === WIN ? 0 : n + 1), n === WIN ? 5200 : BEATS[n % 3]); return () => clearTimeout(t); }, [n, run]);
  const won = n === WIN, step = Math.min(Math.floor(n / 3), PLAYS.length - 1), beat = won ? 2 : n % 3, p = PLAYS[step]!;
  const owners: Owner[] = Array(16).fill(null); START.forEach(([i, t]) => (owners[i] = t)); PLAYS.forEach((x, i) => { if (i < step || (i === step && beat === 2)) owners[x.cell] = x.team; });
  const v = fake(2, 4, L, owners, { cur: beat < 2 ? p.cell : null, decisive: step === 2 && beat < 2 ? ['A'] : [], path: won ? [2, 6, 10, 14] : null, turn: p.team });
  return (
    <figure className="lp-demo">
      <div className="lp-tv" aria-hidden><Board v={v} stretch />
        <div className={`lp-strip${beat ? ` t${p.team}` : ''}`}><b>{L[p.cell]}</b><p>{won ? 'فاز الأخضر: وصل من الأعلى إلى الأسفل' : beat === 2 ? p.a : p.q}</p></div></div>
      <div className={`lp-phone t${p.team} b${beat}`} aria-hidden><span>{p.who}</span><b>{won ? 'فزتم!' : beat === 0 ? 'اضغط!' : beat === 1 ? 'أجب الآن' : 'صحيح'}</b><small>{NAME[p.team]}</small></div>
      <figcaption><span className="lp-sr">عرض لجولة: يظهر السؤال على التلفاز، ويضغط اللاعب الجرس من جواله، والإجابة الصحيحة تلوّن الخلية بلون فريقه حتى يصل الفريق بين ضلعيه.</span>
        <button type="button" onClick={() => setRun(!run)}>{run ? 'أوقف العرض' : 'شغّل العرض'}</button></figcaption>
    </figure>
  );
}

export const WAKING = 'الخادم يستيقظ من خموله، وقد يأخذ دقيقة. ابقَ في الصفحة…';
const NO_ROOM = 'لا توجد غرفة بهذا الكود';
const ABC = [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'];
const SHAPES = {
  2: { size: 5, title: 'فريقان', text: 'كل فريق يصل ضلعين متقابلين من اللوحة. ثمانية أحجام، من 3×3 لجولة خاطفة إلى 10×10 لسهرة كاملة.' },
  3: { size: 2, title: '3 فرق', text: 'سباق التاج على لوحة سداسية: لكل فريق ضلعان بلونه، ويفوز من يصل من أحدهما إلى الوسط أولًا.' },
  4: { size: 2, title: '4 فرق', text: 'سباق التاج على لوحة مثمّنة: يفوز من يصل من أحد ضلعيه إلى الوسط أولًا. ومن انسدّ طريقه يخطف خلية من خصمه.' },
} as const;
function Shapes() {
  const [n, set] = useState<2 | 3 | 4>(2), s = SHAPES[n], def = makeBoard(n, s.size), dirs = axesOf(n), teams = TEAMS.slice(0, n);
  const path = winningPath(def, def.cells.map(() => 'A' as Owner), 'A', dirs[0]!) ?? [], owners: Owner[] = def.cells.map((_, i) => (path.includes(i) ? 'A' : null));
  teams.slice(1).forEach((t, k) => { for (const i of def.zones[dirs[k + 1]!]!.flatMap((z) => z.slice(0, 1).flatMap((c) => [c, ...def.nb[c]!.slice(0, 1)]))) if (i !== def.crown && !owners[i]) owners[i] = t; });
  return (
    <div className="lp-shapes"><div className="lp-shape"><Board v={fake(n, s.size, def.cells.map((_, i) => ABC[(i * 11 + 5) % 28]!), owners, { path })} /></div>
      <div><div className="lp-seg" role="group" aria-label="عدد الفرق">{([2, 3, 4] as const).map((k) => <button key={k} type="button" aria-pressed={n === k} onClick={() => set(k)}>{SHAPES[k].title}</button>)}</div>
        <p aria-live="polite">{s.text}</p><p>لكل فريق اسمه ولونه من ثمانية ألوان، يختارها المقدم قبل البداية.</p></div></div>
  );
}

/** عنوان قسم يبدأ بحرفه، كإجابات اللعبة. تتلوّن الخلية عند الوصول إليها */
function Part({ ch, title, id, children }: { ch: string; title: string; id?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), [got, set] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { set(true); o.disconnect(); } }, { rootMargin: '0px 0px -35% 0px' }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return <section ref={ref} id={id} className={`lp-part${got ? ' got' : ''}`}><i className="lp-cell" aria-hidden>{ch}</i><div className="lp-body"><h2 tabIndex={-1}>{title}</h2>{children}</div></section>;
}
function Join({ id }: { id: string }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [wait, setWait] = useState('');
  const type = (raw: string) => { const c = cleanCode(raw); setCode(c); setErr(/[\u0621-\u064a]/.test(raw) ? 'الكود حروف إنجليزية وأرقام. بدّل لغة لوحة المفاتيح' : ''); };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (wait) return;
    if (code.length < 5) return setErr('الكود من 5 خانات، ويظهر على شاشة المقدم');
    setErr(''); setWait('نبحث عن الغرفة…'); const r = await callAwake('check', { code }, () => setWait(WAKING)); setWait('');
    if (r.ok) go(link('play', code)); else { setErr(r.error === NO_ROOM ? `${NO_ROOM}. راجعه مع المقدم` : r.error ?? ''); document.getElementById(id)?.focus(); }
  };
  return <form className="lp-join" onSubmit={submit}><label htmlFor={id}>عندك كود غرفة؟</label><div><input id={id} dir="ltr" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} aria-invalid={!!err} aria-describedby={`${id}-m`} value={code} onChange={(e) => type(e.target.value)} /><button aria-disabled={!!wait}>ادخل</button></div><p id={`${id}-m`} className={err ? 'err' : ''} role="status">{err || wait}</p></form>;
}
export const Modes = ({ onMode }: { onMode: (m: Mode) => void }) => <div className="lp-modes">{MODES.map((m) => <button key={m.id} type="button" data-mode={m.id} onClick={() => onMode(m.id)}><b>{m.name}</b><span>{m.line}</span></button>)}</div>;

/** من خرج من غرفته بزر الرجوع أو أغلق الصفحة يجد طريقه إليها */
function Resume() {
  const [room, setRoom] = useState<['host' | 'play', string] | null>(null);
  useEffect(() => {
    let on = true; const [role, code] = (store.get('room') ?? '').split(':');
    if ((role !== 'host' && role !== 'play') || !code || !store.get(`${role}:${code}`)) return;
    void call('check', { code }).then((r) => { if (r.ok) { if (on) setRoom([role, code]); } else if (r.error === NO_ROOM) store.del('room'); });
    return () => { on = false; };
  }, []);
  if (!room) return null;
  return <div className="lp-resume" role="status"><p>غرفتك <b dir="ltr">{room[1]}</b> ما زالت مفتوحة</p><button type="button" onClick={() => go(link(room[0], room[1]))}>{room[0] === 'host' ? 'عُد إلى إدارتها' : 'عُد إلى اللعب'}</button></div>;
}

export function Landing({ onMode }: { onMode: (m: Mode) => void }) {
  const start = () => {
    const el = document.getElementById('start')!; el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.querySelector('h2')!.focus({ preventScroll: true });
  };
  return (
    <main className="lp">
      <Resume />
      <header className="lp-hero">
        <div className="lp-intro"><h1>حروف<br />كلاسيكية</h1>
          <p>مسابقة الحروف التي جمعتنا حول التلفاز، تلعبونها الآن في بيتكم أو فصلكم: اللوحة على الشاشة، والجرس في يد كل لاعب.</p>
          <button type="button" className="lp-go" onClick={start}>ابدأ مسابقة</button>
          <Join id="code" /><p className="lp-note">مجانية، وتعمل من المتصفح بلا تنزيل ولا تسجيل.</p></div>
        <Demo />
      </header>

      <section className="lp-how"><h2>كيف تُلعب الجولة؟</h2><ol>
        <li><b>اختاروا حرفًا</b>من اللوحة، فيظهر سؤال إجابته تبدأ به.</li>
        <li><b>اسبقوا إلى الجرس</b>من الجوال. وتعرف اللعبة من ضغط أولًا، ولو بفارق لحظة.</li>
        <li><b>أجيبوا في الوقت</b>فتصير الخلية بلون فريقكم. وإن أخطأتم انتقلت الفرصة لغيركم.</li>
        <li><b>صِلوا طريقكم</b>قبل خصمكم، وتكسبون الجولة.</li></ol></section>

      <div className="lp-word">
        <Part ch="ح" title="حوّلوا التلفاز إلى مسرح المسابقة">
          <ul className="lp-roles">
            <li><img src="/shots/tv.webp" width="900" height="506" loading="lazy" alt="شاشة التلفاز: اللوحة والسؤال ونتيجة الفريقين" /><h3>التلفاز</h3><p>اللوحة والسؤال والمؤقت مع موسيقى ومؤثرات. وعندكم شاشتان؟ اجعلوا واحدة للوحة وأخرى للأسئلة.</p></li>
            <li><img src="/shots/player.webp" width="390" height="440" loading="lazy" alt="جوال اللاعب: زر جرس كبير بلون فريقه" /><h3>اللاعب</h3><p>يمسح الرمز، ويكتب اسمه، فيصير جواله جرسًا. ومن أجاب يختار الحرف التالي.</p></li>
            <li><img src="/shots/host.webp" width="390" height="440" loading="lazy" alt="جوال المقدم: السؤال وإجابته وأزرار التحكيم" /><h3>المقدم</h3><p>يدير كل شيء من جواله: يرى الإجابة، ويحكم، ويتراجع عن الخطأ، ويوقف اللعب متى شاء.</p></li>
          </ul>
        </Part>
        <Part ch="ر" title="رتّبوا الفرق واللوحة كما تحبون"><Shapes /></Part>
        <Part ch="و" title="وقت العائلة والأصحاب والفصل" id="start">
          <p>اختاروا وضعكم، وتأتي الإعدادات جاهزة. وتستطيعون تغيير أي شيء قبل البداية.</p>
          <Modes onMode={onMode} />
        </Part>
        <Part ch="ف" title="فاجئوا الجميع في كل جولة">
          <ul className="lp-twists">
            <li><i className="gold">س</i><p><b>الخلية الذهبية</b>50 نقطة إضافية لمن يجيب عنها.</p></li>
            <li><i>7</i><p><b>الخلية المرقمة</b>حرفها مخفي، ولا تعرفونه إلا بعد اختيارها.</p></li>
            <li><i className="hot">ع</i><p><b>سؤال الحسم</b>تنبّه الشاشة الجميع حين تفصل فريقًا إجابة واحدة عن الفوز.</p></li>
            <li><i className="spot">60</i><p><b>دائرة الضوء</b>بعد الفوز يدخل البطل وحده: 60 ثانية ليعبر لوحة كاملة.</p></li></ul>
        </Part>
      </div>

      <section className="lp-faq"><h2>أسئلة قبل البداية</h2>
        <details><summary>هل يحتاج كل لاعب إلى جوال؟</summary><p>لا. يستطيع المقدم أن يضغط زر الفريق الذي سبق، فتلعبون بجهاز واحد وشاشة. وهذا هو الوضع الجاهز للمدرسة.</p></details>
        <details><summary>ماذا نحتاج؟</summary><p>جهازًا للمقدم، وشاشة يراها الجميع، واتصالًا بالإنترنت. تعمل اللعبة على متصفح التلفاز أو اللابتوب أو البروجكتر أو الآيباد.</p></details>
        <details><summary>هل تناسب الأسئلة الأطفال؟</summary><p>يختار المقدم أسئلة للصغار أو للكبار أو مختلطة، وبثلاث درجات من الصعوبة.</p></details>
        <details><summary>ماذا لو انقطع اتصال لاعب؟</summary><p>يعود إلى فريقه ونقاطه وحده عند رجوع الاتصال، وتستمر المباراة.</p></details></section>

      <footer className="lp-end"><h2>اجمعوا الفريقين، والجرس جاهز</h2><Modes onMode={onMode} /><Join id="code2" />
        <nav aria-label="صفحات التلفاز"><span>على التلفاز افتح</span>{([['screen', 'الشاشة الكاملة'], ['board', 'اللوحة فقط'], ['questions', 'الأسئلة فقط']] as const).map(([p, n]) => <a key={p} href={link(p)} onClick={(e) => { e.preventDefault(); go(link(p)); }}>{n}</a>)}</nav></footer>
      <address className="lp-credit"><a href={`mailto:me@saadibrahim.sa?subject=${encodeURIComponent('بخصوص حروف كلاسيكية')}`} aria-label="من وحي سعد بن إبراهيم، راسله بالبريد me@saadibrahim.sa"><span>من وحي سعد بن إبراهيم</span><span dir="ltr" lang="en">inspired by Saad Ibrahim</span></a></address>
    </main>
  );
}
