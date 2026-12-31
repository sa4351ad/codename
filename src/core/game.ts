import { TEAMS, axesOf, canReach, decisiveFor, makeBoard, winningPath, type BoardDef, type Dir, type Owner, type Team } from './board';
import { defaultStyle, recolor, type Color } from './colors';
import { LETTERS } from './letters';
import type { Audience, Question } from './questions';

export type Mode = 'family' | 'friends' | 'school';
export interface Settings {
  mode: Mode; bestOf: 1 | 3 | 5 | 7; firstSec: number; secondSec: number;
  audience: Audience | 'mixed'; level: 'easy' | 'medium' | 'hard' | 'mixed';
  teams: 2 | 3 | 4;
  /** فريقان: عدد الصفوف والأعمدة (3–10). أكثر: 1 صغيرة، 2 متوسطة، 3 كبيرة */
  size: number; numbered: number; golden: number;
  /** السماح بضغط الجرس أثناء قراءة السؤال */
  interrupt: boolean; showQuestion: boolean;
  /** من يختار الحرف التالي من جواله. المقدم يستطيع الاختيار دائمًا */
  picker: 'answerer' | 'team' | 'host';
}
export const PRESETS: Record<Mode, Settings> = {
  family: { mode: 'family', bestOf: 3, firstSec: 15, secondSec: 15, audience: 'mixed', level: 'mixed', teams: 2, size: 5, numbered: 5, golden: 2, interrupt: true, showQuestion: true, picker: 'answerer' },
  friends: { mode: 'friends', bestOf: 5, firstSec: 10, secondSec: 10, audience: 'adults', level: 'mixed', teams: 2, size: 5, numbered: 9, golden: 3, interrupt: true, showQuestion: false, picker: 'answerer' },
  school: { mode: 'school', bestOf: 1, firstSec: 20, secondSec: 20, audience: 'kids', level: 'mixed', teams: 2, size: 5, numbered: 0, golden: 1, interrupt: false, showQuestion: true, picker: 'answerer' },
};

export type Phase = 'lobby' | 'picking' | 'reading' | 'buzz' | 'first' | 'second' | 'reveal' | 'roundWon' | 'matchEnd' | 'spot' | 'spotEnd';
export interface FxEvent { n: number; kind: 'none' | 'right' | 'wrong' | 'round' | 'match' | 'spotRight' | 'spotWrong' | 'spotWin' | 'spotLose'; team: Team | null; gold: boolean; streak: number; from: Team | null }
export interface Player { id: string; name: string; team: Team; online: boolean; points: number; correct: number; buzzes: number }
interface Cell { letter: string; num: number | null; hidden: boolean; golden: boolean; owner: Owner; dead?: boolean }

interface State {
  phase: Phase; round: number; dirs: Record<Team, Dir | null>; wins: Record<Team, number>; points: Record<Team, number>;
  cells: Cell[]; turn: Team; cur: number | null; q: Question | null;
  /** اللاعب الذي كسب حق الاختيار، أو null لكل الفريق */
  picker: string | null;
  /** فرق أخطأت في السؤال الحالي */
  out: Team[];
  answering: Team | null; buzzedBy: string | null; deadline: number | null;
  path: number[] | null; winner: Team | null; last: { ok: boolean; team: Team; answer: string } | null;
  fx: FxEvent; streak: { team: Team; n: number } | null; missed: { text: string; answer: string }[];
}

export const BUZZ_WINDOW = 20_000, SPOT_TIME = 60_000;
/** مهلة بعد بلوغ الصفر كي لا يُظلم من أجاب في اللحظة الأخيرة */
export const GRACE = 1_500;

export class GameError extends Error {}
function need(ok: unknown, msg: string): asserts ok { if (!ok) throw new GameError(msg); }

