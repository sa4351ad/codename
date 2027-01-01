import { TEAMS, type Team } from './board';

/** ألوان الفرق: نص أبيض مقروء فوقها، وبعيدة عن الذهبي (الجوائز) والأزرق (الخلايا المرقمة) */
export const COLORS = {
  green: { name: 'الأخضر', hex: '#0f8150' }, red: { name: 'الأحمر', hex: '#d23b3b' }, purple: { name: 'البنفسجي', hex: '#7d3fc4' }, orange: { name: 'البرتقالي', hex: '#c95f08' },
  pink: { name: 'الوردي', hex: '#d63384' }, teal: { name: 'الفيروزي', hex: '#0a8291' }, brown: { name: 'البني', hex: '#865329' }, black: { name: 'الأسود', hex: '#23262f' },
} as const;
export type Color = keyof typeof COLORS;
export const COLOR_IDS = Object.keys(COLORS) as [Color, ...Color[]];
export interface Style { colors: Record<Team, Color>; names: Record<Team, string> }
export const defaultStyle = (): Style => ({ colors: { A: 'green', B: 'red', C: 'purple', D: 'orange' }, names: { A: 'الأخضر', B: 'الأحمر', C: 'البنفسجي', D: 'البرتقالي' } });

/** يغيّر لون فريق. إن كان اللون لفريق آخر تبادلاه، والاسم الافتراضي يتبع لونه */
export function recolor(s: Style, team: Team, color: Color): Style {
  const colors = { ...s.colors }, names = { ...s.names }, old = colors[team], holder = TEAMS.find((t) => t !== team && colors[t] === color);
  const set = (t: Team, c: Color) => { if (names[t] === COLORS[colors[t]].name) names[t] = COLORS[c].name; colors[t] = c; };
  if (holder) set(holder, old);
  set(team, color);
  return { colors, names };
}
