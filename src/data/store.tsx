import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Order, OrderDraft, Profile, Repo, Snapshot } from '../types';
import { repo } from './repo';
import { idbDel, idbEntries, idbGet, idbPut } from '../lib/idb';
import { commitMedia, flushUploads } from '../lib/media';
import { errMsg } from '../lib/format';
import { FALLBACK_UPLOAD_MB } from '../env';

const EMPTY: Snapshot = { menu: [], ingredients: [], recipes: [], expenses: [], orders: [], customers: [], messages: [], settings: { businessName: 'EatMate Bollima', gcashNumber: '', defaultCapacity: 5, deliveryFee: 30, targetMarginPct: 60, maxUploadMb: FALLBACK_UPLOAD_MB } };
export interface Toast { id: number; text: string; kind: 'ok' | 'err' | 'info' }
interface Draft { draft: OrderDraft; at: number; total: number; summary: string; customerId: string }

interface Ctx {
  repo: Repo; ready: boolean; profile: Profile | null; snap: Snapshot; online: boolean; stale: boolean; drafts: Draft[]; toasts: Toast[];
  setProfile(p: Profile | null): void; refresh(): Promise<void>; toast(text: string, kind?: Toast['kind']): void;
  submitOrder(d: OrderDraft, summary: string, total: number): Promise<Order | null>;
  signOut(): Promise<void>; run<T>(fn: () => Promise<T>, okText?: string): Promise<T | undefined>;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(C);
const isNetwork = (e: unknown) => /No internet/.test(errMsg(e)) || (typeof navigator !== 'undefined' && !navigator.onLine);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [stale, setStale] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const profRef = useRef<Profile | null>(null);
  profRef.current = profile;

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = ++seq.current; setToasts(t => [...t, { id, text, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), kind === 'err' ? 5200 : 3200);
  }, []);

  const refresh = useCallback(async () => {
    const p = profRef.current; if (!p) return;
    try { const s = await repo.load(p); setSnap(s); setStale(false); void idbPut('kv', 'snap:' + p.id, s); }
    catch { const c = await idbGet<Snapshot>('kv', 'snap:' + p.id); if (c) { setSnap(c); setStale(true); } }
  }, []);

  const loadDrafts = useCallback(async () => {
    const all = (await idbEntries<Draft>('outbox')).filter(e => e.key.startsWith('draft:')).map(e => e.value);
    setDrafts(all.filter(d => d.customerId === profRef.current?.id));
  }, []);

  const flushDrafts = useCallback(async () => {
    for (const { key, value } of await idbEntries<Draft>('outbox')) {
      if (!key.startsWith('draft:') || value.customerId !== profRef.current?.id) continue;
      try {
        if (value.draft.proofPath) await commitMedia(repo, 'user-uploads', value.draft.proofPath);
        await repo.placeOrder(value.draft); await idbDel('outbox', key); toast('Your saved order was sent to the store ✓', 'ok');
      } catch (e) { if (!isNetwork(e)) { await idbDel('outbox', key); toast('A saved order could not be placed: ' + errMsg(e), 'err'); } }
    }
    await loadDrafts(); await refresh();
  }, [loadDrafts, refresh, toast]);

  const setProfile = useCallback((p: Profile | null) => { setProfileState(p); profRef.current = p; if (!p) setSnap(EMPTY); }, []);

  useEffect(() => { // boot
    (async () => { const p = await repo.getProfile().catch(() => null); setProfile(p); setReady(true); })();
  }, [setProfile]);

  useEffect(() => { // data + realtime for the signed-in user
    if (!profile) return;
    void refresh(); void loadDrafts();
    const off = repo.subscribe(() => void refresh());
    return off;
  }, [profile?.id, refresh, loadDrafts]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // connectivity: retry queued uploads + drafts
    const on = () => { setOnline(true); void flushUploads(repo); void flushDrafts(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const t = setInterval(() => { if (navigator.onLine) { void flushUploads(repo); if (profRef.current) void flushDrafts(); } }, 30000);
    void flushUploads(repo);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); clearInterval(t); };
  }, [flushDrafts]);

  const submitOrder: Ctx['submitOrder'] = useCallback(async (d, summary, total) => {
    try {
      if (d.proofPath) await commitMedia(repo, 'user-uploads', d.proofPath);
      const o = await repo.placeOrder(d); await refresh(); return o;
    } catch (e) {
      if (!isNetwork(e)) throw e;
      // Offline: keep as an UNCONFIRMED draft (idempotency key prevents duplicates). Server still validates when it is sent.
      await idbPut('outbox', 'draft:' + d.key, { draft: d, at: Date.now(), total, summary, customerId: profRef.current!.id } satisfies Draft);
      await loadDrafts(); toast('No internet — order saved on this phone and will be sent automatically.', 'info'); return null;
    }
  }, [refresh, loadDrafts, toast]);

  const signOut = useCallback(async () => { await repo.signOut(); setProfile(null); }, [setProfile]);
  const run: Ctx['run'] = useCallback(async (fn, okText) => {
    try { const r = await fn(); if (okText) toast(okText, 'ok'); await refresh(); return r; }
    catch (e) { toast(errMsg(e), 'err'); return undefined; }
  }, [refresh, toast]);

  const value = useMemo<Ctx>(() => ({ repo, ready, profile, snap, online, stale, drafts, toasts, setProfile, refresh, toast, submitOrder, signOut, run }),
    [ready, profile, snap, online, stale, drafts, toasts, setProfile, refresh, toast, submitOrder, signOut, run]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
