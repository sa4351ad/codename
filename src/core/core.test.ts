import { describe, expect, it } from 'vitest';
import { N, neighbors, winningPath, type Owner } from './board';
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

describe('اللوحة', () => {
  it('الجوار متبادل', () => { for (let i = 0; i < N * N; i++) for (const n of neighbors(i)) expect(neighbors(n)).toContain(i); });
  it('10000 لوحة ممتلئة لكل منها فائز واحد', () => {
    for (let k = 0; k < 10000; k++) {
      const o: Owner[] = Array.from({ length: 25 }, () => (Math.random() < 0.5 ? 'A' : 'B'));
      expect(!!winningPath(o, 'A', 'v') !== !!winningPath(o, 'B', 'h')).toBe(true);
    }
  });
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
    expect(JSON.stringify(v)).not.toContain(g.s.q!.answer); expect(g.view(true, 0).question!.answer).toBe(g.s.q!.answer);
  });
  it('مباراة كاملة: تبديل الاتجاه والفوز والتراجع عن حكم أنهى الجولة', () => {
    for (let k = 0; k < 300; k++) {
      const g = make({ numbered: 9, golden: 3 }); g.start(0); let guard = 0;
      while (g.s.phase !== 'matchEnd') {
        if (++guard > 500) throw new Error('حلقة');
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
