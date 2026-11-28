// Shared building blocks for the refreshed client + admin UI (chef hero card, stars, delivered banner, admin top bar).
import { useState, type ReactNode } from 'react';
import { Bell, ChevronDown, LogOut, Settings as Cog, Star } from 'lucide-react';
import chef from '../assets/chef.png';
import { useApp } from '../data/store';
import { Logo, StoredImage } from './kit';
import type { Satisfaction } from '../types';

export const SAT: Record<Satisfaction, { emoji: string; label: string }> = { satisfied: { emoji: '😋', label: 'Satisfied' }, love: { emoji: '😍', label: 'Love' }, good: { emoji: '👍', label: 'Good' } };
export const ratingWord = (r: number) => (r >= 4.8 ? 'Excellent!' : r >= 4 ? 'Great!' : r >= 3 ? 'Good' : r >= 2 ? 'Fair' : 'Poor');

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  return (
    <span className="inline-flex gap-0.5" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map(n => {
        const on = n <= Math.round(value);
        const star = <Star size={size} className={on ? 'fill-[#FFB21A] text-[#F29A0E]' : 'fill-black/5 text-black/20'} strokeWidth={1.8} />;
        return onChange ? <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} className="active:scale-110">{star}</button> : <span key={n}>{star}</span>;
      })}
    </span>
  );
}

/** The chef card: the same banner on the customer Home and the Admin dashboard. Everything sits inside the page padding so edges line up. */
export function ChefHero({ kicker, title, name, sub, badge, imagePath, action }: { kicker: string; title?: string; name: string; sub: string; badge?: ReactNode; imagePath?: string | null; action?: ReactNode; }) {
  return (
    <section className="relative overflow-hidden rounded-[26px]" style={{ background: 'linear-gradient(115deg,#4a2209 0%,#7a3510 38%,#F0560E 100%)', boxShadow: '0 12px 26px rgba(120,45,5,.32)' }}>
      {imagePath && <StoredImage bucket="menu-images" path={imagePath} className="absolute inset-y-0 right-0 h-full w-[62%] opacity-90" alt="" />}
      <div className="absolute inset-0" style={{ background: imagePath ? 'linear-gradient(100deg,#4a2209 0%,rgba(74,34,9,.92) 38%,rgba(122,53,16,.35) 75%,rgba(240,86,14,.15) 100%)' : 'radial-gradient(90% 120% at 100% 0%,rgba(255,194,122,.38),transparent 60%)' }} />
      <div className="relative flex items-end gap-1 pl-2 pr-4">
        <img src={chef} alt="" aria-hidden="true" draggable={false} className="-mb-px h-[158px] w-[130px] flex-none select-none object-contain object-bottom" />
        <div className="min-w-0 flex-1 self-center py-4 text-white">
          {badge && <div className="mb-1.5">{badge}</div>}
          <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#FFC27A]">{kicker}</p>
          {title && <div className="font-display text-[19px] font-bold leading-tight">{title}</div>}
          <div className="break-words font-display text-[25px] font-black italic leading-[1.05] text-white" style={{ textShadow: '0 2px 6px rgba(0,0,0,.35)' }}>{name}</div>
          <p className="mt-1 text-[12px] font-medium leading-tight text-white/85">{sub}</p>
          {action && <div className="mt-2.5">{action}</div>}
        </div>
      </div>
    </section>
  );
}

