import { AlertTriangle, Bell, CalendarClock, ChefHat, ChevronRight, CheckCircle2, CookingPot, CreditCard, MessageSquare, Package, Percent, ShoppingCart, Star, TrendingUp, Bike } from 'lucide-react';
import { useApp } from '../data/store';
import { bucketOrders, marginOf, saleDate, summary, unitCostOf } from '../lib/costing';
import { longDate, peso, todayISO, pct } from '../lib/format';
import { BarChart, Pill } from '../ui/kit';
import { AdminHeader, ChefHero, IconTile } from '../ui/blocks';
import { FireAnim } from '../ui/Anim';
import type { Nav } from './AdminApp';

export function Dashboard({ nav }: { nav: Nav }) {
  const { snap, profile, totalUnread } = useApp(); const today = todayISO();
  const day = summary(snap.orders, snap.expenses, today, today);
  const todayOrders = snap.orders.filter(o => o.status !== 'cancelled' && (o.scheduledDate === today || (o.status === 'delivered' && saleDate(o) === today))).length;   // sales below only count delivered orders
  const open = snap.orders.filter(o => !['delivered', 'cancelled'].includes(o.status));
  const count = (s: string) => snap.orders.filter(o => o.status === s && (s !== 'delivered' || saleDate(o) === today)).length;
  const week = bucketOrders(snap.orders, 'daily', today);
  const cooking = snap.orders.filter(o => o.status === 'preparing');
  const verify = snap.orders.filter(o => o.paymentStatus === 'pending_verification').length;
  const negotiate = snap.orders.filter(o => o.scheduleStatus === 'for_negotiation' && !['cancelled', 'delivered'].includes(o.status)).length;
  const unread = totalUnread;
  const lowMargin = snap.menu.filter(m => { const c = unitCostOf(m.id, snap.recipes, snap.ingredients); return c > 0 && marginOf(m.price, c).marginPct < snap.settings.targetMarginPct * 0.7; });
  const noRecipe = snap.menu.filter(m => !snap.recipes.some(r => r.menuItemId === m.id)).length;

  const alerts = [
    { n: open.filter(o => o.status === 'pending').length, icon: <Bell size={18} />, text: 'new orders waiting', go: () => nav.go({ tab: 'orders' }) },
    { n: verify, icon: <CreditCard size={18} />, text: 'payments to verify', go: () => nav.go({ tab: 'orders' }) },
    { n: negotiate, icon: <CalendarClock size={18} />, text: 'schedule negotiations', go: () => nav.go({ tab: 'schedule' }) },
    { n: unread, icon: <MessageSquare size={18} />, text: 'unread customer messages', go: () => nav.go({ tab: 'more', more: 'messages' }) },
    { n: lowMargin.length, icon: <AlertTriangle size={18} />, text: 'dishes below target margin', go: () => nav.go({ tab: 'more', more: 'costing' }) },
  ].filter(a => a.n > 0);

  return (
    <>
      <AdminHeader nav={nav} />
      <div className="scroll !pt-4">
        <ChefHero kicker={longDate(today)} name={`Good day, ${profile?.fullName.split(' ')[0] || 'Admin'}! 👋`} sub="Let’s make it a great day!" />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="kpi"><div className="flex items-center gap-2"><ShoppingCart size={26} /><small>Orders today</small></div><b>{todayOrders}</b></div>
          <div className="kpi green"><div className="flex items-center gap-2"><span className="text-[24px] font-black leading-none">₱</span><small>Sales today</small></div><b>{peso(day.revenue)}</b></div>
          <div className="kpi blue"><div className="flex items-center gap-2"><TrendingUp size={26} /><small>Gross profit</small></div><b>{peso(day.gross)}</b></div>
          <div className="kpi purple"><div className="flex items-center gap-2"><Percent size={26} /><small>Margin</small></div><b>{pct(day.marginPct)}</b></div>
        </div>

        {alerts.length > 0 && <div className="card mt-4 !p-2">{alerts.map(a => <button key={a.text} onClick={a.go} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-black/5"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-gold">{a.icon}</span><span className="flex-1 text-[14px]"><b>{a.n}</b> {a.text}</span><span className="text-black/30">›</span></button>)}</div>}

        {cooking.length > 0 && (
          <div className="mt-4 overflow-hidden rounded-3xl bg-ink p-4" style={{ background: 'radial-gradient(120% 100% at 0% 0%,#A45B22,#67340F 55%,#4B260F 100%)' }}>
            <div className="text-[11px] font-bold uppercase tracking-[.2em] text-ember">🔥 In the kitchen now</div>
            {cooking.map(o => <button key={o.id} onClick={() => nav.go({ orderId: o.id })} className="mt-2 flex w-full items-center gap-3 text-left"><FireAnim size={72} /><span className="flex-1 text-white"><b className="block text-gold">{o.customerName}</b><small className="text-white/65">{o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</small></span><span className="text-[12px] text-white/50">{o.scheduledTime}</span></button>)}
          </div>
        )}

        <div className="sect"><div><small>Last 7 days</small><h2>Sales Overview</h2></div><button onClick={() => nav.go({ tab: 'reports' })} className="inline-flex items-center text-[12px] font-bold text-gold-dark">View Details <ChevronRight size={14} /></button></div>
        <div className="card"><p className="mb-1 text-right text-[11px] text-[color:var(--muted)]"><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold" />Sales <i className="ml-2 mr-1 inline-block h-2 w-2 rounded-sm bg-[#5A2D12]" />Cost</p><BarChart data={week.map(b => ({ label: b.label, value: b.revenue, value2: b.cogs }))} /></div>

        <div className="sect"><div><small>Right now</small><h2>Order Status</h2></div><button onClick={() => nav.go({ tab: 'orders' })} className="inline-flex items-center text-[12px] font-bold text-gold-dark">View All <ChevronRight size={14} /></button></div>
        <div className="dashboard-status-grid">
          {([['Ongoing', 'ongoing', <ChefHat size={21} />, 'amber'], ['Preparing 🔥', 'preparing', <CookingPot size={21} />, 'orange'], ['Packing 📦', 'packing', <Package size={21} />, 'purple'], ['Delivery 🛵', 'delivery', <Bike size={21} />, 'blue'], ['Delivered ✓', 'delivered', <CheckCircle2 size={21} />, 'green']] as const).map(([l, st, icon, tone]) => (
            <button key={st} onClick={() => nav.go({ tab: 'orders' })} className="dashboard-status-item"><span className="relative"><IconTile tone={tone} size={42}>{icon}</IconTile><i className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#4B260F] px-1 text-[10px] font-extrabold not-italic text-white">{count(st)}</i></span><small className="text-[10px] font-extrabold leading-tight text-center">{l}</small></button>))}
        </div>
        <button onClick={() => nav.go({ tab: 'more', more: 'feedback' })} className="card mt-3 flex w-full items-center gap-3 text-left !p-3"><IconTile tone="amber" size={40}><Star size={20} /></IconTile><span className="flex-1"><b className="block text-[14px]">Delivery Feedback</b><small className="text-[12px] text-[color:var(--muted)]">{snap.feedback.length ? `${(snap.feedback.reduce((a, f) => a + f.rating, 0) / snap.feedback.length).toFixed(1)} avg · ${snap.feedback.length} reviews` : 'No reviews yet'}</small></span><ChevronRight size={18} className="text-black/30" /></button>

        <div className="sect"><div><small>Latest activity</small><h2>Recent Orders</h2></div></div>
        {snap.orders.slice(0, 5).map(o => (
          <button key={o.id} onClick={() => nav.go({ orderId: o.id })} className="order-card mb-2 flex w-full items-center gap-3 p-3 text-left"><div className="min-w-0 flex-1"><small className="text-[11px] font-bold text-[color:var(--muted)]">#{o.code}</small><b className="block truncate">{o.customerName}</b></div><div className="text-right"><b className="block">{peso(o.total)}</b><Pill status={o.status} /></div></button>))}
        {noRecipe > 0 && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-[12.5px] text-amber-900"><b>{noRecipe} dish{noRecipe > 1 ? 'es have' : ' has'} no recipe yet.</b> Add ingredients in Costing so profit numbers are accurate.</p>}
      </div>
    </>
  );
}
