import { useState } from 'react';
import { CalendarDays, Clock, Loader2, MessageCircle, ReceiptText, WifiOff } from 'lucide-react';
import { useApp } from '../data/store';
import { commitMedia } from '../lib/media';
import { longDate, peso, prettyDate, clock } from '../lib/format';
import { Empty, ImagePicker, Pill, Tag, TopBar } from '../ui/kit';
import { OrderTracker, STATUS_FLOW, STATUS_LABEL, StatusStage } from '../ui/Anim';
import type { Order, PayStatus } from '../types';

const SCHED = { requested: ['gold', 'Requested'], confirmed: ['green', 'Confirmed'], for_negotiation: ['red', 'For Negotiation'] } as const;
const PAYTXT: Record<PayStatus, [string, 'gold' | 'red' | 'green']> = { unpaid: ['Unpaid', 'gold'], pending_verification: ['Verifying payment', 'gold'], paid: ['Paid', 'green'], refunded: ['Refunded', 'red'] };

export function Orders({ onOpen }: { onOpen: (o: Order) => void }) {
  const { snap, drafts } = useApp();
  return (
    <>
      <TopBar title="My Orders" />
      <div className="scroll">
        {drafts.map(d => (
          <div key={d.draft.key} className="card mb-3 !border-dashed !border-gold">
            <div className="flex items-center gap-2 text-[12px] font-bold text-gold-dark"><WifiOff size={14} /> WAITING FOR CONNECTION</div>
            <b className="mt-1 block">{d.summary}</b><div className="mt-1 text-[13px] text-[color:var(--muted)]">{prettyDate(d.draft.date)} · {d.draft.time} · {peso(d.total)}</div>
            <p className="mt-1 text-[12px] text-[color:var(--muted)]">Not confirmed yet — it will be sent automatically when you’re back online.</p>
          </div>
        ))}
        {!snap.orders.length && !drafts.length && <Empty icon={<ReceiptText size={40} />} text="No orders yet. Your delicious history will show up here." />}
        {snap.orders.map(o => {
          const idx = STATUS_FLOW.indexOf(o.status);
          return (
            <button key={o.id} className="card mb-3 block w-full text-left" onClick={() => onOpen(o)}>
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><small className="text-[11px] font-bold text-[color:var(--muted)]">#{o.code}</small><b className="mt-0.5 block truncate">{o.items.map(i => `${i.name} × ${i.qty}`).join(', ')}</b></div><Pill status={o.status} /></div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-black/65"><span className="inline-flex items-center gap-1"><CalendarDays size={13} />{prettyDate(o.scheduledDate)}</span><span className="inline-flex items-center gap-1"><Clock size={13} />{o.scheduledTime}</span><b className="ml-auto text-ink">{peso(o.total)}</b></div>
              {o.status !== 'cancelled' && <div className="mt-3 flex gap-1">{STATUS_FLOW.map((s, i) => <i key={s} className={'h-1.5 flex-1 rounded-full ' + (i <= idx ? (s === 'preparing' ? 'bg-ember' : 'bg-gold') : 'bg-black/10')} />)}</div>}
              {o.proposedDate && <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12px] font-bold text-amber-800">The store proposed a new schedule — tap to respond</p>}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function OrderDetail({ id, onBack, onChat }: { id: string; onBack: () => void; onChat: () => void }) {
  const { snap, repo, run, toast } = useApp();
  const o = snap.orders.find(x => x.id === id); const [busy, setBusy] = useState(false); const [proof, setProof] = useState<string | null>(null);
  if (!o) return <><TopBar title="Order" onBack={onBack} /><div className="scroll"><Empty icon={<ReceiptText size={40} />} text="Order not found." /></div></>;
  const idx = STATUS_FLOW.indexOf(o.status); const [sTone, sText] = SCHED[o.scheduleStatus]; const [pText, pTone] = PAYTXT[o.paymentStatus];
  const mine = snap.messages.filter(m => m.orderId === o.id).length;

  async function sendProof(path: string | null) {
    setProof(path); if (!path) return; setBusy(true);
    try { await commitMedia(repo, 'user-uploads', path); await repo.attachProof(o!.id, path); toast('Screenshot sent. The store will verify your payment.', 'ok'); setProof(null); }
    catch (e) { toast(e instanceof Error ? e.message : 'Upload failed', 'err'); } finally { setBusy(false); }
  }

  return (
    <>
      <TopBar title={`Order #${o.code.slice(-12)}`} onBack={onBack} />
      <div className="scroll">
        <StatusStage status={o.status} />
        {o.status !== 'cancelled' && <div className="mt-3"><OrderTracker status={o.status} /></div>}
        {o.status !== 'cancelled' && (
          <div className="card mt-3">
            {STATUS_FLOW.map((s, i) => (
              <div key={s} className="flex items-center gap-3 py-1.5">
                <span className={'grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold ' + (i < idx ? 'bg-gold text-white' : i === idx ? 'bg-ink text-gold ring-2 ring-gold' : 'bg-black/10 text-black/40')}>{i < idx ? '✓' : i + 1}</span>
                <span className={i === idx ? 'font-bold' : i < idx ? '' : 'text-black/40'}>{STATUS_LABEL[s]}{s === 'preparing' && i === idx ? ' 🔥' : ''}</span>
              </div>
            ))}
          </div>
        )}

        <div className="card mt-3">
          <div className="flex items-center justify-between"><b>Schedule</b><Tag tone={sTone}>{sText}</Tag></div>
          <p className="mt-1 text-[14px]">{longDate(o.scheduledDate)} · {o.scheduledTime}</p>
          {o.proposedDate && (
            <div className="mt-3 rounded-xl bg-amber-50 p-3">
              <b className="text-amber-900">The store proposed:</b><p className="text-[14px]">{longDate(o.proposedDate)} · {o.proposedTime}</p>
              <div className="mt-2 flex gap-2"><button className="btn btn-sm" onClick={() => run(() => repo.respondReschedule(o.id, true), 'New schedule confirmed ✓')}>Accept</button><button className="btn-line btn-sm" onClick={() => run(() => repo.respondReschedule(o.id, false), 'Proposal declined')}>Decline</button></div>
              <p className="mt-2 text-[11.5px] text-amber-900/70">Nothing changes until you accept. Accepting re-checks availability.</p>
            </div>
          )}
          {o.scheduleStatus === 'for_negotiation' && !o.proposedDate && <p className="mt-2 text-[12.5px] text-[color:var(--muted)]">That date was full. The store will message you with another time.</p>}
        </div>

        <div className="card mt-3">
          <div className="flex items-center justify-between"><b>Payment · {o.paymentMethod === 'cod' ? 'Cash on Delivery' : o.paymentMethod === 'gcash' ? 'GCash' : 'Cash'}</b><Tag tone={pTone}>{pText}</Tag></div>
          {o.paymentMethod === 'gcash' && o.paymentStatus === 'unpaid' && o.status !== 'cancelled' && (
            <div className="mt-3"><p className="mb-2 text-[12.5px] text-[color:var(--muted)]">Send {peso(o.total)} to {snap.settings.gcashNumber || 'the store'} then attach your screenshot.</p>{busy ? <Loader2 className="animate-spin text-gold" /> : <ImagePicker bucket="user-uploads" ownerFolder={o.customerId} value={proof} onChange={sendProof} label="Attach screenshot" />}</div>
          )}
        </div>

        <div className="card mt-3 text-[14px]">
          <b>Items</b>
          {o.items.map((i, k) => <div key={k} className="mt-2 flex justify-between"><span>{i.name} × {i.qty}</span><span>{peso(i.unitPrice * i.qty)}</span></div>)}
          <div className="mt-3 flex justify-between border-t pt-2"><span>Delivery fee</span><span>{peso(o.deliveryFee)}</span></div>
          <div className="mt-1 flex justify-between text-[17px]"><b>Total</b><b>{peso(o.total)}</b></div>
          <p className="mt-2 text-[11.5px] text-[color:var(--muted)]">Placed {prettyDate(o.createdAt.slice(0, 10))} · {clock(o.createdAt)}</p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-dark btn-sm" onClick={onChat}><MessageCircle size={15} /> Message Store{mine ? ` (${mine})` : ''}</button>
          {o.status === 'pending' && <button className="btn-danger btn-sm" onClick={() => { if (confirm('Cancel this order?')) void run(() => repo.cancelOrder(o.id), 'Order cancelled'); }}>Cancel</button>}
        </div>
      </div>
    </>
  );
}