export class Game {
  s: State;
  players: Player[] = [];
  paused: { remaining: number | null } | null = null;
  private used = new Set<string>();
  private fxn = 0;
  teamNames: Record<Team, string> = defaultStyle().names;
  teamColors: Record<Team, Color> = defaultStyle().colors;
  private undoStack: { s: State; stats: Pick<Player, 'id' | 'points' | 'correct' | 'buzzes'>[] }[] = [];

  constructor(public settings: Settings, private bank: Question[], private rnd: () => number = Math.random) {
    this.s = this.fresh();
  }

  private fresh(): State {
    return { phase: 'lobby', round: 0, dirs: this.axes(1), wins: { A: 0, B: 0, C: 0, D: 0 }, points: { A: 0, B: 0, C: 0, D: 0 }, cells: [], turn: 'A', cur: null, q: null, picker: null, out: [], answering: null, buzzedBy: null, deadline: null, path: null, winner: null, last: null, fx: { n: this.fxn ?? 0, kind: 'none', team: null, gold: false, streak: 0, from: null }, streak: null, missed: [] };
  }

  private emit(kind: FxEvent['kind'], team: Team | null, gold = false, from: Team | null = null) { this.s.fx = { n: ++this.fxn, kind, team, gold, streak: this.s.streak?.n ?? 0, from }; }

