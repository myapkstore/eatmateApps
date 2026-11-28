import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, ChevronRight, Copy, MapPin, MessageSquare, Phone, Search, Star, Undo2 } from 'lucide-react';
import { useApp } from '../data/store';
import { marginOf } from '../lib/costing';
import { addDays, clock, longDate, peso, prettyDate, todayISO, iso } from '../lib/format';
import { AdminHeader, DeliveredBanner, SAT, Stars, ratingWord } from '../ui/blocks';
import { Calendar, Empty, Pill, Sheet, StoredImage, Tag, TimeChips, TopBar } from '../ui/kit';
import { OrderTracker, STATUS_FLOW, STATUS_LABEL, StatusStage } from '../ui/Anim';
import type { DayInfo, Order, OrderStatus, PayStatus } from '../types';
import type { Nav } from './AdminApp';

const FILTERS: { id: string; label: string; test: (o: Order) => boolean }[] = [
  { id: 'active', label: 'Active', test: o => !['delivered', 'cancelled'].includes(o.status) },
  { id: 'pending', label: 'Pending', test: o => o.status === 'pending' }, { id: 'ongoing', label: 'Ongoing', test: o => o.status === 'ongoing' },
  { id: 'preparing', label: '🔥 Preparing', test: o => o.status === 'preparing' }, { id: 'packing', label: 'Packing', test: o => o.status === 'packing' },
  { id: 'delivery', label: 'Delivery', test: o => o.status === 'delivery' }, { id: 'delivered', label: 'Delivered', test: o => o.status === 'delivered' },
  { id: 'cancelled', label: 'Cancelled', test: o => o.status === 'cancelled' }, { id: 'all', label: 'All', test: () => true },
];
const PAYTONE: Record<PayStatus, ['gold' | 'red' | 'green', string]> = { unpaid: ['gold', 'Unpaid'], pending_verification: ['red', 'Verify payment'], paid: ['green', 'Paid'], refunded: ['red', 'Refunded'] };

export function OrderQueue({ nav }: { nav: Nav }) {
  const { snap } = useApp(); const [f, setF] = useState('active'); const [q, setQ] = useState('');
  const list = useMemo(() => { const t = FILTERS.find(x => x.id === f)!.test; const s = q.trim().toLowerCase(); return snap.orders.filter(o => t(o) && (!s || o.code.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s) || o.mobile.includes(s))).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime)); }, [snap.orders, f, q]);
  return (
    <>
      <AdminHeader nav={nav} />
      <div className="scroll">
        <div className="relative"><Search size={17} className="absolute inset-y-0 left-3.5 my-auto text-black/40" /><input className="input !pl-10" placeholder="Search order #, name, mobile" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">{FILTERS.map(x => <button key={x.id} className={'chip' + (f === x.id ? ' on' : '')} onClick={() => setF(x.id)}>{x.label} <span className="opacity-60">{snap.orders.filter(x.test).length}</span></button>)}</div>
        {!list.length && <Empty icon={<Check size={36} />} text="No orders here." />}
        <div className="mt-3">{list.map(o => {
          const [pt, ptxt] = PAYTONE[o.paymentStatus];
          return (
            <button key={o.id} onClick={() => nav.go({ orderId: o.id })} className="card relative mb-3 block w-full overflow-hidden text-left">
              {o.status === 'preparing' && <span className="absolute inset-x-0 top-0 h-1" style={{ background: 'linear-gradient(90deg,#ff3d00,#ffb52e,#ff3d00)' }} />}
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><small className="text-[11px] font-bold text-[color:var(--muted)]">#{o.code}</small><b className="block truncate text-[15px]">{o.customerName}</b></div><Pill status={o.status} /></div>
              <p className="mt-1 truncate text-[13px] text-black/65">{o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5"><span className="text-[12.5px] font-semibold">{prettyDate(o.scheduledDate)} · {o.scheduledTime}</span>
                {o.scheduleStatus === 'for_negotiation' && <Tag tone="red">For negotiation</Tag>}{o.scheduleStatus === 'requested' && <Tag tone="gold">Schedule requested</Tag>}<Tag tone={pt}>{ptxt}</Tag><b className="ml-auto">{peso(o.total)}</b></div>
            </button>);
        })}</div>
      </div>
    </>
  );
}

