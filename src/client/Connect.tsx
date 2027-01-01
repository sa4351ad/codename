import { useRef, useState } from 'react';
import { isApp, vibe } from './app/native';
import { go } from './main';
import { callAwake } from './net';
import { WAKING } from './Landing';
import { cleanCode, link } from './paths';
import type { Kind } from './Screen';

export const SCREENS: Record<Kind, { title: string; line: string }> = {
  screen: { title: 'الشاشة الكاملة', line: 'لوحة وسؤال ونتيجة' },
  board: { title: 'شاشة العرض للوحة فقط', line: 'اللوحة وحدها بملء الشاشة' },
  questions: { title: 'شاشة الأسئلة فقط', line: 'السؤال والمؤقت بخط كبير' },
};
const TEXT: typeof SCREENS & Record<'play', { title: string; line: string }> = { ...SCREENS, play: { title: 'الجرس', line: '' } };
const KEYS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** صفحة جاهزة لشاشة واحدة: تطلب الكود ثم تتصل بها مباشرة. الأزرار الكبيرة لمن يستخدم ريموت التلفاز */
export function Connect({ kind }: { kind: Kind | 'play' }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [slow, setSlow] = useState(false), sent = useRef('');
  const enter = async (raw: string) => {
    const c = cleanCode(raw); setCode(c); setErr('');
    if (c.length < 5) { sent.current = ''; return; }
    if (sent.current === c) return; sent.current = c;
    setBusy(true); const r = await callAwake(kind === 'play' ? 'check' : 'watch', kind === 'play' ? { code: c } : { code: c, questions: kind === 'questions' }, () => setSlow(true)); setBusy(false); setSlow(false);
    if (r.ok) go(link(kind, c)); else { vibe(200); setErr(r.error ?? ''); sent.current = ''; }
  };
  return (
    <main className="connect">
      {isApp && <button type="button" className="link" onClick={() => go('/')}>رجوع</button>}<h1>{TEXT[kind].title}</h1><p>{kind === 'play' ? 'اكتب كود الغرفة لتنضم إليها.' : 'اكتب كود اللعبة، وتتصل هذه الشاشة مباشرة.'}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (code.length === 5) void enter(code); else setErr('الكود من 5 خانات'); }}>
        <input autoFocus={!isApp} inputMode={isApp ? 'none' : undefined} dir="ltr" aria-label="كود اللعبة" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => void enter(e.target.value)} />
      </form>
      <p className={err ? 'err' : 'wait-line'} role="status">{err || (slow ? WAKING : busy ? 'جارٍ الاتصال…' : 'يظهر الكود عند المقدم وفي غرفة الانتظار')}</p>
      <div className="keys" dir="ltr">{[...KEYS].map((k) => <button key={k} type="button" disabled={busy} onClick={() => { if (isApp) vibe(12); void enter((code.length === 5 ? '' : code) + k); }}>{k}</button>)}
        <button type="button" className="del" disabled={busy} onClick={() => void enter(code.slice(0, -1))}>مسح</button></div>
    </main>
  );
}