  private shuffle<T>(a: T[]): T[] {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [x[i], x[j]] = [x[j]!, x[i]!]; }
    return x;
  }
  setColor(team: Team, color: Color) {
    need(!this.active, 'غيّر الألوان قبل بدء المباراة');
    const s = recolor({ colors: this.teamColors, names: this.teamNames }, team, color); this.teamColors = s.colors; this.teamNames = s.names;
  }
  get teams(): Team[] { return TEAMS.slice(0, this.settings.teams); }
  private get inSpot() { return this.s.phase === 'spot' || this.s.phase === 'spotEnd'; }
  get boardSpec() { return this.inSpot ? { teams: 2, size: 4 } : { teams: this.settings.teams as number, size: this.settings.size }; }
  get board(): BoardDef { const b = this.boardSpec; return makeBoard(b.teams, b.size); }
  /** الاتجاهات تدور بين الفرق كل جولة كي تتساوى الفرص */
  private axes(round: number): Record<Team, Dir | null> {
    const ax = axesOf(this.settings.teams), n = this.settings.teams, at = (i: number) => (i < n ? ax[(i + round - 1) % n]! : null);
    return { A: at(0), B: at(1), C: at(2), D: at(3) };
  }
  /** فرق انسدّ طريقها (في لوحة التاج فقط) */
  get blocked(): Team[] { return this.settings.teams === 2 || this.inSpot || !this.s.cells.length ? [] : this.teams.filter((t) => !canReach(this.board, this.owners, t, this.s.dirs[t]!)); }
  get owners(): Owner[] { return this.s.cells.map((c) => c.owner); }
  get canUndo() { return this.undoStack.length > 0; }
  get winsNeeded() { return Math.ceil(this.settings.bestOf / 2); }

  // ---------- الجولات ----------
  start(now: number) {
    need(!this.active, 'المباراة جارية');
    this.s = this.fresh();
    this.players.forEach((p) => { p.points = p.correct = p.buzzes = 0; });
    this.newRound(now);
  }
  nextRound(now: number) { need(this.s.phase === 'roundWon', 'لم تنتهِ الجولة'); this.newRound(now); }

  private newRound(now: number) {
    const s = this.s;
    s.round++;
    // الاتجاه العمودي أسهل قليلًا على لوحة 5×5، فيتبدل كل جولة
    s.dirs = this.axes(s.round);
    const { cells: spots, crown } = makeBoard(this.settings.teams, this.settings.size), total = spots.length, idx = this.shuffle([...Array(total).keys()].filter((i) => i !== crown));
    const numbered = idx.slice(0, Math.min(this.settings.numbered, Math.floor(total * 0.36))).sort((a, b) => a - b);
    const golden = new Set(this.shuffle(idx).slice(0, Math.min(this.settings.golden, Math.floor(total / 8))));
    // اللوحات الكبيرة تحتاج أكثر من 28 حرفًا، فتتكرر الحروف بالتساوي
    const letters: string[] = []; while (letters.length < total) letters.push(...this.shuffle(LETTERS));
    let k = 0;
    s.cells = [...Array(total).keys()].map((i) => {
      if (i === crown) return { letter: '', num: null, hidden: false, golden: false, owner: null };
      const n = numbered.indexOf(i);
      return { letter: n < 0 ? letters[k++]! : '', num: n < 0 ? null : n + 1, hidden: n >= 0, golden: golden.has(i), owner: null };
    });
    Object.assign(s, { path: null, winner: null, last: null, answering: null, buzzedBy: null, deadline: null, streak: null, picker: null });
    this.undoStack = [];
    s.turn = this.teams[(s.round - 1) % this.teams.length]!;
    this.open(idx[Math.floor(this.rnd() * idx.length)]!, now);
  }

  private halt() {
    this.snapshot(); this.paused = null;
    Object.assign(this.s, { path: null, winner: null, last: null, answering: null, buzzedBy: null, deadline: null, cur: null, q: null });
  }
  /** المقدم ينهي الجولة: تُلغى بلا فائز وتبقى نتيجة الجولات السابقة */
  endRound() { need(this.active && !['roundWon', 'spot'].includes(this.s.phase), 'لا توجد جولة جارية'); this.halt(); this.s.phase = 'roundWon'; }
  /** المقدم ينهي المباراة: الفائز صاحب الجولات الأكثر، وإلا فتعادل */
  endMatch() {
    need(this.active, 'لا توجد مباراة جارية'); this.halt();
    const w = this.s.wins, best = Math.max(...this.teams.map((t) => w[t])), top = this.teams.filter((t) => w[t] === best); this.s.winner = top.length === 1 ? top[0]! : null; this.s.phase = 'matchEnd';
  }

  // ---------- دائرة الضوء ----------
  /** لاعب من الفريق البطل يعبر لوحة 4×4 وحده من اليمين إلى اليسار خلال 60 ثانية */
  startSpot(now: number) {
    const s = this.s; need(s.phase === 'matchEnd' && s.winner, 'دائرة الضوء للفريق الفائز بالمباراة');
    const t = s.winner; this.undoStack = [];
    s.dirs = { A: null, B: null, C: null, D: null }; if (this.settings.teams === 2) { s.dirs.A = 'v'; s.dirs.B = 'v'; } s.dirs[t] = 'h';
    s.cells = this.shuffle(LETTERS).slice(0, 16).map((letter) => ({ letter, num: null, hidden: false, golden: false, owner: null }));
    Object.assign(s, { phase: 'spot', turn: t, cur: null, q: null, path: null, last: null, missed: [], deadline: now + SPOT_TIME, answering: null, buzzedBy: null });
  }
  private judgeSpot(ok: boolean) {
    const s = this.s, c = s.cells[s.cur!]; need(c && s.q, 'اختر حرفًا أولًا'); this.snapshot();
    if (ok) c.owner = s.turn; else { c.dead = true; s.missed.push({ text: s.q.text, answer: s.q.answer }); }
    s.cur = null; s.q = null;
    s.path = winningPath(this.board, this.owners, s.turn, 'h');
    if (s.path) { s.points[s.turn] += 100; this.endSpot(true); return; }
    // هل بقي طريق ممكن؟
    if (!canReach(this.board, this.owners, s.turn, 'h', (i) => !!s.cells[i]!.dead)) { this.endSpot(false); return; }
    this.emit(ok ? 'spotRight' : 'spotWrong', s.turn);
  }
  private endSpot(won: boolean) {
    const s = this.s; if (s.q) s.missed.push({ text: s.q.text, answer: s.q.answer });
    s.cur = null; s.q = null; s.deadline = null; s.phase = 'spotEnd'; this.undoStack = []; this.emit(won ? 'spotWin' : 'spotLose', s.turn);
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
    s.answering = null; s.buzzedBy = null; s.deadline = null; s.out = [];
    s.phase = this.settings.interrupt ? 'buzz' : 'reading';
  }

  /** صاحب حق الاختيار الآن. إن غاب أو انقطع انتقل الحق إلى فريقه كله */
  get pickerNow(): string | null {
    const p = this.settings.picker === 'answerer' && this.s.phase === 'picking' ? this.players.find((x) => x.id === this.s.picker) : undefined;
    return p && p.online && p.team === this.s.turn ? p.id : null;
  }
  pick(i: number, now: number, team?: Team, playerId?: string) {
    const s = this.s;
    this.running(); need(s.phase === 'picking' || (s.phase === 'spot' && s.cur === null), 'ليس وقت الاختيار');
    need(!team || team === s.turn, 'الدور للفريق الآخر');
    if (playerId && s.phase === 'picking') {
      need(this.settings.picker !== 'host', 'الاختيار عند المقدم');
      const who = this.pickerNow; need(!who || who === playerId, 'الاختيار لمن أجاب عن السؤال');
    }
    need(s.cells[i] && !s.cells[i].dead && i !== this.board.crown, 'لا يمكن اختيار هذه الخلية');
    const owner = s.cells[i].owner;
    need(!owner || (owner !== s.turn && this.blocked.includes(s.turn)), owner && owner !== s.turn && this.settings.teams > 2 ? 'الخطف متاح فقط لمن انسدّ طريقه' : 'الخلية محجوزة');
    if (s.phase === 'spot') { s.cur = i; s.q = this.draw(s.cells[i].letter); return; }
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
    need(this.teams.includes(team) && !s.out.includes(team), 'فريقكم أجاب عن هذا السؤال');
    this.snapshot();
    s.phase = 'first'; s.answering = team; s.buzzedBy = playerId; s.last = null;
    s.deadline = now + this.settings.firstSec * 1000;
    const p = this.players.find((x) => x.id === playerId); if (p) p.buzzes++;
  }
  judge(ok: boolean, now: number) {
    const s = this.s;
    this.running(); if (s.phase === 'spot') return this.judgeSpot(ok);
    need((s.phase === 'first' || s.phase === 'second') && s.answering, 'لا توجد إجابة للحكم عليها');
    this.snapshot();
    const team = s.answering;
    if (!ok) {
      this.emit('wrong', team);
      s.out.push(team); const rest = this.teams.filter((t) => !s.out.includes(t)); s.buzzedBy = null;
      if (!rest.length) this.reveal();
      else if (rest.length === 1) { s.phase = 'second'; s.answering = rest[0]!; s.deadline = now + this.settings.secondSec * 1000; }
      else { s.phase = 'buzz'; s.answering = null; s.deadline = now + BUZZ_WINDOW; } // يُفتح الجرس لمن لم يجب بعد
      return;
    }
    const c = s.cells[s.cur!]!;
    const from = c.owner && c.owner !== team ? c.owner : null; c.owner = team;
    const pts = 10 + (c.golden ? 50 : 0);
    s.points[team] += pts;
    const p = this.players.find((x) => x.id === s.buzzedBy); if (p) { p.points += pts; p.correct++; }
    s.last = { ok: true, team, answer: s.q!.answer };
    s.streak = { team, n: s.streak?.team === team ? s.streak.n + 1 : 1 };
    s.turn = team; s.picker = s.buzzedBy; s.deadline = null; s.answering = null;
    s.path = winningPath(this.board, this.owners, team, s.dirs[team]!);
    if (s.path) {
      const crown = this.board.crown; if (crown !== null) s.cells[crown]!.owner = team;
      s.winner = team; s.wins[team]++; s.points[team] += 30;
      s.phase = s.wins[team] >= this.winsNeeded ? 'matchEnd' : 'roundWon';
      this.emit(s.phase === 'matchEnd' ? 'match' : 'round', team);
    } else { this.emit('right', team, c.golden, from); c.golden = false; s.phase = 'picking'; s.cur = null; s.q = null; }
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
    if (now < s.deadline + (s.phase === 'buzz' || s.phase === 'spot' ? 0 : GRACE)) return false;
    if (s.phase === 'spot') this.endSpot(false);
    else if (s.phase === 'buzz') { this.snapshot(); this.reveal(); } else this.judge(false, now);
    return true;
  }
  get dueAt(): number | null {
    return this.paused || this.s.deadline === null ? null : this.s.deadline + (this.s.phase === 'buzz' || this.s.phase === 'spot' ? 0 : GRACE);
  }

  // ---------- تراجع وإيقاف ----------
  private snapshot() {
    this.undoStack.push({ s: structuredClone(this.s), stats: this.players.map(({ id, points, correct, buzzes }) => ({ id, points, correct, buzzes })) });
    if (this.undoStack.length > 30) this.undoStack.shift();
  }
  undo() {
    const u = this.undoStack.pop(); need(u, 'لا يوجد ما يُتراجع عنه');
    const left = this.s.phase === 'spot' ? this.s.deadline : null; // عدّاد دائرة الضوء لا يتوقف
    this.s = u.s; this.s.deadline = left; // بلا مؤقت كي يحكم المقدم بهدوء
    u.stats.forEach((st) => { const p = this.players.find((x) => x.id === st.id); if (p) Object.assign(p, st); });
  }
  private running() { need(!this.paused, 'اللعبة متوقفة مؤقتًا'); }
  get active() { return !['lobby', 'matchEnd', 'spotEnd'].includes(this.s.phase); }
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
  view(isHost: boolean, now: number, questionScreen = false) {
    const s = this.s, live = ['reading', 'buzz', 'first', 'second', 'reveal', 'spot'].includes(s.phase);
    const cur = live && s.cur !== null ? s.cells[s.cur]! : null;
    const done = ['reveal', 'roundWon', 'matchEnd'].includes(s.phase);
    // شاشة الأسئلة تعرض النص دائمًا، ولا تعرض الإجابة قبل كشفها
    const showText = isHost || done || questionScreen || (this.settings.showQuestion && s.phase !== 'reading');
    return {
      teams: this.teams, board: this.boardSpec, out: s.out, blocked: this.blocked,
      phase: s.phase, round: s.round, dirs: s.dirs, wins: s.wins, points: s.points, turn: s.turn, winsNeeded: this.winsNeeded,
      settings: this.settings, teamNames: this.teamNames, teamColors: this.teamColors, players: this.players, paused: !!this.paused,
      answering: s.answering, buzzedBy: s.buzzedBy, picker: this.pickerNow, path: s.path, winner: s.winner, last: s.last, fx: s.fx, missed: s.phase === 'spotEnd' ? s.missed : [],
      cells: s.cells.map((c, i) => ({ letter: c.hidden ? null : c.letter, num: c.num, owner: c.owner, dead: !!c.dead, golden: c.golden && (c.owner !== null || (live && i === s.cur)) })),
      cur: s.cur,
      decisive: s.cur !== null && live ? decisiveFor(this.board, this.owners, s.cur, this.teams, s.dirs).filter((t) => s.phase !== 'spot' || t === s.turn) : [],
      question: cur && s.q ? {
        letter: cur.letter, category: s.q.category,
        text: showText ? s.q.text : null,
        answer: isHost || done ? s.q.answer : null,
      } : null,
      remaining: this.paused ? this.paused.remaining : s.deadline === null ? null : Math.max(0, s.deadline - now),
      total: s.phase === 'spot' ? SPOT_TIME : s.phase === 'buzz' ? BUZZ_WINDOW : s.phase === 'second' ? this.settings.secondSec * 1000 : this.settings.firstSec * 1000,
      canUndo: isHost && this.canUndo,
    };
  }
}
export type GameView = ReturnType<Game['view']>;
