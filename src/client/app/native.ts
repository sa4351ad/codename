import { store } from '../store';

/** الجسر الذي يضيفه تطبيق أندرويد إلى الصفحة. غيابه يعني أننا في متصفح عادي */
interface Bridge { vibrate(ms: string, strength: number): void; keepAwake(on: boolean): void; orientation(mode: string): void; volumeKey(on: boolean): void; exit(): void; share(text: string): void; paste(): string; version(): string; servers?(): string }
const native = (window as unknown as { HuroofNative?: Bridge }).HuroofNative;
export const isApp = !!native;
export const app = native!;

export interface Prefs { sound: boolean; music: boolean; vibe: 0 | 1 | 2; awake: boolean; rotate: 'auto' | 'land' | 'port'; volume: boolean; resume: boolean }
const DEFAULTS: Prefs = { sound: true, music: true, vibe: 2, awake: true, rotate: 'auto', volume: false, resume: true };
let prefs: Prefs = DEFAULTS;
try { prefs = { ...DEFAULTS, ...(JSON.parse(store.get('prefs') ?? '{}') as Partial<Prefs>) }; } catch { /* إعدادات تالفة */ }
export const getPrefs = () => prefs;
export function setPrefs(p: Partial<Prefs>) { prefs = { ...prefs, ...p }; store.set('prefs', JSON.stringify(prefs)); applyPrefs(); }
export function applyPrefs() { if (!native) return; native.keepAwake(prefs.awake); native.orientation(prefs.rotate); native.volumeKey(prefs.volume && ringing); }

/** زر الصوت يعمل جرسًا في شاشة الجرس وحدها */
let ringing = false;
export function setRinging(on: boolean) { ringing = on; applyPrefs(); }

/** اهتزاز من التطبيق، أو من المتصفح حيث يدعمه */
export function vibe(pattern: number | number[]) {
  const p = Array.isArray(pattern) ? pattern : [pattern];
  if (!native) { navigator.vibrate?.(p); return; }
  if (prefs.vibe) native.vibrate(JSON.stringify(p), prefs.vibe);
}

/** آخر غرفة، ليعود إليها التطبيق بعد إغلاقه أو انقطاعه. live: لم يخرج منها صاحبها بنفسه */
export interface Last { page: string; code: string; at: number; live: boolean }
export function getLast(): Last | null { try { const x = JSON.parse(store.get('last') ?? 'null') as Last | null; return x && Date.now() - x.at < 6 * 3600_000 ? x : null; } catch { return null; } }
export function remember(page: string, code: string) { if (native) store.set('last', JSON.stringify({ page, code, at: Date.now(), live: true } satisfies Last)); }
export function pauseLast() { const l = getLast(); if (l) store.set('last', JSON.stringify({ ...l, live: false })); }
export function forget() { store.del('last'); }
