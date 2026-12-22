import type { PieceSymbol, Color } from 'chess.js';
export function Piece({ type, color }: { type: PieceSymbol; color: Color }) {
  const paths: Record<PieceSymbol, React.ReactNode> = {
    p: <><circle cx="22.5" cy="11" r="5.5"/><path d="M18 16c-5 4-5 9-1 12l-4 8h19l-4-8c4-3 4-8-1-12z"/><path d="M12 36h21v4H12z"/></>,
    r: <><path d="M12 5h6v5h4V5h5v5h4V5h5v11l-5 5v11l4 4H12l4-4V21l-4-5z"/><path d="M12 16h24M16 22h15M15 32h17M11 36h25v4H11z"/></>,
    n: <><path d="m12 36 2-10 7-7-7 3-6-4 8-9 1-6 5 5c13-1 15 13 12 28z"/><path d="m15 15 4-2M25 12c6 6 4 12 1 16M11 36h25v4H11z"/><circle cx="20" cy="11" r="1" fill="currentColor"/></>,
    b: <><path d="M22.5 5c-1 2-10 9-8 16 1 4 4 5 4 5l-4 10h17l-4-10s3-1 4-5c2-7-7-14-8.5-16z"/><path d="m23 10-5 8M17 27h11M12 36h21v4H12z"/><circle cx="22.5" cy="4" r="2"/></>,
    q: <><path d="m10 13 6 8 1-12 6 12 6-12 1 12 6-8-5 17 3 6H12l3-6z"/><path d="M15 30h16M12 36h22v4H12z"/><circle cx="9" cy="11" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="23" cy="5" r="2.5"/><circle cx="29" cy="7" r="2.5"/><circle cx="37" cy="11" r="2.5"/></>,
    k: <><path d="M23 3v9M19 6h8" fill="none"/><path d="M23 13c-8-8-18 1-12 10l5 7-3 6h20l-3-6 5-7c6-9-4-18-12-10z"/><path d="M16 30h14M13 36h20v4H13zM23 14v13"/></>,
  };
  return <svg viewBox="0 0 45 45" aria-hidden="true" className={`chess-piece ${color === 'w' ? 'white-piece' : 'black-piece'}`} fill="currentColor" stroke="var(--piece-stroke)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">{paths[type]}</svg>;
}
