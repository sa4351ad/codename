import type { CSSProperties } from 'react';
import { useInk } from './ink';
import type { View } from './net';

const S = 50, W = Math.sqrt(3) * S;
const center = (r: number, c: number) => ({ x: (c + 0.5 + (r & 1 ? 0.5 : 0)) * W, y: S + r * 1.5 * S });
const hex = (r: number, c: number, k = 1) => {
  const { x, y } = center(r, c);
  return Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 90); return `${(x + S * k * Math.cos(a)).toFixed(1)},${(y + S * k * Math.sin(a)).toFixed(1)}`; }).join(' ');
};
const RING = [-1, 0, 1, 2, 3, 4, 5].flatMap((r) => [-1, 0, 1, 2, 3, 4, 5].filter((c) => r < 0 || r > 4 || c < 0 || c > 4).map((c) => ({ r, c, v: r < 0 || r > 4 })));

export function Board({ v, onPick }: { v: View; onPick?: (i: number) => void }) {
  const ink = useInk();
  const vTeam = v.dirs.A === 'v' ? 'A' : 'B', hTeam = vTeam === 'A' ? 'B' : 'A';
  return (
    <svg className={`board${onPick ? ' can-pick' : ''}`} viewBox={`${-W * 0.42} ${-S * 0.62} ${W * 5.5 + W * 0.84} ${S * 8 + S * 1.24}`} role="group" aria-label="لوحة الحروف">
      <defs>
        <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.9" fill="#fff" opacity=".28" /></pattern>
        <pattern id="lines" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="11" fill="#fff" opacity=".22" /></pattern>
        <radialGradient id="lamp" cy=".4"><stop offset="0" stopColor="#fff6da" /><stop offset="1" stopColor="#ecd49a" /></radialGradient>
      </defs>
      {RING.map(({ r, c, v: vert }) => <polygon key={`${r},${c}`} points={hex(r, c)} className={`edge t${vert ? vTeam : hTeam}`} />)}
      {v.cells.map((c, i) => {
        const r = Math.floor(i / 5), k = i % 5, { x, y } = center(r, k), step = v.path?.indexOf(i) ?? -1;
        const pick = onPick && !c.owner ? () => onPick(i) : undefined;
        const label = c.letter ?? `رقم ${c.num}`;
        const cls = ['cell', c.owner && `t${c.owner}`, i === v.cur && !c.owner && 'cur', c.golden && 'gold', i === v.cur && v.decisive.length && 'decisive', step >= 0 && 'win'].filter(Boolean).join(' ');
        return (
          <g key={i} className={cls} style={{ '--d': `${step * 0.18}s` } as CSSProperties} onClick={pick} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined}
            aria-label={pick ? `اختر ${label}` : undefined} onKeyDown={pick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } } : undefined}>
            <polygon className="body" points={hex(r, k, 0.95)} />
            {c.owner && <polygon className="tex" points={hex(r, k, 0.95)} fill={`url(#${c.owner === 'A' ? 'dots' : 'lines'})`} />}
            <text x={x} y={y} dy={`${ink(String(c.letter ?? c.num)).toFixed(3)}em`} className={c.letter ? '' : 'num'}>{c.letter ?? c.num}</text>
          </g>
        );
      })}
    </svg>
  );
}
