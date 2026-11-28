import { useMemo, useRef, useState } from 'react';
import { Plus, Search, ShoppingBag, ShoppingCart } from 'lucide-react';
import { useApp } from '../data/store';
import { EMOJI, peso } from '../lib/format';
import { Logo, Sheet, Stepper, StoredImage, TopBar } from '../ui/kit';
import { StatusStage } from '../ui/Anim';
import { ChefHero, NotifyBell, TopRated } from '../ui/blocks';
import type { MenuItem, Order } from '../types';

export type Cart = Record<string, number>;
const ACTIVE = ['pending', 'ongoing', 'preparing', 'packing', 'delivery'];

export function Home({ cart, setCart, openCart, openOrder, openChat }: { cart: Cart; setCart: (c: Cart) => void; openCart: () => void; openOrder: (o: Order) => void; openChat: () => void }) {
  const { snap, profile, unread } = useApp();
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
      <div className="scroll !pt-4">
        <ChefHero kicker="Welcome back," name={`${firstName}!`} sub="Craving something delicious today?" imagePath={snap.settings.bannerPath}
          badge={<TopRated rating={avg} count={snap.feedback.length} />}
          action={<button onClick={goMenu} className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-extrabold italic text-white active:scale-[.97]" style={{ background: 'linear-gradient(180deg,#F2362B,#B80F0A)', border: '2px solid #fff', boxShadow: '0 6px 14px rgba(90,8,4,.5)' }}><ShoppingCart size={16} strokeWidth={2.6} /> Order Now!</button>} />

        {live && <button className="mt-4 block w-full text-left" onClick={() => openOrder(live)}><div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-gold-dark">Your order · tap to track</div><StatusStage status={live.status} compact /></button>}

        <div className="relative mt-4"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40" /><input className="input !pl-10" placeholder="Search menu…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="mt-5 flex items-center gap-4" ref={menuTop}>
          <button onClick={() => setCat('All')} className="flex flex-none flex-col items-center gap-1.5" aria-label="All">
            <span className={'grid h-[68px] w-[68px] place-items-center rounded-full bg-gold text-[32px] shadow-lg transition ' + (cat === 'All' ? 'ring-4 ring-gold/25' : 'opacity-80')}>🍽️</span>
            <span className={'h-[3px] w-12 rounded-full ' + (cat === 'All' ? 'bg-gold' : 'bg-transparent')} />
            <span className="-mt-1 text-[12px] font-extrabold text-gold-dark">All</span>
          </button>
          <div className="min-w-0 flex-1">
            <small className="block text-[12px] font-extrabold uppercase tracking-[.14em] text-gold">Made with love</small>
            <h2 className="font-display text-[32px] font-black leading-tight text-ink">Popular Menu</h2>
          </div>
        </div>
        {cats.length > 1 && <div className="-mx-4 mt-3 flex gap-3.5 overflow-x-auto px-4 pb-1">{cats.filter(c => c !== 'All').map(c => (
          <button key={c} onClick={() => setCat(c)} className="flex flex-none flex-col items-center gap-1.5">
            <span className={'grid h-[52px] w-[52px] place-items-center rounded-full text-[24px] shadow-md transition ' + (cat === c ? 'bg-gold ring-4 ring-gold/25' : 'bg-white')}>{EMOJI[c] ?? '🍴'}</span>
            <span className={'text-[12px] font-extrabold ' + (cat === c ? 'text-gold-dark' : 'text-[#6b4a33]')}>{c}</span>
          </button>))}</div>}

        {!list.length && <p className="py-10 text-center text-[14px] font-semibold text-[color:var(--muted)]">{snap.menu.length ? 'No dishes match your search.' : 'No dishes available yet — please check back soon.'}</p>}
        <div className="grid grid-cols-2 gap-3">
          {list.map(m => (
            <article key={m.id} className={'card overflow-hidden !p-0 ' + (m.available ? '' : 'opacity-55')}>
              <button className="block w-full text-left" onClick={() => setView(m)}>
                <StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-28 w-full" alt={m.name} />
                <div className="px-3 pt-2.5"><b className="line-clamp-1 text-[14px]">{m.name}</b><p className="mt-0.5 line-clamp-2 min-h-[30px] text-[11.5px] leading-snug text-[color:var(--muted)]">{m.description}</p></div>
              </button>
              <div className="flex items-center justify-between px-3 pb-3 pt-1"><b className="text-[15px]">{peso(m.price)}</b>
                <button disabled={!m.available} className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1.5 text-[12px] font-bold text-white shadow-md disabled:bg-black/15 disabled:shadow-none" onClick={() => add(m)}>{m.available ? <><Plus size={13} /> Add</> : 'Sold out'}</button></div>
            </article>
          ))}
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
