export const MIN_SIZE = 3, MAX_SIZE = 10;
export const sizeOf = (cells: readonly unknown[]) => Math.round(Math.sqrt(cells.length));
export type Team = 'A' | 'B';
/** v: من الأعلى إلى الأسفل، h: من اليمين إلى اليسار */
export type Dir = 'v' | 'h';
export type Owner = Team | null;

export const other = (t: Team): Team => (t === 'A' ? 'B' : 'A');

export function neighbors(i: number, N: number): number[] {
  const r = Math.floor(i / N), c = i % N, d = r % 2 === 0 ? -1 : 0;
  return ([[r, c - 1], [r, c + 1], [r - 1, c + d], [r - 1, c + d + 1], [r + 1, c + d], [r + 1, c + d + 1]] as const)
    .filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N)
    .map(([a, b]) => a * N + b);
}

/** أقصر مسار فائز، أو null */
export function winningPath(owners: Owner[], team: Team, dir: Dir): number[] | null {
  const N = sizeOf(owners), prev = new Map<number, number>();
  const queue: number[] = [];
  for (let k = 0; k < N; k++) {
    const i = dir === 'v' ? k : k * N;
    if (owners[i] === team) { prev.set(i, -1); queue.push(i); }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    if ((dir === 'v' ? Math.floor(i / N) : i % N) === N - 1) {
      const path: number[] = [];
      for (let x = i; x !== -1; x = prev.get(x)!) path.unshift(x);
      return path;
    }
    for (const n of neighbors(i, N)) if (owners[n] === team && !prev.has(n)) { prev.set(n, i); queue.push(n); }
  }
  return null;
}

/** الفرق التي تفوز لو لوّنت هذه الخلية */
export function decisiveFor(owners: Owner[], i: number, dirs: Record<Team, Dir>): Team[] {
  if (owners[i]) return [];
  return (['A', 'B'] as Team[]).filter((t) => {
    const o = owners.slice(); o[i] = t;
    return winningPath(o, t, dirs[t]) !== null;
  });
}
