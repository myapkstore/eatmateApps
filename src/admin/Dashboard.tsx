import { AlertTriangle, Bell, CalendarClock, CreditCard, MessageSquare } from 'lucide-react';
import { useApp } from '../data/store';
import { bucketOrders, marginOf, summary, unitCostOf } from '../lib/costing';
import { longDate, peso, todayISO, pct } from '../lib/format';
import { BarChart, Logo, Pill, TopBar } from '../ui/kit';
import { FireAnim } from '../ui/Anim';
import type { Nav } from './AdminApp';

export function Dashboard({ nav }: { nav: Nav }) {
  const { snap, profile } = useApp(); const today = todayISO();
  const day = summary(snap.orders, snap.expenses, today, today);
  const open = snap.orders.filter(o => !['delivered', 'cancelled'].includes(o.status));
  const count = (s: string) => snap.orders.filter(o => o.status === s && (s !== 'delivered' || o.scheduledDate === today)).length;
  const week = bucketOrders(snap.orders, 'daily', today);
  const cooking = snap.orders.filter(o => o.status === 'preparing');
  const verify = snap.orders.filter(o => o.paymentStatus === 'pending_verification').length;
  const negotiate = snap.orders.filter(o => o.scheduleStatus === 'for_negotiation' && !['cancelled', 'delivered'].includes(o.status)).length;
  const lastBy = new Map<string, string>(); snap.messages.forEach(m => lastBy.set(m.customerId, m.senderRole));
  const unread = [...lastBy.values()].filter(r => r === 'client').length;
  const lowMargin = snap.menu.filter(m => { const c = unitCostOf(m.id, snap.recipes, snap.ingredients); return c > 0 && marginOf(m.price, c).marginPct < snap.settings.targetMarginPct * 0.7; });
  const noRecipe = snap.menu.filter(m => !snap.recipes.some(r => r.menuItemId === m.id)).length;

  const alerts = [
    { n: open.filter(o => o.status === 'pending').length, icon: <Bell size={18} />, text: 'new orders waiting', go: () => nav.go({ tab: 'orders' }) },
    { n: verify, icon: <CreditCard size={18} />, text: 'payments to verify', go: () => nav.go({ tab: 'orders' }) },
    { n: negotiate, icon: <CalendarClock size={18} />, text: 'schedule negotiations', go: () => nav.go({ tab: 'schedule' }) },
    { n: unread, icon: <MessageSquare size={18} />, text: 'customers awaiting reply', go: () => nav.go({ tab: 'more', more: 'messages' }) },
    { n: lowMargin.length, icon: <AlertTriangle size={18} />, text: 'dishes below target margin', go: () => nav.go({ tab: 'more', more: 'costing' }) },
  ].filter(a => a.n > 0);

  return (
    <>
      <TopBar title="Dashboard" left={<Logo size={36} />} right={<span className="pill !bg-gold !text-ink">ADMIN</span>} />
      <div className="scroll">
        <p className="text-[12px] font-bold uppercase tracking-widest text-gold-dark">{longDate(today)}</p>
        <h2 className="font-display text-[24px] font-bold">Good day, {profile?.fullName.split(' ')[0] || 'Admin'} ✦</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="kpi"><small>Orders today</small><b>{day.orders}</b></div><div className="kpi"><small>Sales today</small><b>{peso(day.revenue)}</b></div>
          <div className="kpi dark"><small className="!text-white/60">Gross profit</small><b>{peso(day.gross)}</b></div><div className="kpi dark"><small className="!text-white/60">Margin</small><b>{pct(day.marginPct)}</b></div>
        </div>

        {alerts.length > 0 && <div className="card mt-4 !p-2">{alerts.map(a => <button key={a.text} onClick={a.go} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-black/5"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-gold">{a.icon}</span><span className="flex-1 text-[14px]"><b>{a.n}</b> {a.text}</span><span className="text-black/30">›</span></button>)}</div>}

        {cooking.length > 0 && (
          <div className="mt-4 overflow-hidden rounded-3xl bg-ink p-4" style={{ background: 'radial-gradient(120% 100% at 0% 0%,#4a2a07,#0c0c0c 65%)' }}>
            <div className="text-[11px] font-bold uppercase tracking-[.2em] text-ember">🔥 In the kitchen now</div>
            {cooking.map(o => <button key={o.id} onClick={() => nav.go({ orderId: o.id })} className="mt-2 flex w-full items-center gap-3 text-left"><FireAnim size={72} /><span className="flex-1 text-white"><b className="block text-gold">{o.customerName}</b><small className="text-white/65">{o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</small></span><span className="text-[12px] text-white/50">{o.scheduledTime}</span></button>)}
          </div>
        )}

        <div className="sect"><div><small>Last 7 days</small><h2>Sales Overview</h2></div><span className="text-[11px] text-[color:var(--muted)]"><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold" />Sales <i className="ml-2 mr-1 inline-block h-2 w-2 rounded-sm bg-ink" />Cost</span></div>
        <div className="card"><BarChart data={week.map(b => ({ label: b.label, value: b.revenue, value2: b.cogs }))} /></div>

        <div className="sect"><div><small>Right now</small><h2>Order Status</h2></div></div>
        <div className="grid grid-cols-3 gap-2.5">
          {[['Pending', 'pending', '#fff3d6'], ['Ongoing', 'ongoing', '#dcebff'], ['Preparing', 'preparing', '#ffe3cf'], ['Packing', 'packing', '#f3e5ff'], ['Delivery', 'delivery', '#d8f3ff'], ['Delivered', 'delivered', '#d9f5e1']].map(([l, s, bg]) => (
            <button key={s} onClick={() => nav.go({ tab: 'orders' })} className="rounded-2xl p-3 text-center" style={{ background: bg }}><b className="block text-[22px]">{count(s)}</b><small className="text-[11px] font-bold opacity-70">{l}</small></button>))}
        </div>

        <div className="sect"><div><small>Latest activity</small><h2>Recent Orders</h2></div></div>
        {snap.orders.slice(0, 5).map(o => (
          <button key={o.id} onClick={() => nav.go({ orderId: o.id })} className="card mb-2 flex w-full items-center gap-3 text-left !p-3"><div className="min-w-0 flex-1"><small className="text-[11px] font-bold text-[color:var(--muted)]">#{o.code}</small><b className="block truncate">{o.customerName}</b></div><div className="text-right"><b className="block">{peso(o.total)}</b><Pill status={o.status} /></div></button>))}
        {noRecipe > 0 && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-[12.5px] text-amber-900"><b>{noRecipe} dish{noRecipe > 1 ? 'es have' : ' has'} no recipe yet.</b> Add ingredients in Costing so profit numbers are accurate.</p>}
      </div>
    </>
  );
}
