import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { sizeOf } from '../core/board';
import { useInk } from './ink';
import type { View } from './net';

const S = 50, W = Math.sqrt(3) * S;
const center = (r: number, c: number) => ({ x: (c + 0.5 + (r & 1 ? 0.5 : 0)) * W, y: S + r * 1.5 * S });
const hex = (r: number, c: number, sx: number, k = 1) => {
  const { x, y } = center(r, c);
  return Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 90); return `${((x + S * k * Math.cos(a)) * sx).toFixed(1)},${(y + S * k * Math.sin(a)).toFixed(1)}`; }).join(' ');
};
const ringOf = (n: number) => { const a = Array.from({ length: n + 2 }, (_, i) => i - 1); return a.flatMap((r) => a.filter((c) => r < 0 || r >= n || c < 0 || c >= n).map((c) => ({ r, c, v: r < 0 || r >= n }))); };

/** stretch: تتمدد الخلايا لتملأ المساحة كاملة، وتبقى الحروف بتناسبها الأصلي */
export function Board({ v, onPick, stretch }: { v: View; onPick?: (i: number) => void; stretch?: boolean }) {
  const n = sizeOf(v.cells), VW = W * (n + 1.34), VH = S * (1.5 * n + 1.74);
  const ref = useRef<SVGSVGElement>(null), [sx, setSx] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !stretch) return;
    const fit = () => { const b = el.getBoundingClientRect(); if (b.width && b.height) setSx(Math.min(2.4, Math.max(0.6, b.width / b.height / (VW / VH)))); };
    fit(); const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect();
  }, [stretch, VW, VH]);
  const ink = useInk();
  const vTeam = v.dirs.A === 'v' ? 'A' : 'B', hTeam = vTeam === 'A' ? 'B' : 'A';
  return (
    <svg ref={ref} className={`board${onPick ? ' can-pick' : ''}`} viewBox={`${-W * 0.42 * sx} ${-S * 0.62} ${VW * sx} ${VH}`} role="group" aria-label="لوحة الحروف">
      <defs>
        <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.9" fill="#fff" opacity=".28" /></pattern>
        <pattern id="lines" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="11" fill="#fff" opacity=".22" /></pattern>
        <radialGradient id="lamp" cy=".4"><stop offset="0" stopColor="#fffdf3" /><stop offset="1" stopColor="#ffeab8" /></radialGradient>
      </defs>
      {ringOf(n).map(({ r, c, v: vert }) => <polygon key={`${r},${c}`} points={hex(r, c, sx)} className={`edge t${vert ? vTeam : hTeam}`} />)}
      {v.cells.map((c, i) => {
        const r = Math.floor(i / n), k = i % n, { x, y } = center(r, k), step = v.path?.indexOf(i) ?? -1;
        const pick = onPick && !c.owner && !c.dead ? () => onPick(i) : undefined;
        const label = c.letter ?? `رقم ${c.num}`;
        const cls = ['cell', c.owner && `t${c.owner}`, i === v.cur && !c.owner && 'cur', c.golden && 'gold', c.dead && 'dead', i === v.cur && v.decisive.length && 'decisive', step >= 0 && 'win'].filter(Boolean).join(' ');
        return (
          <g key={i} className={cls} style={{ '--d': `${step * 0.18}s` } as CSSProperties} onClick={pick} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined}
            aria-label={pick ? `اختر ${label}` : undefined} onKeyDown={pick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } } : undefined}>
            <polygon className="body" points={hex(r, k, sx, 0.95)} />
            {c.owner && <polygon className="tex" points={hex(r, k, sx, 0.95)} fill={`url(#${c.owner === 'A' ? 'dots' : 'lines'})`} />}
            <text x={x * sx} y={y} dy={`${ink(String(c.letter ?? c.num)).toFixed(3)}em`} className={c.letter ? '' : 'num'}>{c.letter ?? c.num}</text>
          </g>
        );
      })}
    </svg>
  );
}
