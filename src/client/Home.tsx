import { useMemo, useState } from 'react';
import { Bell, Plus, Search, ShoppingBag } from 'lucide-react';
import { useApp } from '../data/store';
import { peso } from '../lib/format';
import { Logo, Sheet, Stepper, StoredImage, TopBar } from '../ui/kit';
import { StatusStage } from '../ui/Anim';
import type { MenuItem, Order } from '../types';

export type Cart = Record<string, number>;
const ACTIVE = ['pending', 'ongoing', 'preparing', 'packing', 'delivery'];

export function Home({ cart, setCart, openCart, openOrder }: { cart: Cart; setCart: (c: Cart) => void; openCart: () => void; openOrder: (o: Order) => void }) {
  const { snap, profile } = useApp();
  const [q, setQ] = useState(''); const [cat, setCat] = useState('All'); const [view, setView] = useState<MenuItem | null>(null);
  const cats = useMemo(() => ['All', ...Array.from(new Set(snap.menu.map(m => m.category)))], [snap.menu]);
  const list = snap.menu.filter(m => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const qty = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = snap.menu.reduce((a, m) => a + m.price * (cart[m.id] || 0), 0);
  const live = snap.orders.find(o => ACTIVE.includes(o.status));
  const add = (m: MenuItem, n = 1) => setCart({ ...cart, [m.id]: Math.min(50, (cart[m.id] || 0) + n) });

  return (
    <>
      <TopBar title="EatMate Bollima" left={<Logo size={36} />} right={<button className="iconbtn" aria-label="Notifications"><Bell size={18} /></button>} />
      <div className="scroll">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-5 text-gold" style={{ background: 'radial-gradient(120% 100% at 100% 0%,#4a3508,#090909 60%)' }}>
          <small className="text-[10px] font-bold tracking-[.2em] text-gold-2">HELLO, {(profile?.fullName.split(' ')[0] ?? '').toUpperCase()}</small>
          <h2 className="mt-1 font-display text-[26px] font-bold leading-tight">Delicious Food<br /><i className="text-gold-2">Delivered to You!</i></h2>
          <span className="absolute -bottom-3 right-1 text-[84px] opacity-90">🍲</span>
        </div>

        {live && <button className="mt-4 block w-full text-left" onClick={() => openOrder(live)}><div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-gold-dark">Your order · tap to track</div><StatusStage status={live.status} compact /></button>}

        <div className="relative mt-4"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40" /><input className="input !pl-10" placeholder="Search menu…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4">{cats.map(c => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>

        <div className="sect"><div><small>Made with love</small><h2>Our Menu</h2></div></div>
        {!list.length && <p className="py-10 text-center text-[14px] text-[color:var(--muted)]">{snap.menu.length ? 'No dishes match your search.' : 'Menu is loading…'}</p>}
        <div className="grid grid-cols-2 gap-3">
          {list.map(m => (
            <article key={m.id} className={'card overflow-hidden !p-0 ' + (m.available ? '' : 'opacity-55')}>
              <button className="block w-full text-left" onClick={() => setView(m)}>
                <StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-28 w-full" alt={m.name} />
                <div className="px-3 pt-2.5"><b className="line-clamp-1 text-[14px]">{m.name}</b><p className="mt-0.5 line-clamp-2 min-h-[30px] text-[11.5px] leading-snug text-[color:var(--muted)]">{m.description}</p></div>
              </button>
              <div className="flex items-center justify-between px-3 pb-3 pt-1"><b className="text-[15px]">{peso(m.price)}</b>
                <button disabled={!m.available} className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1.5 text-[12px] font-bold text-ink disabled:bg-black/15" onClick={() => add(m)}>{m.available ? <><Plus size={13} /> Add</> : 'Sold out'}</button></div>
            </article>
          ))}
        </div>
      </div>

      {qty > 0 && <button className="absolute inset-x-4 bottom-[76px] z-10 flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-gold shadow-2xl ring-1 ring-gold/50" style={{ marginBottom: 'env(safe-area-inset-bottom)' }} onClick={openCart}>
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
