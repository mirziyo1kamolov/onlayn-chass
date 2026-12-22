import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square, type Color, type PieceSymbol } from 'chess.js';
import { ArrowRight, ArrowLeftRight, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock3, Copy, Flag, Gamepad2, History, Home, Info, Link2, Plus, Settings2, ShieldCheck, Sparkles, Swords, Users, Volume2, VolumeX, WifiOff, X, BookOpen, Check, RotateCcw, Handshake, Crown } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Piece } from '@/components/chess/piece';
import { engine, finishByTime, newSession, playMove, remaining, timeLabel, undoMove, type Session } from '@/lib/chess';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Shaxmat Arena — Har yurish yangi imkoniyat' },
    { name: 'description', content: 'Do‘stingiz bilan shaxmat o‘ynang. Qonuniy yurishlar, vaqt nazorati va o‘yin tahlili — o‘zbek tilida.' },
    { property: 'og:title', content: 'Shaxmat Arena — Do‘stlar bilan shaxmat' },
    { property: 'og:description', content: 'Shaxmat uchun sizning maydoningiz. Ikki kishilik o‘yin, aniq qoidalar va vaqt nazorati.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Arena,
});
const names: Record<PieceSymbol, string> = { p: 'Piyoda', n: 'Ot', b: 'Fil', r: 'Rux', q: 'Farzin', k: 'Shoh' };
const controls = [{ minutes: 3, inc: 2, title: 'Blits', sub: '3 + 2' }, { minutes: 10, inc: 0, title: 'Rapid', sub: '10 + 0' }, { minutes: 15, inc: 10, title: 'Klassik', sub: '15 + 10' }];
function Arena() {
  const [session, setSession] = useState<Session>(() => newSession());
  const [preset, setPreset] = useState(1);
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [now, setNow] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [review, setReview] = useState<number | null>(null);
  const [panel, setPanel] = useState<'create' | 'join'>('create');
  const [code, setCode] = useState('');
  const [modal, setModal] = useState<'rules' | 'settings' | 'reset' | 'resign' | 'draw' | 'cloud' | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [sound, setSound] = useState(false);
  const [hints, setHints] = useState(true);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const chess = useMemo(() => engine(session.pgn), [session.pgn]);
  const history = chess.history({ verbose: true });
  const viewed = useMemo(() => {
    if (review === null) return chess;
    const c = new Chess(); for (const m of chess.history().slice(0, review)) c.move(m); return c;
  }, [chess, review]);
  useEffect(() => { setHydrated(true); setNow(Date.now()); }, []);
  useEffect(() => {
    if (!session.started || session.result) return;
    const timer = window.setInterval(() => { const t = Date.now(); setNow(t); setSession(s => finishByTime(s, t)); }, 200);
    return () => window.clearInterval(timer);
  }, [session.started, session.result]);
  const legal = selected && review === null ? chess.moves({ square: selected, verbose: true }) : [];
  const last = review === null ? history.at(-1) : history[review - 1];
  const active = session.started && !session.result;
  function start() { const p = controls[preset]!; const t = Date.now(); setNow(t); setSession({ ...newSession(p.minutes, p.inc), started: true, startAt: t }); setReview(null); setSelected(null); setNotice(''); }
  function tone() {
    if (!sound) return;
    try { const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = 440; g.gain.setValueAtTime(.06, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .08); o.start(); o.stop(ctx.currentTime + .09); o.onended = () => { void ctx.close(); }; } catch { /* Sound is optional. */ }
  }
  function move(from: Square, to: Square, piece = 'q') { const t = Date.now(); setSession(s => playMove(s, from, to, piece, t)); setNow(t); setSelected(null); setPromotion(null); tone(); }
  function squareClick(square: Square) {
    if (!active) { if (!session.started) setNotice('O‘ynash uchun “O‘yinni boshlash” tugmasini bosing.'); return; }
    if (review !== null) { setNotice('Yurish uchun tarixdagi oxirgi vaziyatga qayting.'); return; }
    const possible = legal.find(m => m.to === square);
    if (selected && possible) { if (possible.isPromotion()) setPromotion({ from: selected, to: square }); else move(selected, square); return; }
    const p = chess.get(square); setSelected(p?.color === chess.turn() ? square === selected ? null : square : null);
  }
  function goReview(n: number) { setReview(n >= history.length ? null : Math.max(0, n)); setSelected(null); setNotice(''); }
  async function copyPgn() { try { await navigator.clipboard.writeText(session.pgn); setCopied(true); setNotice('O‘yin PGN formatida nusxalandi.'); } catch { setNotice('Brauzer nusxalashga ruxsat bermadi.'); } }
  function confirm() {
    const t = Date.now();
    if (modal === 'reset') start();
    else setSession(s => { const live = finishByTime(s,t); if (live.result) return live; const turn = engine(live.pgn).turn(); return { ...live, clocks: { w: remaining(live,'w',t), b: remaining(live,'b',t) }, result: modal === 'draw' ? { title: 'Durang!', detail: 'Ikki o‘yinchi kelishuviga ko‘ra.' } : { title: `${turn === 'w' ? 'Qora' : 'Oq'} g‘alaba qozondi!`, detail: 'Raqib taslim bo‘ldi.' } }; });
    setModal(null); setSelected(null);
  }
  const status = session.result?.title ?? (!session.started ? 'Yangi o‘yinga tayyormisiz?' : `${chess.turn() === 'w' ? 'Oq' : 'Qora'} donalar yuradi${chess.isCheck() ? ' — shoh!' : ''}`);
  const squares = Array.from({ length: 64 }, (_, i) => `${'abcdefgh'[flipped ? 7 - i % 8 : i % 8]}${flipped ? Math.floor(i / 8) + 1 : 8 - Math.floor(i / 8)}` as Square);
  function player(color: Color) {
    const running = active && chess.turn() === color;
    const count = remaining(session, color, now);
    const captured = history.filter(m => m.color === color && m.captured).map(m => m.captured!);
    return <div className={`player-row ${running ? 'player-active' : ''}`}><div className={`player-avatar ${color === 'b' ? 'avatar-dark' : ''}`}><Piece type="k" color={color}/></div><div className="player-info"><strong>{color === 'w' ? 'Oq donalar' : 'Qora donalar'} <span className={`player-dot ${running ? 'on' : ''}`}/></strong><span>{!session.started ? 'O‘yinni kutmoqda' : session.result ? 'O‘yin yakunlandi' : running ? 'Sizning yurishingiz' : 'Raqib yurishini kutmoqda'}</span></div><div className="captures">{captured.map((p,i) => <Piece key={i} type={p} color={color === 'w' ? 'b' : 'w'}/>)}</div><div className={`clock ${running ? 'clock-active' : ''} ${count < 30000 ? 'clock-low' : ''}`}><Clock3 size={17}/><span>{timeLabel(count)}</span></div></div>;
  }
  return <div className="arena-shell">
    <aside className="sidebar"><a className="brand" href="/" aria-label="Shaxmat Arena bosh sahifa"><span className="brand-mark"><Piece type="n" color="w"/></span><span>shaxmat<span className="brand-arena">arena</span><span className="brand-dot">.</span></span></a><div className="nav-label">SIZNING MAYDONINGIZ</div><nav><button className="nav-item selected" onClick={() => { setReview(null); setNotice(''); }}><Gamepad2 size={20}/> O‘ynash <span className="nav-active-dot"/></button><button className="nav-item" onClick={() => { document.getElementById('move-history')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setNotice(history.length ? 'Yurishni tanlab, vaziyatni ko‘ring.' : 'Birinchi yurishdan so‘ng tarix shu yerda paydo bo‘ladi.'); }}><History size={20}/> O‘yin tarixi</button><button className="nav-item" onClick={() => setModal('rules')}><BookOpen size={20}/> O‘yin qoidalari</button></nav><div className="sidebar-tip"><span className="tip-icon"><Sparkles size={20}/></span><strong>Katta o‘yinlar kichik<br/>yurishdan boshlanadi.</strong><p>Shoshilmang. O‘ylang.<br/>Keyingi yurish sizniki.</p><div className="tip-board">♞</div></div><div className="sidebar-bottom"><button className="nav-item" onClick={() => setModal('settings')}><Settings2 size={19}/> Sozlamalar</button><div className="local-profile"><span className="profile-circle">S</span><div><strong>Shaxmatsevar</strong><small>Mehmon o‘yinchi</small></div><span className="profile-dot"/></div></div></aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><Home size={16}/><ChevronRight size={14}/><span>O‘ynash</span></div><div className="topbar-right"><span className="local-badge"><span/> Bir qurilmada o‘ynash</span><button className="icon-button" aria-label="Sozlamalar" onClick={() => setModal('settings')}><Settings2 size={19}/></button><span className="profile-circle small">S</span></div></header>
    <main><div className="page-heading"><div><div className="eyebrow"><span/> SHAXMATGA XUSH KELIBSIZ</div><h1>Har yurish — yangi imkoniyat<span>.</span></h1><p>Do‘stingizni taklif qiling. Strategiyangizni sinang. O‘yindan zavqlaning.</p></div><span className="heading-chess"><Swords size={32}/></span></div>
    <div className="game-layout"><section className="board-section"><div className="board-topline"><div><span className="section-dot"/> Shaxmat maydoni</div><span className="time-type"><Clock3 size={13}/>{controls[preset]!.title} · {controls[preset]!.sub}</span></div>{player(flipped ? 'w' : 'b')}
    <div className="board-frame"><div className="chess-board" role="group" aria-label="Shaxmat taxtasi">{squares.map((square,i) => { const p = viewed.get(square); const dark = (i % 8 + Math.floor(i / 8)) % 2 === 1; const target = legal.some(m => m.to === square); const checked = p?.type === 'k' && p.color === viewed.turn() && viewed.isCheck(); return <button key={square} data-testid={`square-${square}`} aria-label={`${square}${p ? ` ${p.color === 'w' ? 'oq' : 'qora'} ${names[p.type]}` : ''}`} aria-pressed={selected === square} onClick={() => squareClick(square)} className={`square ${dark ? 'square-dark' : 'square-light'} ${last?.from === square || last?.to === square ? 'last-move' : ''} ${selected === square ? 'square-selected' : ''} ${checked ? 'in-check' : ''}`}>{i % 8 === 0 && <span className="rank-label">{square[1]}</span>}{i >= 56 && <span className="file-label">{square[0]}</span>}{p && <Piece type={p.type} color={p.color}/>} {hints && target && <span className={p ? 'legal-capture' : 'legal-dot'}/>}</button>; })}</div></div>
    {player(flipped ? 'b' : 'w')}
    <div className="board-toolbar"><div className="board-status"><span className={active ? 'status-dot active' : 'status-dot'}/><span>{review !== null ? `Tarix: ${review}-yurishdan keyin` : status}</span></div><div className="board-tools"><button className="icon-button" title="Taxtani aylantirish" aria-label="Taxtani aylantirish" onClick={() => setFlipped(!flipped)}><ArrowLeftRight size={18}/></button><button className="icon-button" title="Yurish ovozi" aria-label={sound ? 'Ovozni o‘chirish' : 'Ovozni yoqish'} onClick={() => setSound(!sound)}>{sound ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button><button className="icon-button" aria-label="O‘yin haqida" onClick={() => setModal('rules')}><Info size={18}/></button></div></div>
    {notice && <div role="status" className="notice">{notice}<button aria-label="Xabarni yopish" onClick={() => setNotice('')}><X size={14}/></button></div>}
    {session.result && <div className="result-banner" role="status"><Crown size={24}/><div><strong>{session.result.title}</strong><p>{session.result.detail}</p></div><button onClick={start}>Yana o‘ynash <ArrowRight size={16}/></button></div>}
    <div className="board-actions"><button disabled={!active} onClick={() => setModal('draw')}><Handshake size={16}/> Durang taklif qilish</button><button disabled={!active} onClick={() => setModal('resign')}><Flag size={16}/> Taslim bo‘lish</button><button disabled={!history.length || !!session.result} onClick={() => { setSession(s => undoMove(s,Date.now())); setReview(null); setSelected(null); }} aria-label="Oxirgi yurishni bekor qilish"><RotateCcw size={16}/><span>Yurishni qaytarish</span></button></div>
    </section>
    <aside className="right-column"><section className="room-card"><div className="card-heading"><span className="orange-icon"><Users size={19}/></span><div><h2>Do‘st bilan o‘ynang</h2><p>Bitta kod. Ikki o‘yinchi. Cheksiz imkoniyat.</p></div></div><div className="room-tabs"><button className={panel === 'create' ? 'active' : ''} onClick={() => setPanel('create')}><Plus size={16}/> Xona yaratish</button><button className={panel === 'join' ? 'active' : ''} onClick={() => setPanel('join')}><Link2 size={16}/> Kod bilan kirish</button></div>{panel === 'create' ? <><label className="field-label">Vaqt nazorati</label><div className="time-options">{controls.map((p,i) => <button key={p.title} disabled={active} className={preset === i ? 'chosen' : ''} onClick={() => { setPreset(i); setSession(newSession(p.minutes,p.inc)); setReview(null); setSelected(null); }}><Clock3 size={16}/><strong>{p.sub}</strong><span>{p.title}</span></button>)}</div><button className="primary-button" onClick={() => setModal('cloud')}><Plus size={18}/> Xona yaratish <ArrowRight size={18}/></button><div className="cloud-note"><WifiOff size={14}/><span>Onlayn xonalar hali ulanmagan</span></div></> : <form onSubmit={e => { e.preventDefault(); setModal('cloud'); }}><label className="field-label" htmlFor="room-code">Do‘stingiz yuborgan xona kodi</label><input id="room-code" className="code-input" placeholder="Masalan: AB12CD" value={code} maxLength={6} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/><button className="primary-button" type="submit"><Link2 size={18}/> Xonaga kirish <ArrowRight size={18}/></button><div className="cloud-note"><WifiOff size={14}/><span>Lovable Cloud ulanishi kerak</span></div></form>}
    <div className="local-option"><div><Gamepad2 size={18}/><div><strong>Yonma-yon o‘ynaymizmi?</strong><p>Bitta qurilmada, ikki kishi.</p></div></div><button className="secondary-button" data-testid="start-game" disabled={!hydrated} onClick={() => session.started ? setModal('reset') : start()}>{session.started ? 'Yangi o‘yin' : 'O‘yinni boshlash'}<ArrowRight size={16}/></button></div></section>
    <section className="history-card" id="move-history"><div className="history-heading"><h2><History size={18}/> Yurishlar tarixi</h2><span>{history.length} yurish</span></div><div className="history-table"><div className="history-table-head"><span>№</span><span>Oq</span><span>Qora</span></div>{history.length ? <div className="history-scroll">{Array.from({ length: Math.ceil(history.length / 2) },(_,i) => <div className="history-row" key={i}><span>{i+1}.</span>{[i*2,i*2+1].map(n => <button key={n} disabled={!history[n]} className={(review === n+1 || review === null && n === history.length-1) ? 'current-move' : ''} onClick={() => goReview(n+1)}>{history[n]?.san ?? '—'}</button>)}</div>)}</div> : <div className="history-empty"><span><Swords size={26}/></span><strong>Hali yurishlar yo‘q</strong><p>Birinchi yurish sizdan.<br/>O‘yin tarixi shu yerda ko‘rinadi.</p></div>}</div><div className="history-controls"><button aria-label="Boshlang‘ich vaziyat" disabled={!history.length} onClick={() => goReview(0)}><ChevronsLeft size={18}/></button><button aria-label="Oldingi yurish" disabled={!history.length || review === 0} onClick={() => goReview((review ?? history.length)-1)}><ChevronLeft size={18}/></button><button aria-label="Keyingi yurish" disabled={review === null} onClick={() => goReview((review ?? 0)+1)}><ChevronRight size={18}/></button><button aria-label="Oxirgi vaziyat" disabled={review === null} onClick={() => goReview(history.length)}><ChevronsRight size={18}/></button><span/><button aria-label="PGN nusxalash" disabled={!history.length} onClick={copyPgn}>{copied ? <Check size={16}/> : <Copy size={16}/>}</button></div></section>
    <div className="fair-play"><ShieldCheck size={22}/><div><strong>Halol o‘yin. Haqiqiy zavq.</strong><p>Har bir yurish shaxmat qoidalari bo‘yicha tekshiriladi.</p></div></div></aside></div>
    <footer><span>© 2026 Shaxmat Arena</span><span>O‘ylash uchun maydon. <span className="footer-dot">●</span> O‘ynash uchun yaratilgan.</span><button onClick={() => setModal('rules')}>Qoidalar <ArrowRight size={13}/></button></footer></main></div>
    <Dialog open={modal !== null} onOpenChange={open => { if (!open) setModal(null); }}><DialogContent className="arena-dialog"><DialogTitle>{modal === 'rules' ? 'Shaxmat qoidalari' : modal === 'settings' ? 'O‘yin sozlamalari' : modal === 'cloud' ? 'Onlayn ulanish mavjud emas' : modal === 'reset' ? 'Yangi o‘yin boshlansinmi?' : modal === 'draw' ? 'Durangga kelishasizmi?' : 'Taslim bo‘lishni tasdiqlang'}</DialogTitle><DialogDescription>{modal === 'rules' ? 'O‘rganish oson. Mahorat cheksiz.' : modal === 'settings' ? 'O‘yinni o‘zingizga moslang.' : modal === 'cloud' ? 'Kod orqali ikki qurilmani ulash uchun Lovable Cloud yoqilishi kerak.' : modal === 'reset' ? 'Hozirgi o‘yin va yurishlar tarixi o‘chadi.' : modal === 'draw' ? 'Bitta qurilmada o‘ynayapsiz. Faqat ikkala o‘yinchi rozi bo‘lsa tasdiqlang.' : `${chess.turn() === 'w' ? 'Oq' : 'Qora'} donalar taslim bo‘ladi va raqib g‘olib deb e’lon qilinadi.`}</DialogDescription>
    {modal === 'rules' && <div className="rules-content"><p><strong>Maqsad:</strong> raqib shohiga mat qo‘yish. Oq donalar birinchi yuradi.</p><div className="piece-rules">{(['k','q','r','b','n','p'] as const).map(p => <div key={p}><Piece type={p} color="b"/><p><strong>{names[p]}</strong><span>{{ k: 'Bir katak, istalgan yo‘nalishda.', q: 'To‘g‘ri yoki diagonal, istalgan masofaga.', r: 'Gorizontal yoki vertikal yo‘nalishda.', b: 'Diagonal bo‘ylab, o‘z rangidagi kataklarda.', n: '“L” shaklida yuradi va figuralardan oshib o‘tadi.', p: 'Oldinga yuradi, diagonalda oladi. Birinchi yurishda ikki katak mumkin.' }[p]}</span></p></div>)}</div><p><strong>Maxsus yurishlar:</strong> rokirovka, en passant va piyodani farzin, rux, fil yoki otga aylantirish qo‘llab-quvvatlanadi.</p><p><strong>Durang:</strong> pat, yetarli figura yo‘qligi, uch karra takrorlanish yoki 50 yurish qoidasida avtomatik belgilanadi.</p><p><strong>Vaqt:</strong> o‘yin boshlanganda oqning vaqti yuradi. “+” har yurishdan keyin qo‘shiladigan soniyalarni bildiradi. Sahifa yangilansa, mahalliy o‘yin saqlanmaydi.</p></div>}
    {modal === 'settings' && <div className="settings-list"><label><span><strong>Qonuniy yurishlarni ko‘rsatish</strong><small>Tanlangan figura uchun mumkin bo‘lgan kataklar.</small></span><input type="checkbox" checked={hints} onChange={e => setHints(e.target.checked)}/></label><label><span><strong>Yurish ovozi</strong><small>Har yurishda qisqa ovoz eshiting.</small></span><input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)}/></label><button className="secondary-button" onClick={() => { setFlipped(!flipped); setModal(null); }}><ArrowLeftRight size={17}/> Taxtani aylantirish</button></div>}
    {modal === 'cloud' && <><div className="cloud-explanation"><WifiOff size={28}/><p>Hisobda kredit qolmagani sababli Lovable Cloud yoqilmadi. Shu sabab xona yaratish va kod bilan kirish hali ishlamaydi.</p></div><p className="dialog-note">Hozir do‘stingiz bilan bitta qurilmada to‘liq shaxmat o‘ynashingiz mumkin.</p><button className="primary-button" onClick={() => { setModal(null); if (!session.started) start(); }}>Bir qurilmada o‘ynash <ArrowRight size={17}/></button></>}
    {(modal === 'reset' || modal === 'resign' || modal === 'draw') && <div className="confirm-buttons"><button className="secondary-button" onClick={() => setModal(null)}>Bekor qilish</button><button className="primary-button" onClick={confirm}>{modal === 'reset' ? 'Yangi o‘yin' : modal === 'draw' ? 'Ikkalamiz rozimiz' : 'Taslim bo‘lish'}</button></div>}</DialogContent></Dialog>
    <Dialog open={!!promotion} onOpenChange={open => { if (!open) setPromotion(null); }}><DialogContent className="arena-dialog"><DialogTitle>Piyodani qaysi figuraga aylantirasiz?</DialogTitle><DialogDescription>Figurani tanlang. Vaqt hisoblanishi davom etadi.</DialogDescription><div className="promotion-options">{(['q','r','b','n'] as const).map(p => <button key={p} onClick={() => { if (promotion) move(promotion.from,promotion.to,p); }}><Piece type={p} color={chess.turn()}/><span>{names[p]}</span></button>)}</div></DialogContent></Dialog>
  </div>;
}
