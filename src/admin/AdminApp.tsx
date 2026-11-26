import { useEffect, useRef, useState } from 'react';
import { BarChart3, CalendarDays, ChefHat, ClipboardList, Eye, EyeOff, LayoutDashboard, Loader2, LogOut, MessageSquare, MoreHorizontal, Settings as Cog, ShieldCheck, Users, Utensils, Calculator } from 'lucide-react';
import logo from '../assets/logo.png';
import { useApp } from '../data/store';
import { DEMO_ADMIN } from '../data/demoRepo';
import { errMsg } from '../lib/format';
import { Banner, TabBar, TopBar } from '../ui/kit';
import { Dashboard } from './Dashboard';
import { OrderProcess, OrderQueue } from './Orders';
import { SchedulePage } from './Schedule';
import { Reports } from './Reports';
import { CustomersPage } from './Customers';
import { MenuPage } from './MenuPage';
import { Costing } from './Costing';
import { Messages } from './Messages';
import { SettingsPage } from './SettingsPage';

export type AdminTab = 'dashboard' | 'orders' | 'schedule' | 'reports' | 'more';
export type MoreRoute = null | 'customers' | 'menu' | 'costing' | 'messages' | 'settings';
export interface Nav { tab: AdminTab; more: MoreRoute; orderId: string | null; thread: string | null; go: (p: Partial<{ tab: AdminTab; more: MoreRoute; orderId: string | null; thread: string | null }>) => void }

function AdminLogin() {
  const { repo, setProfile } = useApp();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const p = await repo.signIn(email.trim(), password);
      if (p.role !== 'admin') { await repo.signOut(); throw new Error('This account does not have admin access.'); }
      setProfile(p);
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }
  return (
    <div className="flex h-full flex-col items-center justify-center px-7" style={{ background: 'radial-gradient(circle at 50% 22%,#3a2a08,#090909 62%)' }}>
      <img src={logo} alt="" className="h-36 w-36 object-contain drop-shadow-[0_0_24px_rgba(232,184,47,.4)]" />
      <h1 className="mt-2 font-display text-[26px] font-bold text-gold">EatMate” Bollima</h1>
      <div className="mb-6 mt-1 inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-3 py-1 text-[11px] font-bold uppercase tracking-[.2em] text-gold-2"><ShieldCheck size={13} /> Admin Panel</div>
      <form onSubmit={submit} className="w-full">
        <input className="input !border-white/15 !bg-white/10 !text-white placeholder:!text-white/40" type="email" autoComplete="username" placeholder="Admin email" value={email} onChange={e => setEmail(e.target.value)} required />
        <div className="relative mt-3"><input className="input !border-white/15 !bg-white/10 !pr-11 !text-white placeholder:!text-white/40" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="button" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50" onClick={() => setShow(!show)} aria-label="Show password">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        {err && <p role="alert" className="mt-3 rounded-xl bg-red-950 px-3 py-2 text-[13px] font-semibold text-red-300">{err}</p>}
        <button className="btn mt-5" disabled={busy}>{busy && <Loader2 className="animate-spin" size={18} />}Login</button>
        {!import.meta.env.VITE_SUPABASE_URL && <button type="button" className="mt-4 w-full rounded-xl border border-dashed border-gold/60 p-2 text-[12px] text-gold-2" onClick={() => { setEmail(DEMO_ADMIN.email); setPassword(DEMO_ADMIN.password); }}>Demo mode: tap to fill demo admin login</button>}
      </form>
    </div>
  );
}

