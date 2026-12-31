import { describe, expect, it } from 'vitest';
import { MAX_SIZE, MIN_SIZE, axesOf, makeBoard, winningPath, type Owner } from './board';
import { defaultStyle, recolor } from './colors';
import { Game, GRACE, PRESETS, type Settings } from './game';
import { LETTERS, firstLetter } from './letters';
import { QUESTIONS } from './questions';

const make = (o: Partial<Settings> = {}) => new Game({ ...PRESETS.family, numbered: 0, golden: 0, ...o }, QUESTIONS);

describe('الحروف والأسئلة', () => {
  it('firstLetter', () => {
    const t: [string, string][] = [['المدينة المنورة', 'م'], ['الهفوف', 'ه'], ['أرامكو', 'أ'], ['ألمانيا', 'أ'], ['الماس', 'أ'], ['آسيا', 'أ'], ['ابن سينا', 'أ'], ['عمّان', 'ع'], ['اللبؤة', 'ل']];
    t.forEach(([a, l]) => expect(firstLetter(a)).toBe(l));
  });
  it('ستة أسئلة لكل حرف بلا تكرار', () => {
    LETTERS.forEach((l) => expect(QUESTIONS.filter((q) => q.letter === l).length, l).toBeGreaterThanOrEqual(6));
    expect(new Set(QUESTIONS.map((q) => q.text)).size).toBe(QUESTIONS.length);
    expect(QUESTIONS.every((q) => LETTERS.includes(q.letter) && [1, 2, 3].includes(q.level))).toBe(true);
  });
});

const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);
describe('اللوحة', () => {
  it('الجوار متبادل', () => { for (const [t, z] of [...SIZES.map((x) => [2, x]), ...[3, 4].flatMap((t) => [1, 2, 3].map((x) => [t, x]))]) makeBoard(t!, z!).nb.forEach((ns, i, nb) => ns.forEach((n) => expect(nb[n]).toContain(i))); });
  it('كل الأحجام: لكل لوحة ممتلئة فائز واحد بالضبط', () => {
    for (const N of SIZES) for (let k = 0; k < 3000; k++) {
      const o: Owner[] = Array.from({ length: N * N }, () => (Math.random() < 0.5 ? 'A' : 'B'));
      expect(!!winningPath(makeBoard(2, N), o, 'A', 'v') !== !!winningPath(makeBoard(2, N), o, 'B', 'h')).toBe(true);
    }
  });
});

