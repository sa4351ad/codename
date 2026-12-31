/**
 * شكلان للعب:
 * - path  (فريقان): لوحة n×n، كل فريق يصل ضلعين متقابلين.
 * - crown (3 أو 4 فرق): لوحة سداسية أو مثمّنة، لكل فريق ضلعان متقابلان، ويفوز من يصل من أيٍّ منهما إلى التاج في الوسط.
 * سبب التاج: وصل ضلعين متقابلين مع 3 فرق فأكثر ينسدّ في 75–99% من الجولات المحاكاة.
 */
export type Team = 'A' | 'B' | 'C' | 'D';
export const TEAMS: Team[] = ['A', 'B', 'C', 'D'];
/** v: أعلى/أسفل، h: يمين/يسار، d1: أعلى اليمين/أسفل اليسار، d2: أعلى اليسار/أسفل اليمين */
export type Dir = 'v' | 'h' | 'd1' | 'd2';
export type Owner = Team | null;
export const MIN_SIZE = 3, MAX_SIZE = 10;

/** x بأنصاف الخلايا: الجار في الصف نفسه ±2، وفي الصف المجاور ±1 */
export interface Pos { x: number; r: number }
export interface BoardDef { crown: number | null; cells: Pos[]; nb: number[][]; zones: Partial<Record<Dir, [number[], number[]]>>; ring: (Pos & { dir: Dir })[] }

/** أطوال الصفوف وعمق الزاوية المقصوصة لكل حجم (1 صغيرة، 2 متوسطة، 3 كبيرة)، اختيرت بالمحاكاة لتتقارب فرص الفرق */
const CROWN: Record<number, Record<number, { rows: number; top: number; cut: number }>> = {
  3: { 1: { rows: 5, top: 3, cut: 2 }, 2: { rows: 7, top: 4, cut: 3 }, 3: { rows: 9, top: 5, cut: 4 } },
  4: { 1: { rows: 5, top: 3, cut: 2 }, 2: { rows: 7, top: 4, cut: 2 }, 3: { rows: 9, top: 5, cut: 3 } },
};
export const axesOf = (teams: number): Dir[] => (teams === 2 ? ['v', 'h'] : teams === 3 ? ['v', 'd1', 'd2'] : ['v', 'h', 'd1', 'd2']);

const link = (cells: Pos[]) => {
  const at = new Map(cells.map((p, i) => [`${p.x},${p.r}`, i]));
  return cells.map((p) => around(p).map((q) => at.get(`${q.x},${q.r}`)).filter((i) => i !== undefined));
};
const around = ({ x, r }: Pos): Pos[] => [[2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dr]) => ({ x: x + dx!, r: r + dr! }));

function pathBoard(n: number): BoardDef {
  const k = [...Array(n).keys()], cells = k.flatMap((r) => k.map((c) => ({ x: 2 * c + (r % 2), r })));
  const a = [-1, ...k, n];
  return {
    crown: null, cells, nb: link(cells),
    zones: { v: [k, k.map((c) => (n - 1) * n + c)], h: [k.map((r) => r * n + n - 1), k.map((r) => r * n)] },
    ring: a.flatMap((r) => a.filter((c) => r < 0 || r >= n || c < 0 || c >= n).map((c) => ({ x: 2 * c + (r & 1), r, dir: (r < 0 || r >= n ? 'v' : 'h') as Dir }))),
  };
}
function crownBoard(teams: number, size: number): BoardDef {
  const { rows, top, cut } = CROWN[teams]![size]!, last = rows - 1, wide = top + cut;
  const len = (r: number) => { const q = Math.min(r, last - r); return q <= cut ? top + q : wide - ((q - cut) % 2); };
  const cells: Pos[] = [], L: number[] = [], R: number[] = [];
  for (let r = 0; r < rows; r++) { L.push(cells.length); for (let i = 0; i < len(r); i++) cells.push({ x: wide - len(r) + 2 * i, r }); R.push(cells.length - 1); }
  const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i), up = span(0, cut), down = span(last - cut, last), mid = span(cut, last - cut);
  const zones: BoardDef['zones'] = { v: [span(L[0]!, R[0]!), span(L[last]!, R[last]!)], d1: [up.map((r) => R[r]!), down.map((r) => L[r]!)], d2: [up.map((r) => L[r]!), down.map((r) => R[r]!)] };
  if (teams === 4) zones.h = [mid.map((r) => R[r]!), mid.map((r) => L[r]!)];
  const inside = new Set(cells.map((p) => `${p.x},${p.r}`)), seen = new Set<string>(), ring: BoardDef['ring'] = [];
  for (const p of cells) for (const q of around(p)) {
    const key = `${q.x},${q.r}`; if (inside.has(key) || seen.has(key)) continue; seen.add(key);
    const right = q.x > wide - 1; let dir: Dir;
    if (q.r < 0 || q.r > last) dir = 'v';
    else if (teams === 4 && q.r >= cut && q.r <= last - cut) dir = 'h';
    else if (q.r === last - q.r) dir = 'd1';
    else dir = q.r < last - q.r === right ? 'd1' : 'd2';
    ring.push({ ...q, dir });
  }
  return { crown: (cells.length - 1) / 2, cells, nb: link(cells), zones, ring };
}
const cache = new Map<string, BoardDef>();
export function makeBoard(teams: number, size: number): BoardDef {
  const key = `${teams}:${size}`; let b = cache.get(key);
  if (!b) cache.set(key, (b = teams === 2 ? pathBoard(size) : crownBoard(teams, size)));
  return b;
}

function search(b: BoardDef, team: Team, dir: Dir, open: (i: number) => boolean): number[] | null {
  const zone = b.zones[dir]; if (!zone) return null;
  const goal = new Set(b.crown === null ? zone[1] : b.nb[b.crown]), prev = new Map<number, number>(), queue: number[] = [];
  for (const i of b.crown === null ? zone[0] : [...zone[0], ...zone[1]]) if (i !== b.crown && open(i) && !prev.has(i)) { prev.set(i, -1); queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    if (goal.has(i)) { const path: number[] = b.crown === null ? [] : [b.crown]; for (let x = i; x !== -1; x = prev.get(x)!) path.unshift(x); return path; }
    for (const n of b.nb[i]!) if (n !== b.crown && open(n) && !prev.has(n)) { prev.set(n, i); queue.push(n); }
  }
  return null;
}
/** أقصر مسار فائز، أو null */
export const winningPath = (b: BoardDef, owners: Owner[], team: Team, dir: Dir) => search(b, team, dir, (i) => owners[i] === team);
/** هل بقي للفريق طريق ممكن عبر خلاياه والخلايا الحرة؟ */
export const canReach = (b: BoardDef, owners: Owner[], team: Team, dir: Dir, dead?: (i: number) => boolean) => search(b, team, dir, (i) => (owners[i] === team || !owners[i]) && !dead?.(i)) !== null;
/** الفرق التي تفوز لو أخذت هذه الخلية */
export const decisiveFor = (b: BoardDef, owners: Owner[], i: number, teams: Team[], dirs: Record<Team, Dir | null>): Team[] =>
  teams.filter((t) => { const d = dirs[t]; if (!d || owners[i] === t) return false; const o = owners.slice(); o[i] = t; return winningPath(b, o, t, d) !== null; });
