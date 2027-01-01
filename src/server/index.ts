import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { z } from 'zod';
import { MAX_SIZE, MIN_SIZE } from '../core/board';
import { COLOR_IDS } from '../core/colors';
import { Game, GameError, type Player } from '../core/game';
import { QUESTIONS } from '../core/questions';

const MAX_CONNECTIONS = 60, MAX_ROOMS = 500, IDLE_MS = 6 * 3600_000;
const CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

interface Room { code: string; hostToken: string; game: Game; tokens: Map<string, string>; timer?: NodeJS.Timeout; touched: number; autoPaused: boolean }
interface Seat { room: Room; role: 'host' | 'player' | 'screen'; playerId: string | null; questions?: boolean }

const rooms = new Map<string, Room>();
const seats = new Map<string, Seat>();

const app = express();
app.disable('x-powered-by');
app.get('/healthz', (_q, r) => { r.json({ ok: true, rooms: rooms.size }); });
/** يثبت لأندرويد أن روابط الموقع تخص التطبيق، فتُفتح فيه مباشرة */
app.get('/.well-known/assetlinks.json', (_q, r) => { r.json([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'co.huroof.classic', sha256_cert_fingerprints: ['3F:58:A2:17:4E:C7:45:A6:45:1B:71:8E:BA:4E:88:1A:4F:1E:82:E4:0B:66:49:34:C2:8B:3B:09:F0:53:16:78'] } }]); });
const dist = path.resolve('dist/client');
if (existsSync(dist)) {
  app.use(express.static(dist, { index: false }));
  app.use((req, res, next) => { if (req.method === 'GET') res.sendFile(path.join(dist, 'index.html')); else next(); });
}
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 16_384, pingInterval: 10_000, pingTimeout: 8_000 });

// ---------- أدوات ----------
const token = () => randomBytes(24).toString('base64url');
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const newCode = () => { for (;;) { const c = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); if (!rooms.has(c)) return c; } };

const buckets = new Map<string, { n: number; reset: number }>();
/** true عند تجاوز الحد */
function limited(key: string, max: number, ms: number): boolean {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || b.reset < now) buckets.set(key, (b = { n: 0, reset: now + ms }));
  return ++b.n > max;
}
const ipOf = (s: Socket) => String(s.handshake.headers['x-forwarded-for'] ?? s.handshake.address).split(',')[0]!.trim();

const seatsOf = (room: Room) => [...seats].filter(([, x]) => x.room === room);
const hostOnline = (room: Room) => seatsOf(room).some(([, x]) => x.role === 'host');

function broadcast(room: Room) {
  const now = Date.now(); room.touched = now;
  const online = hostOnline(room), pub = room.game.view(false, now), full = room.game.view(true, now), ques = room.game.view(false, now, true);
  for (const [id, seat] of seatsOf(room))
    io.to(id).emit('state', { ...(seat.role === 'host' ? full : seat.questions ? ques : pub), code: room.code, hostOnline: online, you: { role: seat.role, id: seat.playerId } });
  clearTimeout(room.timer);
  const due = room.game.dueAt;
  if (due !== null) room.timer = setTimeout(() => { room.game.tick(Date.now()); broadcast(room); }, Math.max(0, due - now) + 5);
}

// ---------- المخططات ----------
const team = z.enum(['A', 'B', 'C', 'D']);
const name = z.string().trim().min(1, 'اكتب اسمك').max(20, 'الاسم طويل');
const teamName = z.string().trim().min(1, 'اكتب اسم الفريق').max(20, 'الاسم طويل');
const code = z.string().trim().toUpperCase().length(5, 'الكود من 5 خانات');
const sec = z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]);
const settings = z.object({
  mode: z.enum(['family', 'friends', 'school']), bestOf: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]),
  firstSec: sec, secondSec: sec, audience: z.enum(['kids', 'adults', 'mixed']), level: z.enum(['easy', 'medium', 'hard', 'mixed']),
  teams: z.union([z.literal(2), z.literal(3), z.literal(4)]), size: z.number().int().min(1).max(MAX_SIZE), numbered: z.number().int().min(0).max(9), golden: z.number().int().min(0).max(3), interrupt: z.boolean(), showQuestion: z.boolean(), picker: z.enum(['answerer', 'team', 'host']),
}).refine((s) => (s.teams === 2 ? s.size >= MIN_SIZE : s.size <= 3), 'حجم اللوحة غير صحيح');
const color = z.enum(COLOR_IDS);
const createSchema = z.object({ settings, teamNames: z.object({ A: teamName, B: teamName, C: teamName, D: teamName }).optional(),
  teamColors: z.object({ A: color, B: color, C: color, D: color }).refine((c) => new Set(Object.values(c)).size === 4, 'لكل فريق لون مختلف').optional() });