describe('سباق التاج', () => {
  it('تساوي الحواف: لكل فريق العدد نفسه في كل طرف، في كل الأحجام', () => {
    for (const [t, z] of [...SIZES.map((x) => [2, x]), ...[3, 4].flatMap((t) => [1, 2, 3].map((x) => [t, x]))]) {
      const b = makeBoard(t!, z!), ax = axesOf(t!), edge = ax.map((d) => b.ring.filter((p) => p.dir === d).length);
      expect(new Set(edge).size, `حافة ${t}:${z}`).toBe(1); expect(edge[0]! % 2).toBe(0);
      expect(new Set(ax.flatMap((d) => b.zones[d]!.map((x) => x.length))).size, `بداية ${t}:${z}`).toBe(1);
      if (t! > 2) { const far = ax.map((d) => { const dist = new Map([...b.zones[d]![0], ...b.zones[d]![1]].map((i) => [i, 1])), q = [...dist.keys()]; for (const i of q) for (const n of b.nb[i]!) if (!dist.has(n)) { dist.set(n, dist.get(i)! + 1); q.push(n); } return dist.get(b.crown!); }); expect(new Set(far).size, `بعد ${t}:${z}`).toBe(1); }
    }
  });
  it('شكل اللوحة: تاج في الوسط، وأضلاع متقابلة متساوية، وحافة لكل اتجاه', () => {
    expect([1, 2, 3].map((z) => [makeBoard(3, z).cells.length, makeBoard(4, z).cells.length])).toEqual([[19, 17], [37, 35], [61, 59]]);
    for (const t of [3, 4]) for (const z of [1, 2, 3]) { const b = makeBoard(t, z); expect(b.nb[b.crown!]!.length).toBe(6);
      for (const d of axesOf(t)) { expect(b.zones[d]![0].length).toBe(b.zones[d]![1].length); expect(b.ring.some((x) => x.dir === d)).toBe(true); } }
  });
  it('الخطأ يفتح الجرس لبقية الفرق، والأخير يجيب مباشرة', () => {
    const g = make({ teams: 4, size: 1 }); g.start(0); g.buzz('C', null, 0); g.judge(false, 0); expect(g.s.phase).toBe('buzz'); expect(() => g.buzz('C', null, 0)).toThrow();
    g.buzz('A', null, 0); g.judge(false, 0); g.buzz('D', null, 0); g.judge(false, 0); expect([g.s.phase, g.s.answering]).toEqual(['second', 'B']); g.judge(false, 0); expect(g.s.phase).toBe('reveal');
  });
  it('الخطف لمن انسدّ طريقه فقط', () => {
    const g = make({ teams: 3, size: 1 }); g.start(0); const b = g.board; g.s.phase = 'picking'; g.s.turn = 'A'; g.s.cells.forEach((c) => { c.owner = null; });
    b.nb[b.crown!]!.forEach((i, k) => { g.s.cells[i]!.owner = k % 2 ? 'B' : 'C'; }); expect(g.blocked).toContain('A'); expect(() => g.pick(b.crown!, 0)).toThrow();
    const i = b.nb[b.crown!]![0]!, was = g.s.cells[i]!.owner; g.pick(i, 0); g.buzz('A', null, 0); g.judge(true, 0); expect([g.s.cells[i]!.owner, g.s.fx.from]).toEqual(['A', was]);
    g.s.turn = 'A'; expect(g.blocked).not.toContain('A'); expect(() => g.pick(b.nb[b.crown!]![1]!, 0)).toThrow();
  });
  it('مباريات كاملة بثلاثة وأربعة فرق تنتهي دائمًا بفائز', () => {
    for (let k = 0; k < 120; k++) {
      const g = make({ teams: k % 2 ? 3 : 4, size: 1 + (k % 3), numbered: 9, golden: 3 }); g.start(0); let guard = 0;
      while (g.s.phase !== 'matchEnd') {
        if (++guard > 6000) throw new Error('حلقة'); const t = g.teams[Math.floor(Math.random() * g.teams.length)]!;
        if (g.s.phase === 'picking') { const steal = g.blocked.includes(g.s.turn), f = g.s.cells.map((c, i) => (i === g.board.crown || (c.owner && !(steal && c.owner !== g.s.turn)) ? -1 : i)).filter((i) => i >= 0); g.pick(f[Math.floor(Math.random() * f.length)]!, 0); }
        else if (g.s.phase === 'buzz') { if (!g.s.out.includes(t)) g.buzz(t, null, 0); } else if (g.s.phase === 'reveal') g.retry(0); else if (g.s.phase === 'roundWon') { const d = g.s.dirs.A; g.nextRound(0); expect(g.s.dirs.A).not.toBe(d); } else g.judge(Math.random() < 0.7, 0);
      }
      expect(g.s.winner).not.toBeNull(); expect(g.s.path!.at(-1)).toBe(g.board.crown); g.startSpot(0); expect(g.board.cells.length).toBe(16);
    }
  });
});

it('الألوان: تبادل عند التكرار، والاسم الافتراضي يتبع اللون، والاسم المخصص يبقى', () => {
  let s = recolor(defaultStyle(), 'A', 'red'); expect([s.colors.A, s.colors.B, s.names.A, s.names.B]).toEqual(['red', 'green', 'الأحمر', 'الأخضر']);
  s = recolor({ ...s, names: { ...s.names, A: 'الصقور' } }, 'A', 'teal'); expect([s.names.A, s.colors.A]).toEqual(['الصقور', 'teal']); expect(new Set(Object.values(s.colors)).size).toBe(4);
});

