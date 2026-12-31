import type { CSSProperties } from 'react';

// حرف، يمين٪، أعلى٪، الحجم (vmin)، الدوران، داخل خلية سداسية؟
const ITEMS: [string, number, number, number, number, boolean][] = [
  ['ح', 4, 8, 17, -12, true], ['ر', 21, 3, 11, 10, false], ['و', 38, 13, 9, -8, false], ['ف', 56, 2, 15, 14, true], ['ك', 75, 9, 12, -10, false], ['ل', 91, 5, 16, 8, true],
  ['ا', 13, 30, 12, 12, false], ['س', 30, 36, 16, -14, true], ['ي', 50, 28, 11, 8, false], ['ع', 67, 33, 13, -6, false], ['ة', 85, 30, 11, 16, false],
  ['ض', 3, 54, 13, -8, false], ['ق', 20, 60, 15, 12, true], ['ب', 41, 56, 11, -12, false], ['ن', 60, 58, 16, 9, true], ['ش', 78, 54, 13, -14, false], ['ه', 93, 58, 11, 10, false],
  ['ط', 9, 82, 16, 10, true], ['م', 28, 86, 11, -9, false], ['ج', 47, 80, 14, 13, false], ['ز', 66, 86, 11, -10, false], ['ص', 84, 80, 17, 7, true],
];
/** خلفية من الحروف تتمايل ببطء */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      {ITEMS.map(([ch, x, y, size, rot, hex], i) => (
        <span key={ch} className={`${hex ? 'tile' : ''} c${i % 4}`} style={{ right: `${x}%`, top: `${y}%`, fontSize: `${size}vmin`, '--r': `${rot}deg`, animationDuration: `${14 + (i % 5) * 3}s`, animationDelay: `${-i * 1.7}s` } as CSSProperties}>{ch}</span>
      ))}
    </div>
  );
}
