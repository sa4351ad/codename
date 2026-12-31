import type { GameView } from './game';
export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
export type RoomView = GameView & { code: string; hostOnline: boolean; you: { role: 'host' | 'player' | 'screen'; id: string | null } };
