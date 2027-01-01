import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { TEAMS, type Team } from '../core/board';
import { COLORS, type Color } from '../core/colors';
import type { RoomView } from '../core/protocol';
import { app, forget, isApp } from './app/native';

export function paint(c: Record<Team, Color>) { TEAMS.forEach((t) => document.documentElement.style.setProperty(`--${t}`, COLORS[c[t]].hex)); }

export { store } from './store';
let socket: Socket | null = null;
/** الموقع يتصل بعنوانه. والتطبيق يجرّب العنوانين بالتناوب، فقد يتعثر النطاق على بعض الشبكات */
const SERVERS = isApp ? (app.servers?.() ?? 'https://7c.7sa.co,https://huroof-classic.onrender.com').split(',') : [];
function connect() {
  if (!isApp) return io();
  const s = io(SERVERS[0]!, { transports: ['websocket'], reconnectionDelay: 500, reconnectionDelayMax: 3000 }); let n = 0;
  s.io.on('reconnect_error', () => { (s.io as unknown as { uri: string }).uri = SERVERS[++n % SERVERS.length]!; });
  s.io.on('error', () => { (s.io as unknown as { uri: string }).uri = SERVERS[++n % SERVERS.length]!; });
  return s;
}
export const sock = () => (socket ??= connect());
/** عادت الشبكة أو عاد التطبيق من الخلفية: نتأكد من الاتصال فورًا بدل انتظار المهلة */
export function poke() {
  const s = socket; if (!s) return;
  if (!s.connected) { s.disconnect(); s.connect(); return; }
  const code = location.pathname.split('/')[2]; if (code) s.timeout(2500).emit('check', { code }, (e: unknown) => { if (e && s.connected) s.io.engine.close(); });
}
/** انقطعت الشبكة كلها: تظهر الرسالة حالًا */
export function drop() { if (socket?.connected) socket.io.engine.close(); }
const BUSY = 'تمهّل قليلًا', OFFLINE = 'تعذر الاتصال. تأكدوا من الإنترنت ثم حاولوا مرة أخرى';
export function call(event: string, data: unknown): Promise<{ ok: boolean; error?: string; [k: string]: unknown }> {
  return new Promise((res) => sock().timeout(6000).emit(event, data, (err: unknown, r: never) => res(err ? { ok: false, error: OFFLINE } : r)));
}

/** الخادم ينام بعد خمول ويحتاج نحو دقيقة ليعود. ننتظر الاتصال أولًا، وننبّه المستخدم إن طال */
export async function callAwake(event: string, data: unknown, onSlow: () => void) {
  const s = sock(); let slow: ReturnType<typeof setTimeout> | undefined;
  if (!s.connected) {
    if (!s.active) s.connect();
    slow = setTimeout(onSlow, 3000);
    const up = await new Promise<boolean>((res) => { const ok = () => { clearTimeout(t); res(true); }, t = setTimeout(() => { s.off('connect', ok); res(false); }, 75_000); s.once('connect', ok); });
    clearTimeout(slow); if (!up) return { ok: false, error: OFFLINE } as Awaited<ReturnType<typeof call>>;
  }
  return call(event, data);
}

export type View = RoomView & { endsAt: number | null };
/** hello: رسالة الدخول التي تُعاد تلقائيًا بعد كل انقطاع */
export function useRoom(hello: { event: string; data: unknown } | null) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState('');
  const key = JSON.stringify(hello);
  useEffect(() => {
    if (!hello) return;
    const s = sock();
    let again: ReturnType<typeof setTimeout> | undefined, off = false;
    // تأخر الرد ليس رفضًا: نعيد المحاولة ولا نمسح مكان اللاعب
    const enter = async () => {
      clearTimeout(again); const r = await call(hello.event, hello.data); if (off) return;
      if (!r.ok && (r.error === OFFLINE || r.error === BUSY)) { setOnline(false); again = setTimeout(() => { if (s.connected) void enter(); }, 1500); return; }
      setOnline(true); setError(r.ok ? '' : r.error ?? ''); if (!r.ok) forget();
    };
    const state = (v: RoomView) => { paint(v.teamColors); setView({ ...v, endsAt: v.remaining === null || v.paused ? null : performance.now() + v.remaining }); };
    const down = () => setOnline(false);
    const kicked = () => { setView(null); forget(); setError('أخرجك المقدم من الغرفة'); };
    const closed = () => { setView(null); forget(); setError('أغلق المقدم الغرفة. شكرًا للعبكم!'); };
    s.on('connect', enter); s.on('state', state); s.on('disconnect', down); s.on('kicked', kicked); s.on('closed', closed);
    if (s.connected) void enter();
    return () => { off = true; clearTimeout(again); s.off('connect', enter); s.off('state', state); s.off('disconnect', down); s.off('kicked', kicked); s.off('closed', closed); };
    // eslint-disable-next-line
  }, [key]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const act = useCallback(async (type: string, extra: object = {}) => {
    const r = await call('act', { type, ...extra });
    if (!r.ok) { setToast(r.error ?? 'تعذر التنفيذ'); clearTimeout(t.current); t.current = setTimeout(() => setToast(''), 2500); }
    return r.ok;
  }, []);
  return { view, error, online, toast, act };
}

export function useCountdown(v: View | null) {
  const [, force] = useState(0);
  const ends = v?.endsAt ?? null;
  useEffect(() => { if (ends === null) return; const i = setInterval(() => force((x) => x + 1), 100); return () => clearInterval(i); }, [ends]);
  if (!v || v.remaining === null) return null;
  const ms = ends === null ? v.remaining : Math.max(0, ends - performance.now());
  return { sec: Math.ceil(ms / 1000), ratio: Math.min(1, ms / v.total) };
}
export function useWakeLock() {
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const get = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch { /* غير مدعوم */ } };
    void get(); document.addEventListener('visibilitychange', get);
    return () => { document.removeEventListener('visibilitychange', get); void lock?.release().catch(() => {}); };
  }, []);
}
