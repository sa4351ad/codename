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
export interface BoardDef { crown: number | null; cells: Pos[]; nb: number[][]; zones: Partial<Record<Dir, [number[], number[]]>>; ring: (Pos & { dir: Dir | null })[] }

/**
 * لكل حجم (1 صغيرة، 2 متوسطة، 3 كبيرة): أطوال الصفوف، وعدد خلايا كل طرف، وبداية كل طرف على نصف الحافة.
 * القاعدة: لكل فريق العدد نفسه من خلايا الحافة في كل طرف، والعدد نفسه من خلايا البداية، والبعد نفسه عن التاج.
 * ما يزيد من خلايا الحافة يبقى محايدًا. اختيرت الأشكال بالبحث والمحاكاة.
 */
const CROWN: Record<number, Record<number, { rows: number[]; side: number; arcs: number[] }>> = {
  3: { 1: { rows: [3, 4, 5, 4, 3], side: 3, arcs: [0, 3, 6] }, 2: { rows: [4, 5, 6, 7, 6, 5, 4], side: 4, arcs: [0, 4, 8] }, 3: { rows: [5, 6, 7, 8, 9, 8, 7, 6, 5], side: 5, arcs: [0, 5, 10] } },
  4: { 1: { rows: [3, 4, 3, 4, 3], side: 2, arcs: [0, 2, 4, 6] }, 2: { rows: [4, 5, 6, 5, 6, 5, 4], side: 2, arcs: [0, 3, 6, 9] }, 3: { rows: [5, 6, 7, 8, 7, 8, 7, 6, 5], side: 3, arcs: [0, 3, 8, 11] } },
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
    ring: a.flatMap((r) => a.filter((c) => r < 0 || r >= n || c < 0 || c >= n).map((c) => ({ x: 2 * c + (r & 1), r, dir: r >= 0 && r < n ? 'h' : c >= 0 && c < n ? 'v' : null }) as Pos & { dir: Dir | null })), // الأركان محايدة، فلكل فريق n خلية في كل طرف
  };
}
function crownBoard(teams: number, size: number): BoardDef {
  const { rows, side, arcs } = CROWN[teams]![size]!, wide = Math.max(...rows), cells = rows.flatMap((len, r) => Array.from({ length: len }, (_, i) => ({ x: wide - len + 2 * i, r })));
  const at = new Map(cells.map((p, i) => [`${p.x},${p.r}`, i])), seen = new Map<string, Pos>();
  for (const p of cells) for (const q of around(p)) { const k = `${q.x},${q.r}`; if (!at.has(k)) seen.set(k, q); }
  // الحافة مرتبة مع عقارب الساعة، تبدأ بعد منتصف اليسار مباشرة وتنتهي به
  const angle = (p: Pos) => Math.atan2((p.r - (rows.length - 1) / 2) * 1.5, ((p.x - (wide - 1)) * Math.sqrt(3)) / 2);
  const ring: BoardDef['ring'] = [...seen.values()].sort((a, b) => angle(a) - angle(b)).map((p) => ({ ...p, dir: null })), half = ring.length / 2;
  const order: Dir[] = teams === 3 ? ['d2', 'v', 'd1'] : ['h', 'd2', 'v', 'd1'], zones: BoardDef['zones'] = {};
  order.forEach((dir, k) => { zones[dir] = [0, half].map((end) => {
    const start = new Set<number>();
    for (let i = 0; i < side; i++) { const p = ring[(arcs[k]! + i + end) % ring.length]!; p.dir = dir; for (const q of around(p)) { const c = at.get(`${q.x},${q.r}`); if (c !== undefined) start.add(c); } }
    return [...start];
  }) as [number[], number[]]; });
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
