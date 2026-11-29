import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Smartphone, Trash2, Wallet, Banknote } from 'lucide-react';
import { useApp } from '../data/store';
import { addDays, errMsg, iso, longDate, peso, todayISO, uid } from '../lib/format';
import { Calendar, ImagePicker, Stepper, StoredImage, TimeChips, TopBar } from '../ui/kit';
import type { DayInfo, Order, PayMethod } from '../types';
import type { Cart } from './Home';
import { useBackClose } from '../lib/backStack';

const PAY: { id: PayMethod; label: string; hint: string; icon: React.ReactNode }[] = [
  { id: 'gcash', label: 'GCash', hint: 'Pay by GCash — the store verifies your payment', icon: <Smartphone size={20} /> },
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay the rider when your order arrives', icon: <Banknote size={20} /> },
  { id: 'cash', label: 'Cash', hint: 'Pay in cash', icon: <Wallet size={20} /> },
];

export function Checkout({ cart, setCart, onClose, onPlaced }: { cart: Cart; setCart: (c: Cart) => void; onClose: () => void; onPlaced: (o: Order | null) => void }) {
  const { snap, profile, repo, submitOrder, toast } = useApp();
  const [step, setStep] = useState(0);
  const [date, setDate] = useState(addDays(todayISO(), 1)); const [time, setTime] = useState('10:00 AM');
  const [month, setMonth] = useState(new Date(date + 'T12:00:00'));
  const [days, setDays] = useState<Map<string, DayInfo>>(new Map());
  const [method, setMethod] = useState<PayMethod>('gcash'); const [proof, setProof] = useState<string | null>(null); const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useBackClose(true, onClose);                 // Back on the cart step closes checkout
  useBackClose(step >= 1, () => setStep(0));    // Back on Schedule -> Cart
  useBackClose(step >= 2, () => setStep(1));    // Back on Payment -> Schedule
  const key = useRef(uid());                                   // one idempotency key per checkout attempt → no duplicate orders on retry

  const lines = snap.menu.filter(m => cart[m.id] > 0);
  const sub = lines.reduce((a, m) => a + m.price * cart[m.id], 0); const fee = snap.settings.deliveryFee; const total = sub + fee;
  useEffect(() => { const from = iso(new Date(month.getFullYear(), month.getMonth(), 1)), to = iso(new Date(month.getFullYear(), month.getMonth() + 1, 0)); repo.availability(from, to).then(r => setDays(new Map(r.map(d => [d.day, d])))).catch(() => undefined); }, [repo, month]);
  const info = days.get(date); const full = !!info && (info.closed || info.booked >= info.capacity);
  const slots = info ? Math.max(0, info.capacity - info.booked) : null;
  const unavailable = lines.filter(m => !m.available);
  const profileOk = !!profile && profile.fullName && profile.mobile && profile.address;
  const valid = useMemo(() => lines.length > 0 && unavailable.length === 0 && date >= todayISO(), [lines.length, unavailable.length, date]);

  async function place() {
    if (busy || !valid) return; setBusy(true);
    try {
      const o = await submitOrder({ key: key.current, date, time, method, note: note.trim(), proofPath: method === 'gcash' ? proof : null, items: lines.map(m => ({ id: m.id, qty: cart[m.id] })) }, lines.map(m => `${m.name} × ${cart[m.id]}`).join(', '), total);
      setCart({}); onPlaced(o);
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  }

  const titles = ['Your Cart', 'Select Schedule', 'Payment Method'];
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[color:var(--paper)]">
      <TopBar title={titles[step]} onBack={() => (step ? setStep(step - 1) : onClose())} />
      <div className="flex gap-1.5 bg-white px-4 pb-3 pt-2.5">{[0, 1, 2].map(i => <i key={i} className={'h-1.5 flex-1 rounded-full ' + (i <= step ? 'bg-gold' : 'bg-black/10')} />)}</div>
      <div className="scroll !pb-40">
        {step === 0 && <>
          {!lines.length && <p className="py-16 text-center text-[color:var(--muted)]">Your cart is empty.</p>}
          {lines.map(m => (
            <div key={m.id} className="card mb-3 flex items-center gap-3 !p-3">
              <StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-16 w-16 flex-none rounded-xl" />
              <div className="min-w-0 flex-1"><b className="block truncate">{m.groupName ?? m.name}</b>{m.sizeLabel && <span className="mr-1.5 inline-block rounded-full bg-[#FFF0D6] px-2 py-0.5 text-[11.5px] font-extrabold">{m.sizeLabel}</span>}<span className="text-[13px] text-[color:var(--muted)]">{peso(m.price)} each</span>{!m.available && <span className="pill p-red ml-2">Sold out</span>}<b className="mt-0.5 block text-[14px]">{peso(m.price * cart[m.id])}</b></div>
              <Stepper value={cart[m.id]} min={1} onChange={n => setCart({ ...cart, [m.id]: n })} />
              <button className="text-red-600" onClick={() => { const { [m.id]: _gone, ...rest } = cart; setCart(rest); }} aria-label="Remove"><Trash2 size={18} /></button>
            </div>
          ))}
          {unavailable.length > 0 && <p className="note-bad rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">Remove sold-out items to continue.</p>}
          <label className="label">Note to the kitchen (optional)</label><input className="input" maxLength={200} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. less spicy" />
        </>}

        {step === 1 && <>
          <Calendar month={month} onMonth={setMonth} days={days} selected={date} onSelect={setDate} />
          <div className="sect"><h2>Delivery time</h2></div><TimeChips value={time} onChange={setTime} />
          <div className={'mt-4 flex items-start gap-2 rounded-2xl p-3 text-[13px] font-semibold ' + (full ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800')}>
            <Check size={18} className="mt-0.5 flex-none" />
            <span>{info?.closed ? 'The store is closed on this date. You can still send a request — the store may propose another day.' : full ? 'Fully booked. Your order will be sent as a schedule request for negotiation; it does not reserve a slot.' : slots !== null ? `${slots} of ${info!.capacity} slots available for ${longDate(date)}.` : `Selected: ${longDate(date)}.`}</span>
          </div>
        </>}

        {step === 2 && <>
          {PAY.map(p => (
            <button key={p.id} onClick={() => setMethod(p.id)} className={'card mb-2.5 flex w-full items-center gap-3 text-left ' + (method === p.id ? '!border-gold ring-2 ring-gold/40' : '')}>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-gold">{p.icon}</span>
              <span className="flex-1"><b className="block">{p.label}</b><small className="text-[12px] text-[color:var(--muted)]">{p.hint}</small></span>
              <span className={'grid h-5 w-5 place-items-center rounded-full border-2 ' + (method === p.id ? 'border-gold bg-gold' : 'border-black/20')}>{method === p.id && <Check size={12} />}</span>
            </button>
          ))}
          {method === 'gcash' && (
            <div className="card mt-3 !border-blue-200 !bg-blue-50">
              <b className="text-blue-900">Pay with GCash</b>
              <p className="mt-1 text-[13px] text-blue-900/80">Send <b>{peso(total)}</b> to <b>{snap.settings.gcashNumber || 'the store’s GCash number'}</b>, then attach your screenshot (you can also do this later from My Orders). Your order is only marked paid after the store verifies it.</p>
              <div className="mt-3"><ImagePicker bucket="user-uploads" ownerFolder={profile?.id} value={proof} onChange={setProof} label="Attach screenshot" /></div>
            </div>
          )}
          <div className="card mt-4 text-[14px]">
            <div className="flex justify-between"><span>Subtotal</span><b>{peso(sub)}</b></div><div className="mt-1 flex justify-between"><span>Delivery fee</span><b>{peso(fee)}</b></div>
            <div className="mt-2 flex justify-between border-t pt-2 text-[17px]"><b>Total</b><b>{peso(total)}</b></div>
            <p className="mt-2 text-[12px] text-[color:var(--muted)]">Delivery {longDate(date)} · {time}. Final prices are confirmed by the server.</p>
          </div>
          {!profileOk && <p className="mt-3 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">Complete your name, mobile and address in Profile before ordering.</p>}
        </>}
      </div>

      <div className="absolute inset-x-0 bottom-0 border-t border-black/10 bg-white px-4 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        {step < 2 ? <>
          <div className="mb-2 flex justify-between text-[14px]"><span>Subtotal ({lines.reduce((a, m) => a + cart[m.id], 0)} items)</span><b>{peso(sub)}</b></div>
          <button className="btn" disabled={!valid} onClick={() => setStep(step + 1)}>{step === 0 ? 'Proceed to Checkout' : 'Continue to Payment'}</button>
        </> : <button className="btn" disabled={busy || !valid || !profileOk} onClick={place}>{busy && <Loader2 className="animate-spin" size={18} />}{full ? 'Send Schedule Request' : 'Place Order'} · {peso(total)}</button>}
      </div>
    </div>
  );
}
