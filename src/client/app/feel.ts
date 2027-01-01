import { useEffect, useRef } from 'react';
import type { Team } from '../../core/board';
import { useCountdown, type View } from '../net';
import { play, setSound } from '../sound';
import { getPrefs, isApp, setRinging, vibe } from './native';

/** ما يحسّه اللاعب ويسمعه من جواله. في التطبيق فقط، فالموقع يترك الصوت لشاشة العرض */
export function useBellFeel(v: View | null, me: { id: string; team: Team } | undefined, press: () => void) {
  const run = useRef(press); run.current = press;
  const inside = !!me;
  useEffect(() => {
    if (!isApp || !inside) return;
    setSound(getPrefs().sound); setRinging(true);
    const f = () => run.current(); addEventListener('app:buzz', f);
    return () => { removeEventListener('app:buzz', f); setRinging(false); setSound(false); };
  }, [inside]);
  const was = useRef(''), phase = v?.phase;
  useEffect(() => {
    if (!isApp || !v || !me || !phase) return; const old = was.current; was.current = phase; if (!old || old === phase) return;
    const ours = v.answering === me.team;
    if (phase === 'buzz' && !v.out.includes(me.team)) { vibe(35); play('tick'); }
    else if (phase === 'first' && v.buzzedBy !== me.id) { vibe(ours ? [30, 60, 30] : 25); play(ours ? 'buzz' : 'tick'); }
    else if (phase === 'second') { vibe(ours ? [90, 60, 180] : 25); play(ours ? 'tense' : 'tick'); }
    else if (phase === 'reveal') play('wrong');
  // eslint-disable-next-line
  }, [phase]);
  // نتيجة الحكم
  const seen = useRef<number | null>(null), fx = v?.fx;
  useEffect(() => {
    if (!isApp || !fx) return; if (seen.current === null || !me) { seen.current = fx.n; return; } if (fx.n <= seen.current) return; seen.current = fx.n;
    const ours = fx.team === me.team;
    if (fx.kind === 'right') { if (ours) { vibe([40, 50, 40, 50, 120]); play(fx.gold ? 'gold' : 'right'); } else vibe(25); }
    else if (fx.kind === 'wrong') { if (ours) { vibe(320); play('wrong'); } }
    else if (fx.kind === 'round' || fx.kind === 'match') { vibe(ours ? [80, 60, 80, 60, 80, 60, 400] : 120); play(ours ? 'win' : 'wrong'); }
  // eslint-disable-next-line
  }, [fx?.n]);
  const sec = useCountdown(v)?.sec, mine = !!me && !!v && v.answering === me.team && (v.phase === 'first' || v.phase === 'second');
  useEffect(() => { if (isApp && mine && sec && sec <= 3) { vibe(20); play('tick'); } }, [sec, mine]);
}