const joinSchema = z.object({ code, name: name.optional(), team: team.optional(), token: z.string().max(64).optional() });
const action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('pick'), cell: z.number().int().min(0).max(MAX_SIZE ** 2 - 1) }),
  z.object({ type: z.literal('buzz'), team: team.optional() }),
  z.object({ type: z.literal('team'), team }),
  z.object({ type: z.literal('color'), team, color }),
  z.object({ type: z.literal('judge'), ok: z.boolean() }),
  z.object({ type: z.literal('react'), e: z.number().int().min(0).max(5) }),
  z.object({ type: z.literal('kick'), id: z.string().max(40) }),
  z.object({ type: z.enum(['start', 'openBuzz', 'retry', 'swap', 'undo', 'pause', 'resume', 'nextRound', 'endRound', 'endMatch', 'close', 'leave', 'startSpot']) }),
]);

function removePlayer(room: Room, id: string, event: string) {
  room.game.players = room.game.players.filter((p) => p.id !== id);
  for (const [t, x] of room.tokens) if (x === id) room.tokens.delete(t);
  for (const [sid, s] of seatsOf(room)) if (s.playerId === id) { io.to(sid).emit(event); seats.delete(sid); }
}
function closeRoom(room: Room) {
  clearTimeout(room.timer); rooms.delete(room.code);
  for (const [sid, s] of seatsOf(room)) { if (s.role !== 'host') io.to(sid).emit('closed'); seats.delete(sid); }
}

function act(seat: Seat, a: z.infer<typeof action>) {
  const { room, role, playerId } = seat, g = room.game, now = Date.now();
  const me = g.players.find((p) => p.id === playerId);
  if (a.type === 'pick') return role === 'host' ? g.pick(a.cell, now) : me ? g.pick(a.cell, now, me.team, me.id) : fail();
  if (a.type === 'buzz') {
    if (role === 'host') return g.buzz(a.team ?? fail(), null, now);
    return me ? g.buzz(me.team, me.id, now) : fail();
  }
  if (a.type === 'team') {
    if (!me) return fail();
    if (g.s.phase !== 'lobby') throw new GameError('لا يمكن تغيير الفريق أثناء اللعب');
    if (!g.teams.includes(a.team)) return fail();
    me.team = a.team; return;
  }
  if (a.type === 'react') {
    if (!me || g.settings.mode === 'school' || limited(`r:${me.id}`, 4, 4_000)) return;
    for (const [sid, s] of seatsOf(room)) if (s.role === 'screen') io.to(sid).emit('react', { e: a.e, name: me.name });
    return;
  }
  if (a.type === 'leave') return playerId ? removePlayer(room, playerId, 'left') : fail();
  if (role !== 'host') return fail();
  switch (a.type) {
    case 'color': return g.setColor(a.team, a.color);
    case 'judge': return g.judge(a.ok, now);
    case 'kick': return removePlayer(room, a.id, 'kicked');
    case 'endRound': return g.endRound();
    case 'endMatch': return g.endMatch();
    case 'startSpot': return g.startSpot(now);
    case 'close': return closeRoom(room);
    case 'start': return g.start(now);
    case 'openBuzz': return g.openBuzz(now);
    case 'retry': return g.retry(now);
    case 'swap': return g.swap(now);
    case 'undo': return g.undo();
    case 'pause': return g.pause(now);
    case 'resume': room.autoPaused = false; return g.resume(now);
    case 'nextRound': return g.nextRound(now);
  }
}
function fail(): never { throw new GameError('غير مسموح'); }

