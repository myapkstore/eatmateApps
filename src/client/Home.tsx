import { useMemo, useRef, useState } from 'react';
import { LayoutGrid, Plus, Search, Star, ShoppingBag, ShoppingCart } from 'lucide-react';
import { useApp } from '../data/store';
import { EMOJI, peso } from '../lib/format';
import { Logo, Sheet, Stepper, StoredImage, TopBar } from '../ui/kit';
import { StatusStage } from '../ui/Anim';
import chef from '../assets/chef.png';
import { NotifyBell } from '../ui/blocks';
import type { MenuItem, Order } from '../types';

export type Cart = Record<string, number>;
const ACTIVE = ['pending', 'ongoing', 'preparing', 'packing', 'delivery'];

export function Home({ cart, setCart, openCart, openOrder, openChat }: { cart: Cart; setCart: (c: Cart) => void; openCart: () => void; openOrder: (o: Order) => void; openChat: () => void }) {
  const { snap, profile, unread } = useApp();
  const ratingOf = (id: string) => { const rs = snap.feedback.filter(f => snap.orders.find(o => o.id === f.orderId)?.items.some(i => i.menuItemId === id)); return rs.length ? { avg: rs.reduce((a, f) => a + f.rating, 0) / rs.length, n: rs.length } : null; };
  const avg = snap.feedback.length ? snap.feedback.reduce((a, f) => a + f.rating, 0) / snap.feedback.length : 0;
  const menuTop = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(''); const [cat, setCat] = useState('All'); const [view, setView] = useState<MenuItem | null>(null);
  const cats = useMemo(() => ['All', ...Array.from(new Set(snap.menu.map(m => m.category)))], [snap.menu]);
  const list = snap.menu.filter(m => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const qty = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = snap.menu.reduce((a, m) => a + m.price * (cart[m.id] || 0), 0);
  const live = snap.orders.find(o => ACTIVE.includes(o.status));
  const firstName = (profile?.fullName.split(' ')[0] || 'Friend').replace(/^./, c => c.toUpperCase());
  const goMenu = () => menuTop.current?.scrollIntoView({ behavior: 'smooth' });
  const add = (m: MenuItem, n = 1) => setCart({ ...cart, [m.id]: Math.min(50, (cart[m.id] || 0) + n) });

  return (
    <>
      <TopBar title="EatMate Bollima" left={<Logo size={36} />} right={<NotifyBell count={profile ? unread(profile.id) : 0} onClick={openChat} />} />
      <div className="scroll">
        {snap.settings.bannerPath ? (
          <div className="relative min-h-[120px] overflow-hidden rounded-[22px] bg-[#FFE7C9]" style={{ border: '1px solid #F7DFA6', boxShadow: '0 6px 16px rgba(190,120,20,.18)' }}>
            <StoredImage bucket="menu-images" path={snap.settings.bannerPath} className="block h-auto w-full" alt="EatMate banner" />
            <button onClick={goMenu} className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[16px] font-extrabold italic text-white active:scale-[.97]" style={{ background: 'linear-gradient(180deg,#F2362B,#B80F0A)', border: '2.5px solid #fff', boxShadow: '0 0 0 5px rgba(255,255,255,.55), 0 0 22px 6px rgba(255,255,255,.65), 0 10px 20px rgba(90,8,4,.55)', textShadow: '0 1px 2px rgba(0,0,0,.4)' }}>
              <ShoppingCart size={22} strokeWidth={2.6} /> Order Now!
            </button>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-[28px] p-5 text-white" style={{ background: 'linear-gradient(135deg,#FF9A3C,#F0560E)', boxShadow: '0 12px 28px rgba(240,86,14,.35)', minHeight: 170 }}>
            <div className="relative">
              <h2 className="max-w-[230px] font-display text-[25px] font-bold leading-tight">{snap.settings.bannerTitle}</h2>
              <p className="mt-1 max-w-[230px] text-[12.5px] font-semibold text-white/90">{snap.settings.bannerSubtitle}</p>
              <button className="btn-white btn-sm mt-3" onClick={goMenu}>Order Now →</button>
            </div>
            <span className="absolute -bottom-3 -right-2 text-[96px] drop-shadow-xl">🍔</span><span className="absolute right-[88px] top-3 text-[38px]">🍗</span>
          </div>
        )}

        <div className="relative mt-4 flex items-center overflow-visible rounded-[22px] py-3 pl-1 pr-4" style={{ background: 'linear-gradient(100deg,#FFF3CF 0%,#FFE9B8 55%,#FFF4DA 100%)', border: '1px solid #F7DFA6', boxShadow: '0 6px 16px rgba(190,120,20,.14)' }}>
          <img src={chef} alt="" aria-hidden="true" className="-my-4 h-auto w-[142px] flex-none select-none" draggable={false} />
          <div className="relative min-w-0 flex-1 pl-1 text-center">
            <div className="font-display text-[22px] font-bold leading-none text-ink">Welcome back,</div>
            <div className="relative mx-auto mt-0.5 inline-block font-display text-[40px] font-black italic leading-none text-[#D91E18]" style={{ textShadow: '0 2px 0 rgba(255,255,255,.7)' }}>
              {firstName}!
              <svg viewBox="0 0 120 8" className="absolute -bottom-1 left-1 h-2 w-[92%]" preserveAspectRatio="none"><path d="M2 5 Q30 1 60 4 T118 3" fill="none" stroke="#F5B71B" strokeWidth="3" strokeLinecap="round" /></svg>
            </div>
            <p className="mt-2 text-[12px] font-medium italic leading-tight text-ink/80">Craving something delicious today?</p>
          </div>
          <svg viewBox="0 0 24 24" className="absolute bottom-2 right-3 h-6 w-6" fill="none" stroke="#D91E18" strokeWidth="2.2" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.600-7 10-7 10z" /></svg>
        </div>

        {live && <button className="mt-4 block w-full text-left" onClick={() => openOrder(live)}><div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-gold-dark">Your order · tap to track</div><StatusStage status={live.status} compact /></button>}

        <div className="relative mt-4"><Search size={17} className="absolute inset-y-0 left-3.5 my-auto text-black/40" /><input className="input !pl-10" placeholder="Search menu…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="mt-5 flex items-center gap-3.5" ref={menuTop}>
          <span className="grid h-[78px] w-[78px] flex-none place-items-center rounded-full shadow-xl" style={{ background: 'radial-gradient(circle at 30% 25%,#FF9A3C,#F0560E 75%)' }}>
            <svg viewBox="0 0 48 48" className="h-[46px] w-[46px]" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="10" fill="rgba(255,255,255,.18)" /><circle cx="24" cy="24" r="6" /><path d="M8 8v9a3 3 0 0 0 3 3v20M14 8v12M11 8v12" /><path d="M40 8c-4 2-6 7-6 12 0 3 2 4 4 4h2v16" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between"><small className="text-[12px] font-extrabold uppercase tracking-[.1em] text-gold">Made with love</small>
              <svg viewBox="0 0 40 30" className="h-7 w-9 flex-none" aria-hidden="true"><path d="M12 26s-9-5.5-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.500-9 12-9 12z" fill="#FF8A2A" /><path d="M27 22s-6.500-4-6.500-8.500a3.600 3.600 0 0 1 6.500-2.200 3.600 3.600 0 0 1 6.500 2.200C33.500 18 27 22 27 22z" fill="#F0560E" opacity=".85" /></svg></div>
            <h2 className="font-display text-[34px] font-black leading-[1.05] text-ink">Popular Menu</h2>
            <svg viewBox="0 0 220 10" className="-mt-0.5 h-2.5 w-[88%]" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7 Q55 1 110 5 T218 3" fill="none" stroke="#F0560E" strokeWidth="3.4" strokeLinecap="round" /></svg>
          </div>
        </div>
        <div className="-mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 pb-1.5">
          {cats.map(c => (
            <button key={c} onClick={() => setCat(c)} className={'flex flex-none items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-extrabold shadow-md transition active:scale-95 ' + (cat === c ? 'border-transparent text-white' : 'border-[#F1DFC6] bg-white text-ink')} style={cat === c ? { background: 'linear-gradient(180deg,#FF8A2A,#F0560E)' } : undefined}>
              {c === 'All' ? <LayoutGrid size={19} strokeWidth={2.6} /> : <span className="text-[21px] leading-none">{EMOJI[c] ?? '🍴'}</span>}{c}
            </button>))}
        </div>

        {!list.length && <p className="py-10 text-center text-[14px] font-semibold text-[color:var(--muted)]">{snap.menu.length ? 'No dishes match your search.' : 'No dishes available yet — please check back soon.'}</p>}
        <div className="mt-3 flex flex-col gap-3.5">
          {list.map(m => { const r = ratingOf(m.id); return (
            <article key={m.id} className={'flex gap-3 overflow-hidden rounded-[24px] border bg-white p-2.5 ' + (m.available ? '' : 'opacity-55')} style={{ borderColor: '#F1DFC6', boxShadow: '0 8px 20px rgba(150,90,20,.12)' }}>
              <button className="flex-none self-stretch" onClick={() => setView(m)} aria-label={`View ${m.name}`}><StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-full min-h-[142px] w-[132px] rounded-[18px]" alt={m.name} /></button>
              <div className="flex min-w-0 flex-1 flex-col py-0.5">
                <button className="text-left" onClick={() => setView(m)}><b className="line-clamp-2 font-display text-[21px] font-black leading-tight">{m.name}</b><p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-ink/75">{m.description}</p></button>
                <span className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full bg-[#FFF0D6] px-2.5 py-1 text-[12.5px] font-extrabold"><Star size={14} className="fill-[#F29A0E] text-[#F29A0E]" />{r ? <>{r.avg.toFixed(1)} <span className="font-medium text-ink/70">({r.n} review{r.n > 1 ? 's' : ''})</span></> : <span className="font-semibold text-ink/60">New</span>}</span>
                <div className="mt-auto flex items-center justify-between gap-2 pt-2"><b className="font-display text-[22px] font-black leading-none">{peso(m.price)}</b>
                  <button disabled={!m.available} className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-[15px] font-extrabold text-white shadow-lg active:scale-95 disabled:!bg-black/15 disabled:shadow-none" style={{ background: 'linear-gradient(180deg,#FF8A2A,#F0560E)' }} onClick={() => add(m)}>{m.available ? <><ShoppingCart size={16} strokeWidth={2.6} /> Add</> : 'Sold out'}</button></div>
              </div>
            </article>); })}
        </div>
      </div>

      {qty > 0 && <button className="absolute inset-x-4 bottom-[92px] z-10 flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-gold shadow-2xl ring-1 ring-gold/50" style={{ marginBottom: 'env(safe-area-inset-bottom)' }} onClick={openCart}>
        <ShoppingBag size={20} /><b>View cart</b><span className="grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1 text-[12px] font-extrabold text-ink">{qty}</span><b className="ml-auto">{peso(total)}</b></button>}

      {view && (
        <Sheet title={view.name} onClose={() => setView(null)}>
          <StoredImage bucket="menu-images" path={view.imagePath} category={view.category} className="h-52 w-full rounded-2xl" alt={view.name} />
          <div className="mt-3 flex items-center justify-between"><b className="text-[22px]">{peso(view.price)}</b>{!view.available && <span className="pill p-red">Sold out</span>}</div>
          <p className="mt-2 text-[14px] leading-relaxed text-black/70">{view.description || 'Freshly prepared for you.'}</p>
          <div className="mt-5 flex items-center gap-4"><Stepper value={cart[view.id] || 1} min={1} onChange={n => setCart({ ...cart, [view.id]: n })} /><button className="btn" disabled={!view.available} onClick={() => { if (!cart[view.id]) add(view); setView(null); }}>Add to Cart</button></div>
        </Sheet>
      )}
    </>
  );
}
