export const LETTERS = [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'];

/** كلمات ألفها ولامها أصليتان */
const AL_IS_ORIGINAL = ['الماس', 'التقاء', 'التزام', 'التهاب', 'الياذة', 'الكترون'];

const strip = (s: string) => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').trim();

/** أول حرف معتمد في اللعبة: بلا تشكيل ولا «ال» التعريف، مع توحيد الهمزات */
export function firstLetter(answer: string): string {
  let w = strip(answer);
  if (w.startsWith('ال') && w.length > 3 && !AL_IS_ORIGINAL.some((x) => w.startsWith(x))) w = w.slice(2);
  const c = w[0] ?? '';
  return 'اإآٱ'.includes(c) && c ? 'أ' : c;
}