export function TopRated({ rating, count }: { rating: number; count: number }) {
  if (!count) return null;
  return <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ink shadow"><Star size={12} className="fill-[#FFB21A] text-[#F29A0E]" />{rating.toFixed(1)} <span className="font-semibold text-[color:var(--muted)]">Top Rated</span></span>;
}

export function NotifyBell({ count, onClick }: { count: number; onClick: () => void }) {
  return <button className="iconbtn" aria-label={count ? `${count} notifications` : 'Notifications'} onClick={onClick}><Bell size={18} />{count > 0 && <i className="badge not-italic">{count > 99 ? '99+' : count}</i>}</button>;
}

/** Gradient square icon tile (replaces the cropped mockup PNGs with crisp vector icons). */
export function IconTile({ children, tone = 'orange', size = 40 }: { children: ReactNode; tone?: 'orange' | 'green' | 'blue' | 'purple' | 'dark' | 'amber'; size?: number }) {
  const bg = { orange: 'linear-gradient(145deg,#FF9A3C,#F0560E)', green: 'linear-gradient(145deg,#3ECF72,#1E9B4D)', blue: 'linear-gradient(145deg,#4DA3FF,#2A6FDB)', purple: 'linear-gradient(145deg,#A878FF,#7A45E0)', dark: 'linear-gradient(145deg,#6b3513,#2B1408)', amber: 'linear-gradient(145deg,#FFD27A,#F29A0E)' }[tone];
  return <span className="grid flex-none place-items-center rounded-[14px] text-white shadow-md" style={{ width: size, height: size, background: bg }}>{children}</span>;
}

/** Admin header: logo + name + Admin Panel pill, notification bell and ADMIN dropdown. Logo is unchanged. */
export function AdminBar({ onBell, bell, onSettings }: { onBell: () => void; bell: number; onSettings: () => void }) {
  const { profile, signOut } = useApp(); const [open, setOpen] = useState(false);
  return (
    <header className="topbar !z-[8]">
      <Logo size={40} />
      <div className="min-w-0 flex-1 leading-tight"><h1 className="plain !flex-none !text-[19px]">EatMate Bollima</h1><span className="mt-0.5 inline-block rounded-full bg-gradient-to-r from-[#FF8A2A] to-[#F0560E] px-2.5 py-px text-[10px] font-extrabold uppercase tracking-wider text-white">Admin Panel</span></div>
      <NotifyBell count={bell} onClick={onBell} />
      <div className="relative">
        <button onClick={() => setOpen(!open)} className="flex h-9 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-extrabold tracking-wider text-white">ADMIN <ChevronDown size={14} /></button>
        {open && <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-20 w-48 overflow-hidden rounded-2xl border bg-white p-1.5 shadow-xl" style={{ borderColor: 'var(--line)' }}>
            <p className="truncate px-3 py-1.5 text-[12px] font-semibold text-[color:var(--muted)]">{profile?.fullName || profile?.email}</p>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold active:bg-black/5" onClick={() => { setOpen(false); onSettings(); }}><Cog size={16} /> Settings</button>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold text-red-700 active:bg-red-50" onClick={() => void signOut()}><LogOut size={16} /> Logout</button>
          </div>
        </>}
      </div>
    </header>
  );
}

/** "Delivered" hero (same on customer + admin): chef left, big check + ribbon + stars centre, food right. */
export function DeliveredBanner({ rating }: { rating?: number }) {
  return (
    <div className="relative overflow-hidden rounded-[24px]" style={{ background: 'radial-gradient(110% 120% at 50% 0%,#F0560E 0%,#8a3a10 48%,#3a1a09 100%)', boxShadow: '0 10px 24px rgba(120,45,5,.3)' }}>
      <div className="absolute inset-0 opacity-40" style={{ background: 'conic-gradient(from 0deg at 50% 22%,transparent 0 8%,rgba(255,200,110,.35) 9% 11%,transparent 12% 20%,rgba(255,200,110,.35) 21% 23%,transparent 24% 32%,rgba(255,200,110,.35) 33% 35%,transparent 36% 100%)' }} />
      <div className="relative grid grid-cols-[96px_1fr_70px] items-end">
        <img src={chef} alt="" aria-hidden="true" draggable={false} className="h-[132px] w-[104px] select-none object-contain object-bottom" />
        <div className="px-1 pb-3 pt-3 text-center">
          <span className="pop mx-auto grid h-[58px] w-[58px] place-items-center rounded-full text-[34px] font-black leading-none text-white shadow-xl ring-4 ring-white/80" style={{ background: 'radial-gradient(circle at 35% 30%,#5BE08A,#16A34A)' }}>✓</span>
          <div className="relative mx-auto -mt-2 w-fit -rotate-2 rounded-md px-5 py-0.5 font-display text-[26px] font-black italic leading-tight text-white" style={{ background: 'linear-gradient(180deg,#E8281E,#B80F0A)', boxShadow: '0 4px 10px rgba(0,0,0,.4), 0 0 0 2px rgba(255,255,255,.85)' }}>Delivered</div>
          {rating !== undefined && <div className="mt-1.5 flex justify-center"><Stars value={rating} size={16} /></div>}
          <p className="mt-1 text-[10.5px] font-semibold leading-tight text-white/90">Enjoy your meal! Thank you for ordering.</p>
        </div>
        <div className="pb-4 text-center text-[32px] leading-none drop-shadow-lg" aria-hidden="true">🍗<br /><span className="text-[26px]">🍅</span></div>
      </div>
    </div>
  );
}

import type { Nav } from '../admin/AdminApp';
/** AdminBar wired to the app state: bell shows pending orders + unread messages. */
export function AdminHeader({ nav }: { nav: Nav }) {
  const { snap, totalUnread } = useApp();
  const pending = snap.orders.filter(o => o.status === 'pending').length;
  return <AdminBar bell={pending + totalUnread} onBell={() => (totalUnread ? nav.go({ tab: 'more', more: 'messages', orderId: null }) : nav.go({ tab: 'orders', more: null, orderId: null }))} onSettings={() => nav.go({ tab: 'more', more: 'settings', orderId: null })} />;
}
