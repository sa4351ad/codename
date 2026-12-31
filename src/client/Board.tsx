import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { makeBoard, type Dir, type Pos, type Team } from '../core/board';
import { useInk } from './ink';
import type { View } from './net';

const S = 50, W = Math.sqrt(3) * S;
const center = ({ x, r }: Pos) => ({ x: ((x + 1) / 2) * W, y: S + r * 1.5 * S });
const hex = (p: Pos, sx: number, k = 1) => {
  const { x, y } = center(p);
  return Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 90); return `${((x + S * k * Math.cos(a)) * sx).toFixed(1)},${(y + S * k * Math.sin(a)).toFixed(1)}`; }).join(' ');
};
const TEX = { A: 'dots', B: 'lines', C: 'rings', D: 'bars' } as const;

/** stretch: تتمدد الخلايا لتملأ المساحة كاملة، وتبقى الحروف بتناسبها الأصلي */
export function Board({ v, onPick, stretch }: { v: View; onPick?: (i: number) => void; stretch?: boolean }) {
  const def = makeBoard(v.board.teams, v.board.size), xs = def.cells.map((p) => p.x), rows = Math.max(...def.cells.map((p) => p.r)) + 1, crown = def.crown !== null;
  // لوحة الفريقين تقتطع نصف الحافة، ولوحة التاج تُظهر الحافة كاملة لتبيّن الأضلاع
  const pad = crown ? 1.04 : 0.42, padY = crown ? 1.56 : 0.62, wide = (Math.max(...xs) + 2) / 2, VW = W * (wide + 2 * pad), VH = S * (1.5 * rows + 0.5 + 2 * padY);
  const ref = useRef<SVGSVGElement>(null), [sx, setSx] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !stretch) return;
    const fit = () => { const b = el.getBoundingClientRect(); if (b.width && b.height) setSx(Math.min(2.4, Math.max(0.6, b.width / b.height / (VW / VH)))); };
    fit(); const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect();
  }, [stretch, VW, VH]);
  const ink = useInk();
  const teamOf = (d: Dir): Team | undefined => v.teams.find((t) => v.dirs[t] === d);
  const steal = v.phase === 'picking' && v.blocked.includes(v.turn);
  return (
    <svg ref={ref} className={`board${onPick ? ' can-pick' : ''}${crown ? ' crownboard' : ''}`} viewBox={`${-W * pad * sx} ${-S * padY} ${VW * sx} ${VH}`} role="group" aria-label="لوحة الحروف">
      <defs>
        <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.9" fill="#fff" opacity=".28" /></pattern>
        <pattern id="lines" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="11" fill="#fff" opacity=".22" /></pattern>
        <pattern id="rings" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="4.2" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".3" /></pattern>
        <pattern id="bars" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="3.4" fill="#fff" opacity=".24" /></pattern>
        <radialGradient id="lamp" cy=".4"><stop offset="0" stopColor="#fffdf3" /><stop offset="1" stopColor="#ffeab8" /></radialGradient>
      </defs>
      {def.ring.map((p) => { const t = p.dir && teamOf(p.dir); return <polygon key={`${p.x},${p.r}`} points={hex(p, sx)} className={`edge ${t ? `t${t}` : 'none'}`} />; })}
      {v.cells.map((c, i) => {
        const p = def.cells[i]!, { x, y } = center(p), step = v.path?.indexOf(i) ?? -1;
        if (i === def.crown) return (
          <g key={i} className={`cell crown${c.owner ? ` t${c.owner} win` : ''}`} style={{ '--d': `${step * 0.18}s` } as CSSProperties}>
            <polygon className="body" points={hex(p, sx, 0.95)} />
            <path transform={`translate(${x * sx} ${y})`} d="M-27 17 -33-15-15-3 0-25 15-3 33-15 27 17zM-27 22h54v8h-54z" /></g>
        );
        const pick = onPick && !c.dead && (!c.owner || (steal && c.owner !== v.turn)) ? () => onPick(i) : undefined;
        const label = c.letter ?? `رقم ${c.num}`;
        const cls = ['cell', c.owner && `owned t${c.owner}`, i === v.cur && !v.path && 'cur', c.owner && pick && 'prey', c.golden && 'gold', c.dead && 'dead', i === v.cur && v.decisive.length && 'decisive', step >= 0 && 'win'].filter(Boolean).join(' ');
        return (
          <g key={i} className={cls} style={{ '--d': `${step * 0.18}s` } as CSSProperties} onClick={pick} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined}
            aria-label={pick ? `اختر ${label}` : undefined} onKeyDown={pick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } } : undefined}>
            <polygon className="body" points={hex(p, sx, 0.95)} />
            {c.owner && <polygon className="tex" points={hex(p, sx, 0.95)} fill={`url(#${TEX[c.owner]})`} />}
            <text x={x * sx} y={y} dy={`${ink(String(c.letter ?? c.num)).toFixed(3)}em`} className={c.letter ? '' : 'num'} style={sx < 0.9 ? { fontSize: (c.letter ? 47 : 38) * sx * 1.1 } : undefined}>{c.letter ?? c.num}</text>
          </g>
        );
      })}
    </svg>
  );
}