it('حق اختيار الحرف التالي', () => {
  const P = (id: string, team: 'A' | 'B') => ({ id, name: id, team, online: true, points: 0, correct: 0, buzzes: 0 });
  const go = (picker: 'answerer' | 'team' | 'host') => { const g = make({ picker }); g.players = [P('a1', 'A'), P('a2', 'A'), P('b1', 'B')]; g.start(0); g.buzz('A', 'a1', 0); g.judge(true, 0); return g; };
  const free = (g: Game) => g.s.cells.findIndex((c) => !c.owner);
  let g = go('answerer'); expect(() => g.pick(free(g), 0, 'A', 'a2')).toThrow(); expect(() => g.pick(free(g), 0, 'B', 'b1')).toThrow(); g.pick(free(g), 0, 'A', 'a1'); expect(g.s.phase).toBe('buzz');
  g = go('answerer'); g.players[0]!.online = false; g.pick(free(g), 0, 'A', 'a2'); expect(g.s.phase).toBe('buzz');
  g = go('team'); g.pick(free(g), 0, 'A', 'a2'); expect(g.s.phase).toBe('buzz');
  g = go('host'); expect(() => g.pick(free(g), 0, 'A', 'a1')).toThrow(); g.pick(free(g), 0); expect(g.s.phase).toBe('buzz');
});

