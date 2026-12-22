import { Chess, type Color, type Square } from 'chess.js';

export type GameResult = { title: string; detail: string };
export type Session = {
  pgn: string; started: boolean; startAt: number; clocks: Record<Color, number>;
  increment: number; result: GameResult | null;
  snapshots: { pgn: string; clocks: Record<Color, number> }[];
};
export function engine(pgn: string) { const c = new Chess(); if (pgn) c.loadPgn(pgn); return c; }
export function newSession(minutes = 10, increment = 0): Session {
  return { pgn: '', started: false, startAt: 0, clocks: { w: minutes * 60000, b: minutes * 60000 }, increment: increment * 1000, result: null, snapshots: [] };
}
export function remaining(s: Session, color: Color, now: number) {
  return Math.max(0, s.clocks[color] - (s.started && !s.result && engine(s.pgn).turn() === color ? Math.max(0, now - s.startAt) : 0));
}
export function finishByTime(s: Session, now: number): Session {
  if (!s.started || s.result) return s;
  const turn = engine(s.pgn).turn();
  if (remaining(s, turn, now) > 0) return s;
  const winner = turn === 'w' ? 'Qora' : 'Oq';
  const c = engine(s.pgn);
  // A bare king cannot deliver checkmate even with the opponent's help.
  const opponent = turn === 'w' ? 'b' : 'w';
  const pieces = c.board().flat().filter(p => p?.color === opponent);
  const draw = pieces.length === 1;
  return { ...s, clocks: { ...s.clocks, [turn]: 0 }, result: { title: draw ? 'Durang!' : `${winner} g‘alaba qozondi!`, detail: draw ? 'Vaqt tugadi, lekin raqibda mat qilish uchun figura yo‘q.' : 'Raqibning vaqti tugadi.' } };
}
export function playMove(s: Session, from: Square, to: Square, promotion: string, now: number): Session {
  const checked = finishByTime(s, now);
  if (!checked.started || checked.result) return checked;
  const c = engine(s.pgn); const turn = c.turn();
  try { c.move({ from, to, promotion }); } catch { return s; }
  const clocks = { ...s.clocks, [turn]: remaining(s, turn, now) + s.increment };
  let result: GameResult | null = null;
  if (c.isCheckmate()) result = { title: `${turn === 'w' ? 'Oq' : 'Qora'} g‘alaba qozondi!`, detail: 'Shohga mat qo‘yildi.' };
  else if (c.isDraw()) result = { title: 'Durang!', detail: c.isStalemate() ? 'Pat: qonuniy yurish qolmadi.' : c.isThreefoldRepetition() ? 'Vaziyat uch marta takrorlandi.' : c.isInsufficientMaterial() ? 'Mat qilish uchun figuralar yetarli emas.' : '50 yurish qoidasi.' };
  return { ...s, pgn: c.pgn(), clocks, startAt: now, result, snapshots: [...s.snapshots, { pgn: s.pgn, clocks: s.clocks }] };
}
export function undoMove(s: Session, now: number): Session {
  const previous = s.snapshots.at(-1);
  if (!previous) return s;
  return { ...s, ...previous, startAt: now, result: null, snapshots: s.snapshots.slice(0, -1) };
}
export function timeLabel(ms: number) { const n = Math.ceil(ms / 1000); return `${Math.floor(n / 60).toString().padStart(2, '0')}:${(n % 60).toString().padStart(2, '0')}`; }
