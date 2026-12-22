import { describe, expect, it } from 'vitest';
import { engine, finishByTime, newSession, playMove, remaining, undoMove } from '../lib/chess';
const started = () => ({ ...newSession(10, 2), started: true, startAt: 1000 });
describe('Shaxmat qoidalari', () => {
  it('noqonuniy yurishni rad etadi', () => { const s = started(); expect(playMove(s, 'e2', 'e5', 'q', 2000)).toBe(s); });
  it('yurishni qabul qiladi va raqib navbatini belgilaydi', () => { const s = playMove(started(), 'e2', 'e4', 'q', 2000); expect(engine(s.pgn).turn()).toBe('b'); expect(s.clocks.w).toBe(601000); });
  it('faqat navbati kelgan tomonning vaqtini kamaytiradi', () => { expect(remaining(started(), 'w', 4000)).toBe(597000); expect(remaining(started(), 'b', 4000)).toBe(600000); });
  it('vaqt tugagandan keyin yurishga ruxsat bermaydi', () => { const s = playMove(started(), 'e2', 'e4', 'q', 601001); expect(s.pgn).toBe(''); expect(s.result?.title).toBe('Qora g‘alaba qozondi!'); });
  it('matni aniqlaydi', () => { let s = started(); for (const [from, to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']] as const) s = playMove(s, from, to, 'q', 2000); expect(s.result?.detail).toBe('Shohga mat qo‘yildi.'); });
  it('bekor qilish vaziyat va vaqtni qaytaradi', () => { const s = undoMove(playMove(started(), 'e2', 'e4', 'q', 2000), 3000); expect(s.pgn).toBe(''); expect(s.clocks.w).toBe(600000); });
  it('rokirovkaga ruxsat beradi', () => { let s = started(); for (const [from,to] of [['e2','e4'],['e7','e5'],['g1','f3'],['b8','c6'],['f1','c4'],['g8','f6'],['e1','g1']] as const) s = playMove(s,from,to,'q',2000); expect(engine(s.pgn).get('f1')?.type).toBe('r'); });
  it('en passant piyodani oladi', () => { let s = started(); for (const [from,to] of [['e2','e4'],['a7','a6'],['e4','e5'],['d7','d5'],['e5','d6']] as const) s = playMove(s,from,to,'q',2000); expect(engine(s.pgn).get('d5')).toBeUndefined(); });
  it('piyodani tanlangan figuraga aylantiradi', () => { const s = { ...started(), pgn: '[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/8/7K w - - 0 1"]\n\n*' }; expect(engine(playMove(s,'a7','a8','n',2000).pgn).get('a8')?.type).toBe('n'); });
  it('boshlanmagan o‘yinda vaqt yurmaydi', () => { expect(finishByTime(newSession(), 99999999).result).toBeNull(); });
});
