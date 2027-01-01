import { useEffect, useRef, useState } from 'react';
import { Modes } from '../Landing';
import { call, poke, drop } from '../net';
import { go } from '../main';
import { cleanCode, link, pageOf, type Page } from '../paths';
import { setMusic, setSound, soundState } from '../sound';
import { store } from '../store';
import type { Mode } from '../../core/game';
import { app, applyPrefs, forget, getLast, getPrefs, pauseLast, setPrefs, vibe, type Prefs } from './native';
import './app.css';

const NAMES: Record<Page, string> = { play: 'الجرس', screen: 'اللوحة مع الأسئلة', board: 'اللوحة فقط', questions: 'الأسئلة فقط', host: 'لوحة التحكم' };
const LINES: Record<Page, string> = { play: 'جوالك زر الجرس', screen: 'الشاشة الكاملة للتلفاز', board: 'خلايا الحروف وحدها', questions: 'السؤال بخط كبير', host: 'أنشئ غرفة وأدر المباراة' };
const CHOICES: Page[] = ['play', 'screen', 'board', 'questions'];
const HEX = (x: number, y: number, r = 9) => [0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI / 180 * (60 * i - 90); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
const CELLS: [number, number, string][] = [[0, 0, 'n'], [1, 0, 'a'], [2, 0, 'n'], [0, 1, 'b'], [1, 1, 'a'], [2, 1, 'n'], [0, 2, 'n'], [1, 2, 'a'], [2, 2, 'b']];
/** صورة صغيرة لما ستصير إليه الشاشة */
function Pic({ p }: { p: Page }) {
  const board = (w: number) => <svg x={p === 'screen' ? 52 : 30} y="8" width={w} height="54" viewBox="0 0 62 54">{CELLS.map(([c, r, k], i) => <polygon key={i} className={`h${k}`} points={HEX(11 + c * 16 + (r % 2) * 8, 11 + r * 14.5)} />)}</svg>;
  return <svg className="pic" viewBox="0 0 120 70" aria-hidden>
    {p === 'play' ? <><rect x="40" y="2" width="40" height="66" rx="8" className="dev" /><circle cx="60" cy="35" r="14" className="ring" /><path d="M24 24q-7 11 0 22M14 18q-11 17 0 34M96 24q7 11 0 22M106 18q11 17 0 34" className="wave" /></>
      : <><rect x="3" y="3" width="114" height="64" rx="7" className="dev" />{p !== 'questions' && board(62)}
        {p === 'screen' && <><rect x="10" y="12" width="36" height="7" rx="3" className="t1" /><rect x="10" y="24" width="36" height="5" rx="2" className="t2" /><rect x="18" y="33" width="28" height="5" rx="2" className="t2" /></>}
        {p === 'questions' && <><polygon points={HEX(98, 20, 11)} className="hn" /><rect x="14" y="14" width="66" height="11" rx="4" className="t1" /><rect x="14" y="34" width="92" height="8" rx="3" className="t2" /><rect x="38" y="48" width="68" height="8" rx="3" className="t2" /></>}</>}
  </svg>;
}

export function AppHome() {
  const [last, setLast] = useState(getLast), [gone, setGone] = useState('');
  useEffect(() => { if (last) void call('check', { code: last.code }).then((r) => { if (!r.ok && r.error?.startsWith('لا توجد غرفة')) { forget(); setLast(null); setGone(`انتهت الغرفة ${last.code}`); } }); }, [last]);
  const page = last && pageOf(last.page);
  return <main className="apphome">
    <header><h1>حروف كلاسيكية</h1><button type="button" onClick={() => openMenu('prefs')}>الإعدادات</button></header>
    {last && page && <button type="button" className="resume" data-first onClick={() => { vibe(20); go(link(page, last.code)); }}>أكمل: {NAMES[page]} <b dir="ltr">{last.code}</b></button>}
    {gone && <p role="status">{gone}</p>}
    <h2>كيف تستخدم هذا الجهاز؟</h2>
    <div className="choices">{CHOICES.map((p) => <button key={p} type="button" data-page={p} data-first={p === 'play' || undefined} onClick={() => { vibe(20); go(link(p)); }}><Pic p={p} /><b>{NAMES[p]}</b><span>{LINES[p]}</span></button>)}</div>
    <button type="button" className="control" onClick={() => { vibe(20); go(link('host')); }}><b>{NAMES.host}</b><span>{LINES.host}</span></button>
  </main>;
}

/** إنشاء غرفة جديدة، أو إدارة غرفة أُنشئت على جهاز آخر */
export function AppHost({ onMode }: { onMode: (m: Mode) => void }) {
  const [err, setErr] = useState('');
  const paste = () => {
    const m = /\/(?:hs|host)\/([^/#\s]+)#([\w-]{10,64})/.exec(app.paste()), code = m && cleanCode(m[1]!);
    if (!m || code?.length !== 5) return setErr('انسخ رابط المقدم من الجهاز الآخر أولًا، ثم اضغط هنا');
    store.set(`host:${code}`, m[2]!); go(link('host', code));
  };
  return <main className="page narrow apphost">
    <button type="button" className="link" onClick={() => go('/')}>رجوع</button>
    <h1>لوحة التحكم</h1><p>من سيلعب؟ تأتي الإعدادات جاهزة، وتغيّر ما تشاء قبل البداية.</p><Modes onMode={onMode} />
    <h2>الغرفة على جهاز آخر؟</h2><p>اضغط هناك «نسخ رابط المقدم لجهاز آخر»، وأرسله إلى نفسك، وانسخه.</p>
    <button type="button" onClick={paste}>الصق رابط المقدم</button>{err && <p className="err" role="alert">{err}</p>}
  </main>;
}

type Panel = 'menu' | 'prefs';
const openMenu = (p: Panel) => dispatchEvent(new CustomEvent('app:menu', { detail: p }));
/** زر القائمة داخل الغرفة. لا يظهر في الموقع */
export const MenuButton = () => <button type="button" className="menubtn" onClick={() => openMenu('menu')}>القائمة</button>;

const room = () => { const [, a, b] = location.pathname.split('/'), p = pageOf(a), c = cleanCode(b ?? ''); return p && c ? { p, c } : null; };
function Toggle({ k, label, note, p, set }: { k: 'sound' | 'music' | 'awake' | 'volume' | 'resume'; label: string; note?: string; p: Prefs; set: (x: Partial<Prefs>) => void }) {
  return <button type="button" role="switch" aria-checked={p[k]} className="row" onClick={() => set({ [k]: !p[k] })}><span>{label}{note && <small>{note}</small>}</span><i aria-hidden /></button>;
}
const Seg = <T extends string | number>({ label, v, opts, on }: { label: string; v: T; opts: [T, string][]; on: (x: T) => void }) => <div className="row seg"><span>{label}</span><div role="group" aria-label={label}>{opts.map(([k, l]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => on(k)}>{l}</button>)}</div></div>;

/** القائمة والإعدادات، وأحداث الجهاز: زر الرجوع والشبكة والعودة من الخلفية وأسهم الريموت */
export function Shell() {
  const [panel, setPanel] = useState<Panel | null>(null), [p, setP] = useState(getPrefs), dlg = useRef<HTMLDialogElement>(null), open = useRef(panel); open.current = panel;
  useEffect(() => { if (panel && !dlg.current!.open) dlg.current!.showModal(); if (!panel) dlg.current?.close(); }, [panel]);
  useEffect(() => {
    applyPrefs(); let heard = false;
    const back = () => {
      const other = [...document.querySelectorAll('dialog')].find((d) => d.open && d !== dlg.current); if (other) return other.close();
      if (open.current) return setPanel(open.current === 'prefs' && room() ? 'menu' : null);
      if (room()) return setPanel('menu');
      if (location.pathname === '/') return app.exit();
      if ((history.state as { setup?: string } | null)?.setup) return history.back();
      go('/');
    };
    const menu = (e: Event) => setPanel((e as CustomEvent<Panel>).detail), route = () => setPanel(null);
    const pause = () => { heard = soundState().on; setSound(false); }, resume = () => { if (heard) setSound(true); poke(); };
    const on: [string, (e: Event) => void][] = [['app:back', back], ['app:menu', menu], ['popstate', route], ['app:pause', pause], ['app:resume', resume], ['app:online', poke], ['app:offline', drop], ['keydown', arrows as (e: Event) => void]];
    on.forEach(([n, f]) => addEventListener(n, f)); return () => on.forEach(([n, f]) => removeEventListener(n, f));
  }, []);
  const set = (x: Partial<Prefs>) => {
    setPrefs(x); const n = getPrefs(); setP(n); vibe(25);
    if ('sound' in x && room() && room()!.p !== 'host') setSound(n.sound); if ('music' in x) setMusic(n.music);
  };
  const r = room(), leave = () => { pauseLast(); setPanel(null); go('/'); };
  const others = r ? [...CHOICES, ...(store.get(`host:${r.c}`) ? ['host' as const] : [])].filter((x) => x !== r.p) : [];
  return <dialog ref={dlg} className="sheet" aria-labelledby="sheet-t" onClose={() => setPanel(null)} onClick={(e) => { if (e.target === dlg.current) setPanel(null); }}>
    {panel === 'menu' && r && <><h2 id="sheet-t">الغرفة <b dir="ltr">{r.c}</b></h2>
      <button type="button" className="big" autoFocus onClick={() => setPanel(null)}>متابعة</button>
      <h3>حوّل هذا الجهاز إلى</h3><div className="switch">{others.map((x) => <button key={x} type="button" onClick={() => { setPanel(null); go(link(x, r.c)); }}>{NAMES[x]}</button>)}</div>
      <button type="button" onClick={() => setPanel('prefs')}>الإعدادات</button>
      <button type="button" onClick={() => app.share(`ادخلوا معنا حروف كلاسيكية بالكود ${r.c}\n${location.origin}${link('play', r.c)}`)}>أرسل الكود للأصحاب</button>
      <button type="button" onClick={leave}>الصفحة الرئيسية<small>يبقى مكانك محفوظًا في الغرفة</small></button>
      {r.p === 'play' && <button type="button" onClick={() => { setPanel(null); dispatchEvent(new Event('app:quit')); }}>الخروج من الغرفة نهائيًا</button>}</>}
    {panel === 'prefs' && <><h2 id="sheet-t">الإعدادات</h2>
      <Toggle k="sound" label="المؤثرات الصوتية" p={p} set={set} />
      <Toggle k="music" label="الموسيقى" note="على شاشات العرض" p={p} set={set} />
      <Seg label="الاهتزاز" v={p.vibe} opts={[[0, 'بلا'], [1, 'خفيف'], [2, 'قوي']]} on={(vibeTo) => set({ vibe: vibeTo })} />
      <Seg label="اتجاه الشاشة" v={p.rotate} opts={[['auto', 'تلقائي'], ['port', 'طولي'], ['land', 'عرضي']]} on={(rotate) => set({ rotate })} />
      <Toggle k="volume" label="زر الصوت يضغط الجرس" note="في شاشة الجرس فقط" p={p} set={set} />
      <Toggle k="awake" label="إبقاء الشاشة مضاءة" p={p} set={set} />
      <Toggle k="resume" label="العودة إلى الغرفة عند فتح التطبيق" p={p} set={set} />
      <button type="button" className="big" onClick={() => setPanel(r ? 'menu' : null)}>تم</button>
      <p className="about">من وحي سعد بن إبراهيم<br /><span dir="ltr">inspired by Saad Ibrahim</span><br />الإصدار <span dir="ltr">{app.version()}</span></p></>}
  </dialog>;
}

/** ريموت التلفاز: الأسهم تنقل التركيز إلى أقرب زر في اتجاهها */
function arrows(e: KeyboardEvent) {
  const d = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, [number, number]>)[e.key]; if (!d) return;
  const el = document.activeElement as HTMLElement | null; if (el instanceof HTMLInputElement && d[0] && el.value) return;
  const box = [...document.querySelectorAll('dialog')].find((x) => x.open) ?? document, all = [...box.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, summary, [tabindex="0"]')].filter((x) => x.offsetParent !== null || x.getClientRects().length);
  if (!all.length) return; e.preventDefault(); if (!el || el === document.body || !all.includes(el)) return (box.querySelector<HTMLElement>('[data-first]') ?? all[0]!).focus();
  const c = (x: HTMLElement) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const; }, [ax, ay] = c(el); let best: HTMLElement | null = null, score = Infinity;
  for (const x of all) { if (x === el) continue; const [bx, by] = c(x), along = (bx - ax) * d[0] + (by - ay) * d[1], side = Math.abs((bx - ax) * d[1]) + Math.abs((by - ay) * d[0]); if (along < 4) continue; const s = along + side * 2.5; if (s < score) { score = s; best = x; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}

/** أول فتح: يعود مباشرة إلى الغرفة التي لم يخرج منها صاحبها */
export function startApp() {
  document.documentElement.classList.add('app'); setMusic(getPrefs().music);
  const l = getLast(), p = l && pageOf(l.page);
  if (location.pathname === '/' && l?.live && p && getPrefs().resume) { history.replaceState(null, '', '/'); history.pushState(null, '', link(p, l.code)); }
}