// ---------- الاتصالات ----------
io.on('connection', (socket) => {
  const ip = ipOf(socket);
  const on = (event: string, fn: (data: unknown) => object | void) =>
    socket.on(event, (data: unknown, ack?: unknown) => {
      const reply = typeof ack === 'function' ? (ack as (x: unknown) => void) : () => {};
      if (limited(`s:${socket.id}`, 40, 5_000)) return reply({ ok: false, error: 'تمهّل قليلًا' });
      try { reply({ ok: true, ...(fn(data) ?? {}) }); }
      catch (e) {
        if (e instanceof GameError) return reply({ ok: false, error: e.message });
        if (e instanceof z.ZodError) return reply({ ok: false, error: e.issues[0]?.message ?? 'بيانات غير صحيحة' });
        console.error(e); reply({ ok: false, error: 'حدث خطأ في الخادم' });
      }
    });

  const findRoom = (c: string): Room => {
    const room = rooms.get(c);
    if (!room) {
      if (limited(`miss:${ip}`, 30, 60_000)) throw new GameError('محاولات كثيرة، انتظر دقيقة');
      throw new GameError('لا توجد غرفة بهذا الكود');
    }
    return room;
  };
  const leave = () => {
    const seat = seats.get(socket.id); if (!seat) return;
    seats.delete(socket.id);
    const { room, role, playerId } = seat;
    if (role === 'host' && !hostOnline(room) && room.game.active && !room.game.paused) { room.game.pause(Date.now()); room.autoPaused = true; }
    const p = room.game.players.find((x) => x.id === playerId);
    if (p) p.online = seatsOf(room).some(([, x]) => x.playerId === playerId);
    broadcast(room);
  };
  const sit = (seat: Seat) => {
    if (seats.get(socket.id)?.room !== seat.room) leave();
    if (seat.role !== 'host' && seatsOf(seat.room).length >= MAX_CONNECTIONS) throw new GameError('الغرفة ممتلئة');
    seats.set(socket.id, seat);
  };

  on('create', (d) => {
    const v = createSchema.parse(d);
    if (limited(`create:${ip}`, 20, 600_000)) throw new GameError('أنشأت غرفًا كثيرة، حاول لاحقًا');
    if (rooms.size >= MAX_ROOMS) throw new GameError('الخادم ممتلئ حاليًا');
    const room: Room = { code: newCode(), hostToken: token(), game: new Game(v.settings, QUESTIONS), tokens: new Map(), touched: Date.now(), autoPaused: false };
    if (v.teamNames) room.game.teamNames = v.teamNames;
    if (v.teamColors) room.game.teamColors = v.teamColors;
    rooms.set(room.code, room);
    return { code: room.code, hostToken: room.hostToken };
  });
  on('host', (d) => {
    const v = z.object({ code, token: z.string().max(64) }).parse(d), room = findRoom(v.code);
    if (!same(v.token, room.hostToken)) { if (limited(`miss:${ip}`, 30, 60_000)) fail(); throw new GameError('رابط المقدم غير صحيح'); }
    sit({ room, role: 'host', playerId: null });
    if (room.autoPaused) { room.autoPaused = false; room.game.resume(Date.now()); }
    broadcast(room);
  });
  /* هل الغرفة موجودة؟ بلا جلوس فيها */
  on('check', (d) => { findRoom(z.object({ code }).parse(d).code); });
  on('watch', (d) => { const v = z.object({ code, questions: z.boolean().optional() }).parse(d), room = findRoom(v.code); sit({ room, role: 'screen', playerId: null, questions: v.questions }); broadcast(room); });
  on('join', (d) => {
    const v = joinSchema.parse(d), room = findRoom(v.code), g = room.game;
    const known = v.token ? room.tokens.get(v.token) : undefined;
    let p = g.players.find((x) => x.id === known), t = v.token;
    if (!p) {
      if (!v.name || !v.team) throw new GameError('اكتب اسمك واختر فريقك');
      if (!g.teams.includes(v.team)) fail();
      if (g.players.some((x) => x.name === v.name)) throw new GameError('الاسم مستخدم في الغرفة، اختر غيره');
      if (g.players.length >= MAX_CONNECTIONS) throw new GameError('الغرفة ممتلئة');
      p = { id: randomBytes(6).toString('hex'), name: v.name, team: v.team, online: true, points: 0, correct: 0, buzzes: 0 } satisfies Player;
      sit({ room, role: 'player', playerId: p.id });
      g.players.push(p); room.tokens.set((t = token()), p.id);
    } else sit({ room, role: 'player', playerId: p.id });
    p.online = true;
    broadcast(room);
    return { token: t };
  });
  on('act', (d) => {
    const seat = seats.get(socket.id); if (!seat) throw new GameError('انقطع اتصالك بالغرفة، حدّث الصفحة');
    const a = action.parse(d); act(seat, a); if (a.type !== 'react' && rooms.has(seat.room.code)) broadcast(seat.room);
  });
  socket.on('disconnect', leave);
});

setInterval(() => {
  const now = Date.now();
  for (const [c, r] of rooms) if (now - r.touched > IDLE_MS) { clearTimeout(r.timer); seatsOf(r).forEach(([id]) => seats.delete(id)); rooms.delete(c); }
  for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
}, 60_000).unref();

const port = Number(process.env.PORT ?? 3000);
http.listen(port, () => console.log(`حروف كلاسيكية تعمل على http://localhost:${port}`));
