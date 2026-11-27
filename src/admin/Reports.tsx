import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../data/store';
import { bucketOrders, summary, topItems, type Period } from '../lib/costing';
import { exportCsv } from '../lib/exportCsv';
import { peso, pct, todayISO } from '../lib/format';
import { BarChart, TopBar } from '../ui/kit';

export function Reports() {
  const { snap, toast } = useApp(); const [period, setPeriod] = useState<Period>('daily'); const today = todayISO();
  const buckets = useMemo(() => bucketOrders(snap.orders, period, today), [snap.orders, period, today]);
  const from = buckets[0].from; const to = today;
  const s = useMemo(() => summary(snap.orders, snap.expenses, from, to), [snap.orders, snap.expenses, from, to]);
  const top = useMemo(() => topItems(s.list, snap.menu).slice(0, 6), [s.list, snap.menu]);
  const pay = (['gcash', 'cash', 'cod'] as const).map(m => { const l = s.list.filter(o => o.paymentMethod === m); return { m: m === 'cod' ? 'COD' : m === 'gcash' ? 'GCash' : 'Cash', n: l.length, amt: l.reduce((a, o) => a + o.total, 0) }; });
  const unpaid = s.list.filter(o => o.paymentStatus !== 'paid').reduce((a, o) => a + o.total, 0);

  async function exportIt() {
    const rows: (string | number)[][] = [['Order', 'Date', 'Time', 'Customer', 'Mobile', 'Status', 'Payment', 'Payment status', 'Subtotal', 'Delivery fee', 'Total', 'Food cost', 'Gross profit']];
    s.list.forEach(o => rows.push([o.code, o.scheduledDate, o.scheduledTime, o.customerName, o.mobile, o.status, o.paymentMethod, o.paymentStatus, o.subtotal, o.deliveryFee, o.total, o.cogs, +(o.total - o.cogs).toFixed(2)]));
    rows.push([], ['TOTAL', '', '', '', '', '', '', '', '', '', s.revenue, s.cogs, s.gross], ['Expenses', '', '', '', '', '', '', '', '', '', s.expenses], ['NET PROFIT', '', '', '', '', '', '', '', '', '', s.net]);
    await exportCsv(`eatmate-sales-${period}-${today}.csv`, rows); toast('Report ready', 'ok');
  }
  return (
    <>
      <TopBar title="Sales Report" />
      <div className="scroll">
        <div className="flex rounded-full bg-ink p-1">{(['daily', 'weekly', 'monthly'] as Period[]).map(p => <button key={p} onClick={() => setPeriod(p)} className={'flex-1 rounded-full py-2 text-[13px] font-bold capitalize ' + (period === p ? 'bg-gold text-white' : 'text-white/60')}>{p}</button>)}</div>
        <div className="card mt-3"><BarChart data={buckets.map(b => ({ label: b.label, value: b.revenue, value2: b.cogs }))} height={150} /><p className="mt-1 text-center text-[11px] text-[color:var(--muted)]"><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold" />Sales <i className="ml-3 mr-1 inline-block h-2 w-2 rounded-sm bg-ink" />Food cost</p></div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="kpi"><small>Total sales</small><b>{peso(s.revenue)}</b></div><div className="kpi"><small>Total orders</small><b>{s.orders}</b></div>
          <div className="kpi dark"><small className="!text-white/60">Food cost</small><b>{peso(s.cogs)}</b></div><div className="kpi dark"><small className="!text-white/60">Gross profit</small><b>{peso(s.gross)}</b></div>
          <div className="kpi dark"><small className="!text-white/60">Expenses</small><b>{peso(s.expenses)}</b></div><div className="kpi"><small>Net profit</small><b>{peso(s.net)}</b></div>
        </div>
        <div className="card mt-3 flex justify-around text-center"><div><small className="text-[11px] text-[color:var(--muted)]">AVG ORDER</small><b className="block">{peso(s.aov)}</b></div><div><small className="text-[11px] text-[color:var(--muted)]">GROSS MARGIN</small><b className="block">{pct(s.marginPct)}</b></div><div><small className="text-[11px] text-[color:var(--muted)]">NOT YET PAID</small><b className="block text-red-700">{peso(unpaid)}</b></div></div>
        <div className="sect"><div><small>How customers pay</small><h2>Payment methods</h2></div></div>
        <div className="card">{pay.map(p => <div key={p.m} className="flex items-center justify-between py-1.5"><span>{p.m} <small className="text-[color:var(--muted)]">· {p.n} orders</small></span><b>{peso(p.amt)}</b></div>)}</div>
        <div className="sect"><div><small>Best sellers</small><h2>Top dishes</h2></div></div>
        <div className="card !p-0">{!top.length && <p className="p-5 text-center text-[color:var(--muted)]">No sales in this period.</p>}{top.map((t, i) => <div key={t.name} className="flex items-center gap-3 border-b border-black/5 px-4 py-3 last:border-0"><span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[12px] font-extrabold text-gold">{i + 1}</span><span className="min-w-0 flex-1"><b className="block truncate">{t.name}</b><small className="text-[12px] text-[color:var(--muted)]">{t.qty} sold</small></span><span className="text-right"><b className="block">{peso(t.revenue)}</b><small className="text-[11px] text-green-700">+{peso(t.profit)}</small></span></div>)}</div>
        <button className="btn mt-5" onClick={exportIt}><Download size={18} /> Export Report (CSV)</button>
        <p className="mt-2 text-center text-[11px] text-[color:var(--muted)]">Cancelled orders are excluded. Profit uses the ingredient costs saved at the time each order was placed.</p>
      </div>
    </>
  );
}
