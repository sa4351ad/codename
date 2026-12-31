import type { Kind } from './Screen';

/** قاعدة المشروع: عنوان كل صفحة من حرفين فقط. أي صفحة جديدة تضاف هنا برمز من حرفين */
export const PATH = { host: 'hs', play: 'pl', screen: 'sc', board: 'bd', questions: 'qs' } as const satisfies Record<Kind | 'host' | 'play', string>;
export type Page = keyof typeof PATH;
/** العناوين الطويلة القديمة تبقى صالحة لمن حفظها أو طبع رمزها */
export const pageOf = (s: string | undefined): Page | null => {
  const x = (s ?? '').toLowerCase();
  return (Object.keys(PATH) as Page[]).find((k) => PATH[k] === x || k === x) ?? null;
};
export const link = (p: Page, code?: string) => `/${PATH[p]}${code ? `/${code}` : ''}`;