function Propose({ o, onClose }: { o: Order; onClose: () => void }) {
  const { repo, run } = useApp(); const [d, setD] = useState(o.proposedDate ?? addDays(o.scheduledDate, 1)); const [t, setT] = useState(o.proposedTime ?? o.scheduledTime);
  const [month, setMonth] = useState(new Date(d + 'T12:00:00')); const [days, setDays] = useState<Map<string, DayInfo>>(new Map());
  const load = (m: Date) => repo.availability(iso(new Date(m.getFullYear(), m.getMonth(), 1)), iso(new Date(m.getFullYear(), m.getMonth() + 1, 0))).then(r => setDays(new Map(r.map(x => [x.day, x])))).catch(() => undefined);
  useEffect(() => { void load(month); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const info = days.get(d); const full = !!info && (info.closed || info.booked >= info.capacity);
  return (
    <Sheet title="Propose new schedule" onClose={onClose}>
      <p className="mb-3 text-[13px] text-[color:var(--muted)]">The customer must accept before anything changes. A proposal does not reserve a slot.</p>
      <Calendar month={month} onMonth={m => { setMonth(m); void load(m); }} days={days} selected={d} onSelect={setD} />
      <div className="mt-3"><TimeChips value={t} onChange={setT} /></div>
      {full && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-[13px] font-semibold text-amber-800">That date is full or closed — pick another.</p>}
      <button className="btn mt-4" disabled={full || d < todayISO()} onClick={async () => { await run(() => repo.proposeReschedule(o.id, d, t), 'Proposal sent to customer'); onClose(); }}>Send proposal · {longDate(d)}, {t}</button>
    </Sheet>
  );
}

export function OrderProcess({ id, nav }: { id: string; nav: Nav }) {
  const { snap, repo, run, toast } = useApp(); const [propose, setPropose] = useState(false);
  const o = snap.orders.find(x => x.id === id); const back = () => nav.go({ orderId: null });
  if (!o) return <><TopBar title="Order" onBack={back} /><div className="scroll"><Empty icon={<Check size={36} />} text="Order not found." /></div></>;
  const idx = STATUS_FLOW.indexOf(o.status); const next = STATUS_FLOW[idx + 1] as OrderStatus | undefined; const prev = STATUS_FLOW[idx - 1] as OrderStatus | undefined; const closed = o.status === 'delivered' || o.status === 'cancelled';
  const blocked = o.status === 'pending' && o.scheduleStatus === 'for_negotiation';
  const rev = o.items.reduce((a, i) => a + i.unitPrice * i.qty, 0); const cost = o.items.reduce((a, i) => a + i.unitCost * i.qty, 0); const m = marginOf(rev, cost);
  const [pt, ptxt] = PAYTONE[o.paymentStatus];
  const verb: Record<string, string> = { ongoing: 'Accept order', preparing: 'Start cooking 🔥', packing: 'Start packing', delivery: 'Out for delivery', delivered: 'Mark delivered' };

  async function advance() {
    if (!next) return;
    await run(async () => {
      if (o!.status === 'pending' && o!.scheduleStatus === 'requested') await repo.confirmSchedule(o!.id);   // accepting confirms the held slot (server re-checks capacity)
      if (next === 'delivered' && o!.paymentMethod !== 'gcash' && o!.paymentStatus === 'unpaid') await repo.setPaymentStatus(o!.id, 'paid');
      await repo.setOrderStatus(o!.id, next);
    }, `${STATUS_LABEL[next]} ✓`);
  }
  const call = o.mobile.replace(/[^\d+]/g, ''); const fb = snap.feedback.find(f => f.orderId === o.id);
  return (
    <>
      <TopBar title={`Order #${o.code.slice(-12)}`} onBack={back} right={<Pill status={o.status} />} />
      <div className="scroll">
        {o.status === 'delivered' ? <DeliveredBanner rating={fb?.rating} showStars /> : <StatusStage status={o.status} />}
        {o.status !== 'cancelled' && <div className="mt-3"><OrderTracker status={o.status} /></div>}

        {!closed && next && <button className="btn mt-3" disabled={blocked} onClick={advance}>{verb[next]} <ChevronRight size={18} /></button>}
        {blocked && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-[13px] font-semibold text-amber-800">This date is full. Confirm the schedule or propose another date before accepting.</p>}
        {!closed && <div className="mt-2 flex gap-2">{prev && o.status !== 'pending' && <button className="btn-line btn-sm" onClick={() => run(() => repo.setOrderStatus(o.id, prev), `Back to ${STATUS_LABEL[prev]}`)}><Undo2 size={15} /> Back a step</button>}
          <button className="btn-danger btn-sm ml-auto" onClick={() => { if (confirm('Cancel this order?')) void run(() => repo.cancelOrder(o.id), 'Order cancelled'); }}>Cancel order</button></div>}

        <div className="card mt-4 flex items-stretch gap-3">
          <div className="min-w-0 flex-1">
            <small className="text-[11px] font-bold uppercase tracking-wider text-[color:var(--muted)]">Customer</small>
            <p className="mt-0.5 truncate font-display text-[22px] font-bold leading-tight">{o.customerName}</p>
            <a href={`tel:${call}`} className="mt-1.5 flex items-center gap-2 text-[14px] font-semibold text-blue-700"><Phone size={15} className="flex-none" />{o.mobile}</a>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`} target="_blank" rel="noreferrer" className="mt-1 flex items-start gap-2 text-[14px]"><MapPin size={15} className="mt-0.5 flex-none" />{o.address}</a>
          </div>
          <div className="flex w-[112px] flex-none flex-col justify-center gap-2">
            <button className="btn-line btn-sm !px-2" onClick={() => { void navigator.clipboard?.writeText(`${o.customerName}\n${o.mobile}\n${o.address}`); toast('Delivery details copied', 'ok'); }}><Copy size={14} /> Copy</button>
            <button className="btn-line btn-sm !px-2" onClick={() => nav.go({ orderId: null, tab: 'more', more: 'messages', thread: o.customerId })}><MessageSquare size={14} /> Message</button>
          </div>
        </div>

        {o.status === 'delivered' && (
          <div className="card mt-3 !border-[#F7DFA6] !bg-[#FFF8E8] !p-3">
            <div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-extrabold leading-tight"><Star size={17} className="flex-none fill-[#FFB21A] text-[#F29A0E]" /><span>Customer Feedback &amp; Ratings</span></span><Tag tone={fb ? 'green' : 'gold'}>{fb ? 'Submitted' : 'Waiting'}</Tag></div>
            {fb ? (<>
              <div className="mt-2 grid grid-cols-[72px_1fr] items-center gap-2">
                <div className="text-center"><span className="block text-[38px] leading-none">{SAT[fb.satisfaction].emoji}</span><small className="mt-1 inline-block rounded-md bg-green-600 px-2 py-px text-[10px] font-extrabold text-white">{SAT[fb.satisfaction].label}</small></div>
                <div className="rounded-2xl bg-white p-2.5 text-center shadow-sm"><Stars value={fb.rating} size={19} /><b className="mt-0.5 block text-[19px] leading-tight">{fb.rating.toFixed(1)} / 5.0</b><i className="text-[15px] font-extrabold not-italic text-gold-dark">{ratingWord(fb.rating)}</i></div>
              </div>
              {fb.comment && <p className="mt-2 rounded-xl bg-[#FFEBD2] p-2.5 text-[13px] italic">“{fb.comment}”</p>}
              <small className="mt-1 block text-right text-[11px] text-[color:var(--muted)]">{prettyDate(fb.createdAt.slice(0, 10))} · {clock(fb.createdAt)}</small>
            </>) : <p className="mt-1 text-[13px] text-[color:var(--muted)]">The customer has not rated this order yet.</p>}
          </div>)}

        <div className="card mt-3"><div className="flex items-center justify-between"><b>Schedule</b><Tag tone={o.scheduleStatus === 'confirmed' ? 'green' : o.scheduleStatus === 'requested' ? 'gold' : 'red'}>{o.scheduleStatus.replace('_', ' ')}</Tag></div>
          <p className="mt-1">{longDate(o.scheduledDate)} · {o.scheduledTime}</p>
          {o.proposedDate && <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-[13px] text-amber-900">Proposed to customer: <b>{longDate(o.proposedDate)} · {o.proposedTime}</b> — waiting for their answer.</p>}
          {!closed && o.scheduleStatus !== 'confirmed' && <div className="mt-3 flex gap-2"><button className="btn btn-sm" onClick={() => run(() => repo.confirmSchedule(o.id), 'Schedule confirmed ✓')}>Confirm schedule</button><button className="btn-line btn-sm" onClick={() => setPropose(true)}><CalendarClock size={15} /> Propose other</button></div>}
          {!closed && o.scheduleStatus === 'confirmed' && <button className="btn-line btn-sm mt-3" onClick={() => setPropose(true)}><CalendarClock size={15} /> Reschedule</button>}</div>

        <div className="card mt-3"><div className="flex items-center justify-between"><b>Payment · {o.paymentMethod === 'cod' ? 'COD' : o.paymentMethod === 'gcash' ? 'GCash' : 'Cash'}</b><Tag tone={pt}>{ptxt}</Tag></div>
          {o.paymentProofPath && <div className="mt-3"><small className="text-[11px] font-bold uppercase text-[color:var(--muted)]">GCash screenshot from customer</small><StoredImage bucket="user-uploads" path={o.paymentProofPath} className="mt-1 max-h-72 w-full rounded-xl bg-black/5" alt="Payment proof" /></div>}
          {o.paymentMethod === 'gcash' && !o.paymentProofPath && o.paymentStatus === 'unpaid' && <p className="mt-2 text-[12.5px] text-[color:var(--muted)]">No screenshot yet. Check your GCash app before marking paid.</p>}
          <div className="mt-3 flex flex-wrap gap-2">{o.paymentStatus !== 'paid' && <button className="btn btn-sm" onClick={() => { if (o.paymentMethod !== 'gcash' || confirm(`Confirm you received ${peso(o.total)} in GCash?`)) void run(() => repo.setPaymentStatus(o.id, 'paid'), 'Marked as paid ✓'); }}>{o.paymentMethod === 'gcash' ? 'Payment verified' : 'Mark paid'}</button>}
            {o.paymentStatus === 'paid' && <button className="btn-line btn-sm" onClick={() => run(() => repo.setPaymentStatus(o.id, 'refunded'), 'Marked refunded')}>Refund</button>}{o.paymentStatus !== 'unpaid' && <button className="btn-line btn-sm" onClick={() => run(() => repo.setPaymentStatus(o.id, 'unpaid'), 'Set to unpaid')}>Set unpaid</button>}</div></div>

        <div className="card mt-3 text-[14px]"><b>Items & profit</b>
          {o.items.map((i, k) => <div key={k} className="mt-2 flex items-center justify-between"><span>{i.name} × {i.qty}<small className="block text-[11px] text-[color:var(--muted)]">cost {peso(i.unitCost)} each</small></span><span className="text-right"><b>{peso(i.unitPrice * i.qty)}</b><small className="block text-[11px] text-green-700">+{peso((i.unitPrice - i.unitCost) * i.qty)}</small></span></div>)}
          <div className="mt-3 flex justify-between border-t pt-2"><span>Delivery fee</span><span>{peso(o.deliveryFee)}</span></div><div className="flex justify-between text-[16px]"><b>Total</b><b>{peso(o.total)}</b></div>
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-ink p-3 text-center text-white"><div><small className="block text-[10px] text-white/55">FOOD COST</small><b>{peso(cost)}</b></div><div><small className="block text-[10px] text-white/55">GROSS PROFIT</small><b className="text-gold">{peso(m.profit + o.deliveryFee)}</b></div><div><small className="block text-[10px] text-white/55">MARGIN</small><b>{m.marginPct.toFixed(0)}%</b></div></div>
          {o.note && <p className="mt-3 rounded-xl bg-black/5 p-2.5 text-[13px]">📝 {o.note}</p>}</div>
      </div>
      {propose && <Propose o={o} onClose={() => setPropose(false)} />}
    </>
  );
}
