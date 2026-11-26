import { useEffect, useState, type ReactNode } from 'react';
import { Download } from 'lucide-react';
import logo from '../assets/logo.png';
import { repo } from '../data/repo';
import { APP_NAME, APP_ROLE, APP_VERSION } from '../env';
import { cmpVersion } from '../lib/version';
import type { Release } from '../types';

const RECHECK_MS = 6 * 3600 * 1000;       // re-check when the app comes back to the foreground, at most every 6 hours
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };

/** Checks quietly. Nothing is shown unless a NEWER version exists. Forced updates can't be dismissed; optional ones show at most once a day. */
export function UpdateGate({ children }: { children: ReactNode }) {
  const [rel, setRel] = useState<Release | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (!navigator.onLine) return;
      store.set('upd-last', String(Date.now()));
      const r = await repo.latestRelease(APP_ROLE).catch(() => null);
      if (alive && r && cmpVersion(APP_VERSION, r.latestVersion) < 0) { setRel(r); setHidden(false); } else if (alive) setRel(null);
    };
    void check();
    const onVis = () => { if (document.visibilityState === 'visible' && Date.now() - Number(store.get('upd-last') || 0) > RECHECK_MS) void check(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; document.removeEventListener('visibilitychange', onVis); };
  }, []);

  const forced = !!rel && (rel.forceUpdate || cmpVersion(APP_VERSION, rel.minVersion) < 0);
  const today = new Date().toISOString().slice(0, 10);
  const snoozed = !!rel && !forced && store.get('upd-skip') === `${rel.latestVersion}:${today}`;
  const show = !!rel && !hidden && !snoozed;

  const update = () => { if (!rel) return; const w = window.open(rel.apkUrl, '_system'); if (!w) window.location.href = rel.apkUrl; };

  return (
    <>
      {children}
      {show && rel && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-6" role="alertdialog" aria-modal="true" aria-label="Update available">
          <div className="pop w-full max-w-[340px] rounded-3xl border border-gold/50 p-6 text-center" style={{ background: 'radial-gradient(120% 90% at 50% 0%,#6b2d0a,#1d0f07 70%)' }}>
            <img src={logo} alt="" className="mx-auto h-24 w-24 object-contain drop-shadow-[0_0_20px_rgba(232,184,47,.4)]" />
            <h2 className="mt-3 font-display text-[22px] font-bold text-gold">New version available</h2>
            <p className="mt-1 text-[13px] text-white/70">{APP_NAME} <b className="text-gold-2">v{rel.latestVersion}</b> is ready.<br />You have v{APP_VERSION}.</p>
            {rel.notes && <p className="mt-3 whitespace-pre-line rounded-xl bg-white/5 p-3 text-left text-[12.5px] text-white/75">{rel.notes}</p>}
            <button className="btn mt-5" onClick={update}><Download size={18} /> Update now</button>
            <p className="mt-2 text-[11px] text-white/45">Open the downloaded file and tap <b>Install</b>. If asked, allow installs from your browser.</p>
            {forced ? <p className="mt-3 text-[11px] font-semibold text-gold-2">This update is required to continue.</p>
              : <button className="mt-3 text-[13px] font-semibold text-white/60 underline" onClick={() => { store.set('upd-skip', `${rel.latestVersion}:${today}`); setHidden(true); }}>Later</button>}
          </div>
        </div>
      )}
    </>
  );
}