function MoreMenu({ nav }: { nav: Nav }) {
  const { signOut, profile, totalUnread } = useApp();
  const items: { id: Exclude<MoreRoute, null>; label: string; sub: string; icon: React.ReactNode }[] = [
    { id: 'customers', label: 'Customers', sub: 'Contacts & history', icon: <Users size={24} /> }, { id: 'menu', label: 'Menu', sub: 'Dishes, photos, prices', icon: <Utensils size={24} /> },
    { id: 'costing', label: 'Costing', sub: 'Recipes, margins, expenses', icon: <Calculator size={24} /> }, { id: 'messages', label: 'Messages', sub: 'Customer chat', icon: <MessageSquare size={24} /> },
    { id: 'settings', label: 'Settings', sub: 'Limits, store info', icon: <Cog size={24} /> },
  ];
  return (<><TopBar title="More" left={<span className="iconbtn"><ChefHat size={18} /></span>} /><div className="scroll">
    <div className="grid grid-cols-2 gap-3">{items.map(i => <button key={i.id} onClick={() => nav.go({ more: i.id })} className="card text-left"><span className="relative mb-2 grid h-11 w-11 place-items-center rounded-xl bg-ink text-gold">{i.icon}{i.id === 'messages' && totalUnread > 0 && <i className="badge not-italic">{totalUnread}</i>}</span><b className="block">{i.label}</b><small className="text-[12px] text-[color:var(--muted)]">{i.sub}</small></button>)}</div>
    <p className="mt-6 text-center text-[12px] text-[color:var(--muted)]">Signed in as {profile?.email}</p>
    <button className="btn-danger mt-3" onClick={signOut}><LogOut size={18} /> Logout</button></div></>);
}

export default function AdminApp() {
  const { ready, profile, snap, toast, totalUnread } = useApp();
  const [tab, setTab] = useState<AdminTab>('dashboard'); const [more, setMore] = useState<MoreRoute>(null); const [orderId, setOrderId] = useState<string | null>(null); const [thread, setThread] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null);

  // new-order alert (realtime refresh brings new rows in)
  useEffect(() => {
    if (!profile) { seen.current = null; return; }
    const ids = new Set(snap.orders.map(o => o.id));
    if (seen.current && snap.orders.length) { const fresh = snap.orders.filter(o => !seen.current!.has(o.id) && o.status === 'pending'); if (fresh.length) { toast(`🔔 New order ${fresh[0].code} · ${fresh[0].customerName}`, 'ok'); navigator.vibrate?.([200, 100, 200]); } }
    if (snap.orders.length || !seen.current) seen.current = ids;
  }, [snap.orders, profile, toast]);

  const nav: Nav = { tab, more, orderId, thread, go: p => { if (p.tab !== undefined) setTab(p.tab); if (p.more !== undefined) setMore(p.more); if (p.orderId !== undefined) setOrderId(p.orderId); if (p.thread !== undefined) setThread(p.thread); } };
  if (!ready) return <div className="shell grid place-items-center bg-ink"><Loader2 className="animate-spin text-gold" /></div>;
  if (!profile || profile.role !== 'admin') return <div className="shell bg-ink"><AdminLogin /></div>;

  const pending = snap.orders.filter(o => o.status === 'pending').length;
  const negotiate = snap.orders.filter(o => o.scheduleStatus === 'for_negotiation' && !['cancelled', 'delivered'].includes(o.status)).length;
  let body;
  if (orderId) body = <OrderProcess id={orderId} nav={nav} />;
  else if (tab === 'more' && more === 'customers') body = <CustomersPage nav={nav} />;
  else if (tab === 'more' && more === 'menu') body = <MenuPage nav={nav} />;
  else if (tab === 'more' && more === 'costing') body = <Costing nav={nav} />;
  else if (tab === 'more' && more === 'messages') body = <Messages nav={nav} />;
  else if (tab === 'more' && more === 'settings') body = <SettingsPage nav={nav} />;
  else if (tab === 'more') body = <MoreMenu nav={nav} />;
  else if (tab === 'orders') body = <OrderQueue nav={nav} />;
  else if (tab === 'schedule') body = <SchedulePage nav={nav} />;
  else if (tab === 'reports') body = <Reports />;
  else body = <Dashboard nav={nav} />;

  return (
    <div className="shell">
      <Banner />
      <div className="relative flex min-h-0 flex-1 flex-col">{body}</div>
      <TabBar<AdminTab> value={tab} onChange={t => { setOrderId(null); setMore(null); setThread(null); setTab(t); }} badges={{ orders: pending, schedule: negotiate, more: totalUnread }} tabs={[
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={21} /> }, { id: 'orders', label: 'Orders', icon: <ClipboardList size={21} /> },
        { id: 'schedule', label: 'Schedule', icon: <CalendarDays size={21} /> }, { id: 'reports', label: 'Reports', icon: <BarChart3 size={21} /> }, { id: 'more', label: 'More', icon: <MoreHorizontal size={21} /> }]} />
    </div>
  );
}
