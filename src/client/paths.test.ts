import { expect, it } from 'vitest';
import { PATH, cleanCode, link, pageOf } from './paths';

it('كل عنوان من حرفين، بلا تكرار، والعناوين القديمة تفتح الصفحة نفسها', () => {
  const v = Object.values(PATH);
  expect(v.every((x) => /^[a-z]{2}$/.test(x))).toBe(true); expect(new Set(v).size).toBe(v.length);
  for (const k of Object.keys(PATH) as (keyof typeof PATH)[]) { expect(pageOf(PATH[k])).toBe(k); expect(pageOf(PATH[k].toUpperCase())).toBe(k); expect(pageOf(k)).toBe(k); }
  expect(link('board')).toBe('/bd'); expect(link('questions', 'ABCDE')).toBe('/qs/ABCDE'); expect(pageOf('')).toBeNull();
});

it('الكود يقبل الأرقام العربية والمسافات والحروف الصغيرة', () => {
  expect(cleanCode('٢٣ ٤٥٦')).toBe('23456'); expect(cleanCode('ab-c d۹')).toBe('ABCD9'); expect(cleanCode('ABCDEFG')).toBe('ABCDE'); expect(cleanCode('حروف')).toBe('');
});
