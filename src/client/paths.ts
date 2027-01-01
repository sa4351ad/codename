import type { Kind } from './Screen';

/** ينظّف كود الغرفة: أرقام عربية أو فارسية إلى 0-9، ويحذف المسافات وما ليس حرفًا إنجليزيًا أو رقمًا */
export const cleanCode = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 5);

/** قاعدة المشروع: عنوان كل صفحة من حرفين فقط. أي صفحة جديدة تضاف هنا برمز من حرفين */
export const PATH = { host: 'hs', play: 'pl', screen: 'sc', board: 'bd', questions: 'qs' } as const satisfies Record<Kind | 'host' | 'play', string>;
export type Page = keyof typeof PATH;
/** العناوين الطويلة القديمة تبقى صالحة لمن حفظها أو طبع رمزها */
export const pageOf = (s: string | undefined): Page | null => {
  const x = (s ?? '').toLowerCase();
  return (Object.keys(PATH) as Page[]).find((k) => PATH[k] === x || k === x) ?? null;
};
export const link = (p: Page, code?: string) => `/${PATH[p]}${code ? `/${code}` : ''}`;