describe('سير اللعب', () => {
  it('الخطأ ينقل الفرصة ثم يكشف الإجابة ويبقى الدور', () => {
    const g = make(); g.start(0); const turn = g.s.turn, cur = g.s.cur;
    g.buzz('B', null, 0); expect(() => g.buzz('A', null, 0)).toThrow();
    g.judge(false, 0); expect([g.s.phase, g.s.answering]).toEqual(['second', 'A']);
    g.judge(false, 0); expect(g.s.phase).toBe('reveal');
    const letter = g.s.cells[cur!]!.letter; g.retry(0);
    expect([g.s.cur, g.s.turn, g.s.cells[cur!]!.letter]).toEqual([cur, turn, letter]);
  });
  it('المؤقت والمهلة', () => {
    const g = make(); g.start(0); g.openBuzz(0);
    expect(g.tick(19_999)).toBe(false); expect(g.tick(20_000)).toBe(true); expect(g.s.phase).toBe('reveal');
    g.retry(0); g.buzz('A', null, 0);
    expect(g.tick(15_000)).toBe(false); expect(g.tick(15_000 + GRACE)).toBe(true); expect(g.s.phase).toBe('second');
  });
  it('الإيقاف يحفظ الوقت المتبقي', () => {
    const g = make(); g.start(0); g.buzz('A', null, 0); g.pause(5000); expect(g.tick(99_999)).toBe(false);
    expect(() => g.judge(true, 0)).toThrow(); g.resume(100_000); expect(g.s.deadline).toBe(110_000);
  });
  it('الخلية المرقمة يتغير حرفها والذهبية تفقد جائزتها بعد الإخفاق', () => {
    const g = make({ numbered: 9, golden: 3 }); g.start(0); g.s.phase = 'picking';
    const i = g.s.cells.findIndex((c, k) => c.num !== null && k !== g.s.cur); g.s.cells[i]!.golden = true;
    g.pick(i, 0); const l = g.s.cells[i]!.letter; g.buzz('A', null, 0); g.judge(false, 0); g.judge(false, 0); g.retry(0);
    expect(g.s.cells[i]!.letter).not.toBe(l); expect(g.s.cells[i]!.golden).toBe(false);
  });
  it('لا تسريب للاعبين', () => {
    const g = make({ numbered: 9, golden: 3, showQuestion: false }); g.start(0); const v = g.view(false, 0);
    expect(v.question!.answer).toBeNull(); expect(v.question!.text).toBeNull();
    v.cells.forEach((c, i) => { if (i !== v.cur) { expect(c.golden).toBe(false); if (c.num) expect(c.letter).toBeNull(); } });
    expect(JSON.stringify(v)).not.toContain(g.s.q!.answer); const qs = g.view(false, 0, true).question!; expect(qs.text).toBe(g.s.q!.text); expect(qs.answer).toBeNull(); expect(g.view(true, 0).question!.answer).toBe(g.s.q!.answer);
  });
  it('إنهاء الجولة واللعب يدويًا', () => {
    const g = make(); g.start(0); g.buzz('A', null, 0); g.pause(0); g.endRound();
    expect([g.s.phase, g.s.winner, g.paused, g.dueAt]).toEqual(['roundWon', null, null, null]); expect(() => g.endRound()).toThrow();
    g.nextRound(0); expect(g.s.round).toBe(2); g.s.wins.B = 1; g.endMatch(); expect([g.s.phase, g.s.winner]).toEqual(['matchEnd', 'B']);
    g.undo(); expect(g.s.phase).toBe('buzz'); g.s.wins.B = 0; g.endMatch(); expect(g.s.winner).toBeNull(); g.start(0); expect(g.s.round).toBe(1);
  });
  it('دائرة الضوء: فوز، وانسداد الطريق، وانتهاء الوقت', () => {
    const at = () => { const g = make(); g.start(0); g.s.wins.B = 1; g.endMatch(); g.startSpot(0); return g; };
    let g = at(); expect(g.s.cells.length).toBe(16); expect(() => g.endRound()).toThrow();
    for (let c = 0; c < 4; c++) { g.pick(c, 0); expect(g.view(false, 0).question!.answer).toBeNull(); g.judge(true, 0); } expect([g.s.phase, g.s.fx.kind, g.s.points.B]).toEqual(['spotEnd', 'spotWin', 100]);
    g = at(); for (let r = 0; r < 4 && g.s.phase === 'spot'; r++) { g.pick(r * 4 + 1, 0); g.judge(false, 0); if (g.s.phase === 'spot') { g.pick(r * 4 + 2, 0); g.judge(false, 0); } }
    expect([g.s.phase, g.s.fx.kind]).toEqual(['spotEnd', 'spotLose']); expect(g.view(false, 0).missed.length).toBeGreaterThan(3);
    g = at(); g.pick(0, 0); g.judge(true, 0); g.undo(); expect(g.s.deadline).toBe(60_000); expect(g.tick(60_000)).toBe(true); expect(g.s.phase).toBe('spotEnd'); g.start(0); expect(g.s.phase).toBe('buzz');
  });
  it('مباراة كاملة: تبديل الاتجاه والفوز والتراجع عن حكم أنهى الجولة', () => {
    for (let k = 0; k < 160; k++) {
      const g = make({ numbered: 9, golden: 3, size: SIZES[k % SIZES.length]! }); g.start(0); let guard = 0;
      while (g.s.phase !== 'matchEnd') {
        if (++guard > 3000) throw new Error('حلقة');
        if (g.s.phase === 'picking') { const f = g.s.cells.map((c, i) => (c.owner ? -1 : i)).filter((i) => i >= 0); g.pick(f[Math.floor(Math.random() * f.length)]!, 0); }
        else if (g.s.phase === 'buzz') g.buzz(Math.random() < 0.5 ? 'A' : 'B', null, 0);
        else if (g.s.phase === 'first' || g.s.phase === 'second') g.judge(Math.random() < 0.6, 0);
        else if (g.s.phase === 'reveal') g.retry(0);
        else if (g.s.phase === 'roundWon') {
          const w = g.s.winner!, n = g.s.wins[w]; g.undo(); expect(g.s.wins[w]).toBe(n - 1); expect(g.s.phase).toMatch(/first|second/); g.judge(true, 0);
          const d = g.s.dirs.A; g.nextRound(0); expect(g.s.dirs.A).not.toBe(d);
        }
      }
      expect(Math.max(g.s.wins.A, g.s.wins.B)).toBe(2);
    }
  });
});
