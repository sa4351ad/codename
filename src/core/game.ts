import { N, decisiveFor, other, winningPath, type Dir, type Owner, type Team } from './board';
import { LETTERS } from './letters';
import type { Audience, Question } from './questions';

export type Mode = 'family' | 'friends' | 'school';
export interface Settings {
  mode: Mode; bestOf: 1 | 3 | 5 | 7; firstSec: number; secondSec: number;
  audience: Audience | 'mixed'; level: 'easy' | 'medium' | 'hard' | 'mixed';
  numbered: number; golden: number;
  /** السماح بضغط الجرس أثناء قراءة السؤال */
  interrupt: boolean; showQuestion: boolean;
}
export const PRESETS: Record<Mode, Settings> = {
  family: { mode: 'family', bestOf: 3, firstSec: 15, secondSec: 15, audience: 'mixed', level: 'mixed', numbered: 5, golden: 2, interrupt: true, showQuestion: true },
  friends: { mode: 'friends', bestOf: 5, firstSec: 10, secondSec: 10, audience: 'adults', level: 'mixed', numbered: 9, golden: 3, interrupt: true, showQuestion: false },
  school: { mode: 'school', bestOf: 1, firstSec: 20, secondSec: 20, audience: 'kids', level: 'mixed', numbered: 0, golden: 1, interrupt: false, showQuestion: true },
};

export type Phase = 'lobby' | 'picking' | 'reading' | 'buzz' | 'first' | 'second' | 'reveal' | 'roundWon' | 'matchEnd';
export interface Player { id: string; name: string; team: Team; online: boolean; points: number; correct: number; buzzes: number }
interface Cell { letter: string; num: number | null; hidden: boolean; golden: boolean; owner: Owner }

interface State {
  phase: Phase; round: number; dirs: Record<Team, Dir>; wins: Record<Team, number>; points: Record<Team, number>;
  cells: Cell[]; turn: Team; cur: number | null; q: Question | null;
  answering: Team | null; buzzedBy: string | null; deadline: number | null;
  path: number[] | null; winner: Team | null; last: { ok: boolean; team: Team; answer: string } | null;
}

export const BUZZ_WINDOW = 20_000;
/** مهلة بعد بلوغ الصفر كي لا يُظلم من أجاب في اللحظة الأخيرة */
export const GRACE = 1_500;

export class GameError extends Error {}
function need(ok: unknown, msg: string): asserts ok { if (!ok) throw new GameError(msg); }

export class Game {
  s: State;
  players: Player[] = [];
  paused: { remaining: number | null } | null = null;
  teamNames: Record<Team, string> = { A: 'الأخضر', B: 'الأحمر' };
  private undoStack: { s: State; stats: Pick<Player, 'id' | 'points' | 'correct' | 'buzzes'>[] }[] = [];
  private used = new Set<string>();

  constructor(public settings: Settings, private bank: Question[], private rnd: () => number = Math.random) {
    this.s = this.fresh();
  }

  private fresh(): State {
    return { phase: 'lobby', round: 0, dirs: { A: 'v', B: 'h' }, wins: { A: 0, B: 0 }, points: { A: 0, B: 0 }, cells: [], turn: 'A', cur: null, q: null, answering: null, buzzedBy: null, deadline: null, path: null, winner: null, last: null };
  }

