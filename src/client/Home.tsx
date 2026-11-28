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

        <div className="relative mt-4"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40" /><input className="input !pl-10" placeholder="Search menu…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="mt-5 flex items-center gap-3" ref={menuTop}>
          <span className="grid h-[58px] w-[58px] flex-none place-items-center rounded-full bg-gold text-[28px] shadow-lg">🍽️</span>
          <div className="min-w-0 flex-1">
            <small className="block text-[11.5px] font-extrabold uppercase tracking-[.14em] text-gold">Made with love</small>
            <h2 className="font-display text-[28px] font-black leading-tight text-ink">Popular Menu</h2>
            <svg viewBox="0 0 160 8" className="-mt-0.5 h-2 w-[150px]" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5 Q40 1 80 4 T158 3" fill="none" stroke="#F0560E" strokeWidth="3" strokeLinecap="round" /></svg>
          </div>
        </div>
        <div className="-mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1">
          {cats.map(c => (
            <button key={c} onClick={() => setCat(c)} className={'flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-extrabold shadow-sm transition ' + (cat === c ? 'border-gold bg-gold text-white' : 'border-black/5 bg-white text-ink')}>
              {c === 'All' ? <LayoutGrid size={15} /> : <span className="text-[16px] leading-none">{EMOJI[c] ?? '🍴'}</span>}{c}
            </button>))}
        </div>

        {!list.length && <p className="py-10 text-center text-[14px] font-semibold text-[color:var(--muted)]">{snap.menu.length ? 'No dishes match your search.' : 'No dishes available yet — please check back soon.'}</p>}
        <div className="mt-3 flex flex-col gap-3">
          {list.map(m => { const r = ratingOf(m.id); return (
            <article key={m.id} className={'card flex gap-3 overflow-hidden !p-2.5 ' + (m.available ? '' : 'opacity-55')}>
              <button className="flex-none" onClick={() => setView(m)} aria-label={`View ${m.name}`}><StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-[104px] w-[104px] rounded-2xl" alt={m.name} /></button>
              <div className="flex min-w-0 flex-1 flex-col">
                <button className="text-left" onClick={() => setView(m)}><b className="line-clamp-1 font-display text-[17px] leading-tight">{m.name}</b><p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[color:var(--muted)]">{m.description}</p></button>
                {r && <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-[#FFF1D6] px-2 py-0.5 text-[11.5px] font-bold"><Star size={12} className="fill-[#FFB21A] text-[#F29A0E]" />{r.avg.toFixed(1)} <span className="font-medium text-[color:var(--muted)]">({r.n} review{r.n > 1 ? 's' : ''})</span></span>}
                <div className="mt-auto flex items-center justify-between pt-1.5"><b className="text-[18px]">{peso(m.price)}</b>
                  <button disabled={!m.available} className="inline-flex items-center gap-1 rounded-full bg-gold px-3.5 py-1.5 text-[13px] font-bold text-white shadow-md disabled:bg-black/15 disabled:shadow-none" onClick={() => add(m)}>{m.available ? <><ShoppingCart size={13} /> Add</> : 'Sold out'}</button></div>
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
