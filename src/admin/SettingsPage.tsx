import { useEffect, useState } from 'react';
import { CloudUpload, Database, Trash2 } from 'lucide-react';
import { useApp } from '../data/store';
import { cacheStats, clearMediaCache, flushUploads, mb } from '../lib/media';
import { APP_VERSION } from '../env';
import { Field, TopBar } from '../ui/kit';
import type { Nav } from './AdminApp';

export function SettingsPage({ nav }: { nav: Nav }) {
  const { snap, repo, run, signOut, toast, online } = useApp(); const [s, setS] = useState(snap.settings); const [cache, setCache] = useState({ files: 0, bytes: 0, pending: 0 });
  useEffect(() => { void cacheStats().then(setCache); }, []);
  const n = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value) });
  return (
    <>
      <TopBar title="System Settings" onBack={() => nav.go({ more: null })} />
      <div className="scroll">
        <div className="card">
          <b className="font-display text-[17px]">Business</b>
          <Field label="Business name"><input className="input" value={s.businessName} onChange={e => setS({ ...s, businessName: e.target.value })} /></Field>
          <Field label="GCash number (shown to customers)"><input className="input" inputMode="tel" value={s.gcashNumber} onChange={e => setS({ ...s, gcashNumber: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Delivery fee (₱)"><input className="input" type="number" min="0" inputMode="decimal" value={s.deliveryFee} onChange={n('deliveryFee')} /></Field><Field label="Default orders / day"><input className="input" type="number" min="0" inputMode="numeric" value={s.defaultCapacity} onChange={n('defaultCapacity')} /></Field></div>
          <Field label={`Target profit margin: ${s.targetMarginPct}%`}><input type="range" min="10" max="90" step="5" className="w-full accent-yellow-500" value={s.targetMarginPct} onChange={n('targetMarginPct')} /></Field>
        </div>
        <div className="card mt-3">
          <b className="font-display text-[17px]">Photo upload limit</b>
          <Field label={`Maximum photo size: ${s.maxUploadMb} MB`}><input type="range" min="1" max="10" step="1" className="w-full accent-yellow-500" value={s.maxUploadMb} onChange={n('maxUploadMb')} /></Field>
          <p className="mt-1 text-[12px] leading-relaxed text-[color:var(--muted)]">Photos are resized on the phone to fit this limit, then uploaded. In live mode this also updates the real Supabase Storage bucket limit, so oversized files are rejected by the server too. Applies to every customer and admin device.</p>
        </div>
        <button className="btn mt-4" onClick={() => run(() => repo.saveSettings(s), 'Settings saved ✓')}>Save settings</button>

        <div className="card mt-4">
          <div className="row"><Database size={20} className="text-gold-dark" /><div className="flex-1"><b>Sync & storage</b><p className="text-[12.5px] text-[color:var(--muted)]">{repo.mode === 'supabase' ? 'Connected to Supabase' : 'Demo mode — Supabase not configured'} · {online ? 'online' : 'offline'}<br />{cache.files} photos cached on this phone ({mb(cache.bytes)}) · {cache.pending} waiting to upload</p></div></div>
          <div className="mt-3 flex gap-2"><button className="btn-line btn-sm" onClick={async () => { const n2 = await flushUploads(repo); setCache(await cacheStats()); toast(n2 ? `${n2} photo(s) uploaded` : 'Nothing waiting to upload', 'ok'); }}><CloudUpload size={15} /> Sync now</button>
            <button className="btn-line btn-sm" onClick={async () => { await clearMediaCache(); setCache(await cacheStats()); toast('Phone photo cache cleared', 'ok'); }}><Trash2 size={15} /> Clear cache</button></div>
        </div>
        <button className="btn-danger mt-4" onClick={signOut}>Logout</button>
        <p className="mt-4 text-center text-[11px] text-[color:var(--muted)]">EatMate Admin · v{APP_VERSION}</p>
      </div>
    </>
  );
}
