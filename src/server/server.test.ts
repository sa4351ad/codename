import { spawn, type ChildProcess } from 'node:child_process';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { io, type Socket } from 'socket.io-client';
import { PRESETS } from '../core/game';
import type { RoomView } from '../core/protocol';

const PORT = 4123; let proc: ChildProcess; const open: Client[] = [];
class Client {
  s: Socket; v!: RoomView; raw = '';
  constructor() { this.s = io(`http://localhost:${PORT}`, { forceNew: true, transports: ['websocket'] }); this.s.on('state', (v) => { this.v = v; this.raw = JSON.stringify(v); }); open.push(this); }
  call(e: string, d: unknown): Promise<any> { return new Promise((r) => this.s.emit(e, d, r)); }
  act(type: string, x = {}) { return this.call('act', { type, ...x }); }
}
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
beforeAll(async () => {
  proc = spawn('npx', ['tsx', 'src/server/index.ts'], { env: { ...process.env, PORT: String(PORT) }, detached: true });
  await new Promise<void>((r) => proc.stdout!.on('data', () => r()));
}, 20_000);
afterAll(() => { open.forEach((c) => c.s.close()); process.kill(-proc.pid!); });

async function room(settings = {}) {
  const h = new Client(), r = await h.call('create', { settings: { ...PRESETS.friends, ...settings } });
  await h.call('host', { code: r.code, token: r.hostToken }); return { h, ...r } as { h: Client; code: string; hostToken: string };
}

it('50 ضغطة متزامنة: يُقبل ضغط واحد', async () => {
  const { h, code } = await room();
  const ps = await Promise.all(Array.from({ length: 50 }, async (_, i) => { const c = new Client(); expect((await c.call('join', { code, name: `لاعب ${i}`, team: i % 2 ? 'A' : 'B' })).ok).toBe(true); return c; }));
  await h.act('start'); const r = await Promise.all(ps.map((p) => p.act('buzz')));
  expect(r.filter((x) => x.ok).length).toBe(1); await wait();
  expect(h.v.phase).toBe('first'); expect(ps.every((p) => p.v.buzzedBy === h.v.buzzedBy)).toBe(true);
  expect(ps.every((p) => !p.raw.includes(`"answer":"`))).toBe(true);
  expect((await ps[0]!.act('judge', { ok: true })).ok).toBe(false);
}, 20_000);

it('رمز المقدم الخاطئ والحمولات الفاسدة', async () => {
  const { code } = await room(); const c = new Client();
  expect((await c.call('host', { code, token: 'x' })).ok).toBe(false);
  expect((await c.call('join', { code, name: '', team: 'A' })).ok).toBe(false);
  expect((await c.call('join', null)).ok).toBe(false); expect((await c.act('start')).ok).toBe(false);
});

it('عودة اللاعب إلى مكانه، وتوقف اللعب مع انقطاع المقدم', async () => {
  const { h, code, hostToken } = await room(); const p = new Client();
  const j = await p.call('join', { code, name: 'نورة', team: 'A' }); await h.act('start'); await p.act('buzz'); const id = p.v.you.id;
  p.s.close(); await wait(); expect(h.v.players[0]!.online).toBe(false);
  const p2 = new Client(); await p2.call('join', { code, token: j.token }); await wait(); expect(p2.v.you.id).toBe(id); expect(h.v.players.length).toBe(1);
  h.s.close(); await wait(); expect(p2.v.paused).toBe(true); const left = p2.v.remaining!;
  await wait(400); const h2 = new Client(); await h2.call('host', { code, token: hostToken }); await wait();
  expect(p2.v.paused).toBe(false); expect(Math.abs(p2.v.remaining! - left)).toBeLessThan(150);
});

it('مغادرة اللاعب وإغلاق الغرفة', async () => {
  const { h, code } = await room(); const p = new Client(), q = new Client(); let closed = false; q.s.on('closed', () => { closed = true; });
  await p.call('join', { code, name: 'سارة', team: 'A' }); await q.call('join', { code, name: 'علي', team: 'B' });
  expect((await p.act('leave')).ok).toBe(true); await wait(); expect(h.v.players.map((x) => x.name)).toEqual(['علي']);
  expect((await q.act('close')).ok).toBe(false); expect((await h.act('close')).ok).toBe(true); await wait(); expect(closed).toBe(true);
  expect((await p.call('watch', { code })).ok).toBe(false);
});

it('المؤقت على الخادم ينقل الفرصة وحده', async () => {
  const { h } = await room({ firstSec: 5 }); await h.act('start'); await h.act('buzz', { team: 'A' });
  await wait(6800); expect([h.v.phase, h.v.answering]).toEqual(['second', 'B']);
}, 12_000);
