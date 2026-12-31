import { useEffect, useState } from 'react';
const cache = new Map<string, number>(); let ready = false;
/** إزاحة رأسية (بوحدة em) تضع حبر الحرف في منتصف الخلية تمامًا */
export function useInk() {
  const [, set] = useState(ready);
  useEffect(() => { if (!ready) void document.fonts.load("700 100px 'Baloo Bhaijaan 2'", 'أبجد').then(() => { ready = true; cache.clear(); set(true); }); }, []);
  return (ch: string): number => {
    if (!cache.has(ch)) {
      const x = document.createElement('canvas').getContext('2d'); if (!x) return 0.34;
      x.font = "700 100px 'Baloo Bhaijaan 2'"; const m = x.measureText(ch);
      cache.set(ch, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200);
    }
    return cache.get(ch)!;
  };
}