  private shuffle<T>(a: T[]): T[] {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [x[i], x[j]] = [x[j]!, x[i]!]; }
    return x;
  }
  get owners(): Owner[] { return this.s.cells.map((c) => c.owner); }
  get canUndo() { return this.undoStack.length > 0; }
  get winsNeeded() { return Math.ceil(this.settings.bestOf / 2); }

  // ---------- الجولات ----------
  start(now: number) {
    need(this.s.phase === 'lobby' || this.s.phase === 'matchEnd', 'المباراة جارية');
    this.s = this.fresh();
    this.players.forEach((p) => { p.points = p.correct = p.buzzes = 0; });
    this.newRound(now);
  }
  nextRound(now: number) { need(this.s.phase === 'roundWon', 'لم تنتهِ الجولة'); this.newRound(now); }

  private newRound(now: number) {
    const s = this.s;
    s.round++;
    // الاتجاه العمودي أسهل قليلًا على لوحة 5×5، فيتبدل كل جولة
    s.dirs = s.round % 2 === 1 ? { A: 'v', B: 'h' } : { A: 'h', B: 'v' };
    const idx = this.shuffle([...Array(N * N).keys()]);
    const numbered = idx.slice(0, this.settings.numbered).sort((a, b) => a - b);
    const golden = new Set(this.shuffle(idx).slice(0, this.settings.golden));
    const letters = this.shuffle(LETTERS);
    let k = 0;
    s.cells = [...Array(N * N).keys()].map((i) => {
      const n = numbered.indexOf(i);
      return { letter: n < 0 ? letters[k++]! : '', num: n < 0 ? null : n + 1, hidden: n >= 0, golden: golden.has(i), owner: null };
    });
    Object.assign(s, { path: null, winner: null, last: null, answering: null, buzzedBy: null, deadline: null });
    this.undoStack = [];
    this.open(Math.floor(this.rnd() * N * N), now);
  }

  // ---------- السؤال ----------
  private draw(letter: string): Question {
    const { audience, level } = this.settings;
    const pool = this.bank.filter((q) => q.letter === letter);
    need(pool.length, `لا توجد أسئلة لحرف ${letter}`);
    let free = pool.filter((q) => !this.used.has(q.id));
    if (!free.length) { pool.forEach((q) => this.used.delete(q.id)); free = pool; }
    const lv = { easy: 1, medium: 2, hard: 3 } as const;
    const score = (q: Question) =>
      (audience === 'mixed' || q.audience === audience ? 2 : 0) + (level === 'mixed' || q.level === lv[level] ? 1 : 0);
    const best = Math.max(...free.map(score));
    const q = this.shuffle(free.filter((x) => score(x) === best))[0]!;
    this.used.add(q.id);
    return q;
  }

  private open(i: number, now: number) {
    const s = this.s, c = s.cells[i]!;
    if (c.num !== null) {
      const shown = new Set(s.cells.filter((x) => x.letter && x !== c).map((x) => x.letter));
      const pool = LETTERS.filter((l) => l !== c.letter);
      const fresh = pool.filter((l) => !shown.has(l));
      c.letter = this.shuffle(fresh.length ? fresh : pool)[0]!;
      c.hidden = false;
    }
    s.cur = i;
    this.ask(now);
  }
  private ask(_now: number) {
    const s = this.s;
    s.q = this.draw(s.cells[s.cur!]!.letter);
    s.answering = null; s.buzzedBy = null; s.deadline = null;
    s.phase = this.settings.interrupt ? 'buzz' : 'reading';
  }

  pick(i: number, now: number, team?: Team) {
    const s = this.s;
    this.running(); need(s.phase === 'picking', 'ليس وقت الاختيار');
    need(!team || team === s.turn, 'الدور للفريق الآخر');
    need(s.cells[i] && !s.cells[i].owner, 'الخلية محجوزة');
    this.snapshot(); s.last = null;
    this.open(i, now);
  }
  /** المقدم أنهى القراءة: يُفتح الجرس ويبدأ عدّ العشرين ثانية */
  openBuzz(now: number) {
    this.running();
    need(this.s.phase === 'reading' || (this.s.phase === 'buzz' && this.s.deadline === null), 'الجرس مفتوح');
    this.s.phase = 'buzz'; this.s.deadline = now + BUZZ_WINDOW;
  }
  buzz(team: Team, playerId: string | null, now: number) {
    const s = this.s;
    this.running(); need(s.phase === 'buzz', 'الجرس مغلق');
    this.snapshot();
    s.phase = 'first'; s.answering = team; s.buzzedBy = playerId; s.last = null;
    s.deadline = now + this.settings.firstSec * 1000;
    const p = this.players.find((x) => x.id === playerId); if (p) p.buzzes++;
  }
  judge(ok: boolean, now: number) {
    const s = this.s;
    this.running(); need((s.phase === 'first' || s.phase === 'second') && s.answering, 'لا توجد إجابة للحكم عليها');
    this.snapshot();
    const team = s.answering;
    if (!ok) {
      if (s.phase === 'first') {
        s.phase = 'second'; s.answering = other(team); s.buzzedBy = null;
        s.deadline = now + this.settings.secondSec * 1000;
      } else this.reveal();
      return;
    }
    const c = s.cells[s.cur!]!;
    c.owner = team;
    const pts = 10 + (c.golden ? 50 : 0);
    s.points[team] += pts;
    const p = this.players.find((x) => x.id === s.buzzedBy); if (p) { p.points += pts; p.correct++; }
    s.last = { ok: true, team, answer: s.q!.answer };
    s.turn = team; s.deadline = null; s.answering = null;
    s.path = winningPath(this.owners, team, s.dirs[team]);
    if (s.path) {
      s.winner = team; s.wins[team]++; s.points[team] += 30;
      s.phase = s.wins[team] >= this.winsNeeded ? 'matchEnd' : 'roundWon';
    } else { s.phase = 'picking'; s.cur = null; s.q = null; }
  }
  private reveal() {
    const s = this.s;
    s.phase = 'reveal'; s.answering = null; s.buzzedBy = null; s.deadline = null;
    s.cells[s.cur!]!.golden = false;
  }
  /** بعد كشف الإجابة: سؤال جديد على الخلية نفسها */
  retry(now: number) {
    this.running(); need(this.s.phase === 'reveal', 'لم تُكشف الإجابة'); this.snapshot(); this.open(this.s.cur!, now);
  }
  /** استبدال السؤال المعترَض عليه دون تغيير الدور أو الحرف */
  swap(now: number) {
    this.running(); need(['reading', 'buzz', 'first', 'second'].includes(this.s.phase), 'لا يوجد سؤال'); this.snapshot(); this.ask(now);
  }
  /** يُستدعى عند حلول الموعد، ويعيد true إن تغيرت الحالة */
  tick(now: number): boolean {
    const s = this.s;
    if (this.paused || s.deadline === null) return false;
    if (now < s.deadline + (s.phase === 'buzz' ? 0 : GRACE)) return false;
    if (s.phase === 'buzz') { this.snapshot(); this.reveal(); } else this.judge(false, now);
    return true;
  }
  get dueAt(): number | null {
    return this.paused || this.s.deadline === null ? null : this.s.deadline + (this.s.phase === 'buzz' ? 0 : GRACE);
  }

  // ---------- تراجع وإيقاف ----------
  private snapshot() {
    this.undoStack.push({ s: structuredClone(this.s), stats: this.players.map(({ id, points, correct, buzzes }) => ({ id, points, correct, buzzes })) });
    if (this.undoStack.length > 30) this.undoStack.shift();
  }
  undo() {
    const u = this.undoStack.pop(); need(u, 'لا يوجد ما يُتراجع عنه');
    this.s = u.s; this.s.deadline = null; // بلا مؤقت كي يحكم المقدم بهدوء
    u.stats.forEach((st) => { const p = this.players.find((x) => x.id === st.id); if (p) Object.assign(p, st); });
  }
  private running() { need(!this.paused, 'اللعبة متوقفة مؤقتًا'); }
  get active() { return !['lobby', 'matchEnd'].includes(this.s.phase); }
  pause(now: number) {
    if (this.paused || !this.active) return;
    this.paused = { remaining: this.s.deadline === null ? null : Math.max(0, this.s.deadline - now) };
  }
  resume(now: number) {
    if (!this.paused) return;
    if (this.paused.remaining !== null) this.s.deadline = now + this.paused.remaining;
    this.paused = null;
  }

  // ---------- ما يراه كل دور ----------
  view(isHost: boolean, now: number) {
    const s = this.s, live = ['reading', 'buzz', 'first', 'second', 'reveal'].includes(s.phase);
    const cur = live && s.cur !== null ? s.cells[s.cur]! : null;
    const done = ['reveal', 'roundWon', 'matchEnd'].includes(s.phase);
    const showText = isHost || done || (this.settings.showQuestion && s.phase !== 'reading');
    return {
      phase: s.phase, round: s.round, dirs: s.dirs, wins: s.wins, points: s.points, turn: s.turn, winsNeeded: this.winsNeeded,
      settings: this.settings, teamNames: this.teamNames, players: this.players, paused: !!this.paused,
      answering: s.answering, buzzedBy: s.buzzedBy, path: s.path, winner: s.winner, last: s.last,
      cells: s.cells.map((c, i) => ({ letter: c.hidden ? null : c.letter, num: c.num, owner: c.owner, golden: c.golden && (c.owner !== null || (live && i === s.cur)) })),
      cur: s.cur,
      decisive: s.cur !== null && live ? decisiveFor(this.owners, s.cur, s.dirs) : [],
      question: cur && s.q ? {
        letter: cur.letter, category: s.q.category,
        text: showText ? s.q.text : null,
        answer: isHost || done ? s.q.answer : null,
      } : null,
      remaining: this.paused ? this.paused.remaining : s.deadline === null ? null : Math.max(0, s.deadline - now),
      total: s.phase === 'buzz' ? BUZZ_WINDOW : s.phase === 'second' ? this.settings.secondSec * 1000 : this.settings.firstSec * 1000,
      canUndo: isHost && this.canUndo,
    };
  }
}
export type GameView = ReturnType<Game['view']>;
