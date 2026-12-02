import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { CheckCircle2, Download, Loader2, RefreshCw, X } from 'lucide-react';
import logo from '../assets/logo.png';
import { repo } from '../data/repo';
import { APP_BUILD, APP_NAME, APP_ROLE, APP_VERSION } from '../env';
import { applyLiveUpdate, canLiveUpdate, whyNotLive } from '../lib/liveUpdate';
import { downloadAndInstall, installedBuild, isAndroidApp } from '../lib/updater';
import { cmpVersion } from '../lib/version';
import type { Release } from '../types';

const RECHECK_MS = 6 * 3600 * 1000;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };

async function isNewer(r: Release) {
  const c = cmpVersion(APP_VERSION, r.latestVersion);
  if (c < 0) return true;
  if (c > 0 || r.latestBuild == null) return false;
  const b = APP_BUILD || await installedBuild();   // the web bundle's build follows over-the-air updates; the APK's versionCode does not
  return b != null && r.latestBuild > b;
}

const backdrop: CSSProperties = {
  background: 'radial-gradient(ellipse at 50% 0%, rgba(242,107,29,.28), transparent 48%), rgba(18,8,3,.90)',
  backdropFilter: 'blur(10px)',
};
const panel: CSSProperties = {
  background: 'linear-gradient(145deg, #6B2F10 0%, #4B260F 48%, #241006 100%)',
  border: '1px solid rgba(255,164,72,.78)',
  boxShadow: '0 0 0 1px rgba(255,145,45,.18), 0 18px 60px rgba(105,42,8,.42), inset 0 1px 0 rgba(255,255,255,.24)',
};

export function UpdateGate({ children }: { children: ReactNode }) {
  const [rel, setRel] = useState<Release | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [latest, setLatest] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const manual = useRef(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const wasManual = manual.current; manual.current = false;
      if (!navigator.onLine) { if (wasManual) setNote('You are offline.'); return; }
      store.set('upd-last', String(Date.now()));
      const r = await repo.latestRelease(APP_ROLE).catch(() => null);
      if (!alive) return;
      if (r && await isNewer(r)) { setRel(r); setHidden(false); setLatest(false); if (wasManual) store.set('upd-skip', ''); }
      else { setRel(null); if (wasManual) setLatest(true); }
    };
    const checkPendingUpdate = async () => {
      const raw = store.get('upd-pending-build');
      if (!raw) return;
      const target = Number(raw);
      const installed = APP_BUILD || await installedBuild();
      if (installed != null && target > 0 && installed >= target) {
        store.set('upd-pending-build', '');
        if (alive) setUpdateSuccess(true);
      } else if (alive) {
        // Returning to the old app means the Android installer was cancelled or rejected.
        store.set('upd-pending-build', '');
        setHidden(false);
        setNote('Update was not installed. Please try again.');
      }
    };
    void checkPendingUpdate();
    void check();
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      void checkPendingUpdate();
      if (Date.now() - Number(store.get('upd-last') || 0) > RECHECK_MS) void check();
    };
    const onManual = () => { manual.current = true; setNote(''); setLatest(false); void check(); };
    document.addEventListener('visibilitychange', onVis); window.addEventListener('eatmate-check-update', onManual);
    return () => { alive = false; document.removeEventListener('visibilitychange', onVis); window.removeEventListener('eatmate-check-update', onManual); };
  }, []);

  const forced = !!rel && (rel.forceUpdate || cmpVersion(APP_VERSION, rel.minVersion) < 0);
  const show = !!rel && !hidden && (forced || store.get('upd-skip') !== `${rel.latestVersion}:${rel.latestBuild ?? ''}:${new Date().toISOString().slice(0, 10)}`);

  async function update() {
    if (!rel || pct !== null) return;
    setNote(''); setPct(0);
    // 1) Normal update: download the web bundle and switch to it. No Android installer, no "Install" popup. The app reloads into the new version.
    if (canLiveUpdate(rel)) {
      try {
        if (rel.latestBuild != null) store.set('upd-pending-build', String(rel.latestBuild));
        await applyLiveUpdate(rel, p => setPct(Math.max(0, Math.min(100, Math.round(p)))));
        return;   // keep the progress card until the app reloads
      } catch (e) {
        store.set('upd-pending-build', '');
        if (!isAndroidApp() || !rel.apkUrl) { setNote(e instanceof Error ? e.message : 'Could not download the update. Check your internet and try again.'); setPct(null); return; }
        setPct(0);   // quick update failed (weak network...): fall back to the full APK below
      }
    }
    // 2) Only when native parts changed (or the quick update failed): the full APK, which Android installs over the old app.
    try {
      const r = await downloadAndInstall(rel.apkUrl, p => setPct(Math.max(0, Math.min(100, Math.round(p)))), rel.apkSha256);
      if (r === 'needs-permission') {
        setNote('Enable “Allow from this source” for EatMate, return here, then tap Update Now again.');
      } else if (isAndroidApp()) {
        if (rel.latestBuild != null) store.set('upd-pending-build', String(rel.latestBuild));
        setPct(100);
        setHidden(true); // Android's installer is now in front; no extra in-app OK screen.
      }
    } catch (e) {
      store.set('upd-pending-build', '');
      setNote(e instanceof Error ? e.message : 'Could not download the update. Check your internet and try again.');
    }
    setPct(null);
  }

  const close = () => { if (!forced) setHidden(true); };
  const version = rel?.latestVersion ?? APP_VERSION;
  return (
    <>
      {children}
      {show && rel && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-5" style={backdrop} role="alertdialog" aria-modal="true" aria-label="System update available">
          <div className="relative w-full max-w-[390px] overflow-hidden rounded-[30px] px-6 pb-6 pt-7 text-center text-white" style={panel}>
            {!forced && <button aria-label="Close update notice" onClick={close} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/90"><X size={22}/></button>}
            <div className="relative mx-auto grid h-[88px] w-[88px] place-items-center rounded-full border-2 border-orange-300/80 bg-orange-400/20 shadow-[0_0_30px_rgba(255,132,35,.45)]">
              <RefreshCw size={46} strokeWidth={2.8} className="text-orange-100" />
              <span className="absolute -right-1 top-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-red-600 text-sm font-black">1</span>
            </div>
            <h2 className="mt-4 text-[23px] font-extrabold leading-tight tracking-tight">New System Update Available</h2>
            <p className="mx-auto mt-2 max-w-[310px] text-[14px] leading-relaxed text-orange-50/95">A newer version of {APP_NAME} is available. For the best experience, please update now.</p>
            <div className="mt-5 grid grid-cols-[1fr_1px_1fr] items-center rounded-2xl border border-orange-300/70 bg-[#2A1208]/70 px-3 py-4">
              <div><small className="block text-[11px] text-orange-100">Current Version</small><strong className="mt-1 block text-[21px] font-extrabold">v{APP_VERSION}</strong></div>
              <span className="h-11 bg-orange-200/60"/>
              <div><small className="block text-[11px] text-orange-100">Latest Version</small><strong className="mt-1 block text-[21px] font-extrabold text-yellow-300">v{version}</strong></div>
            </div>
            {rel.notes && <p className="mt-3 max-h-20 overflow-y-auto whitespace-pre-line text-left text-[12px] text-orange-100/90">{rel.notes}</p>}
            {pct !== null ? (
              <div className="mt-5 rounded-2xl border border-orange-300/40 bg-[#241006]/75 p-4">
                <Loader2 size={42} className="mx-auto animate-spin text-orange-200"/>
                <h3 className="mt-2 text-lg font-extrabold">Updating {APP_NAME}…</h3>
                <p className="mt-1 text-xs text-orange-100/85">Please do not close the app.</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full border border-orange-200/60 bg-[#1C0B04]"><div className="h-full rounded-full bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 transition-all duration-300" style={{ width: `${pct}%` }}/></div>
                <strong className="mt-2 block text-xl tabular-nums text-orange-100">{pct}%</strong>
                <p className="mt-1 text-xs text-orange-100/80">{pct >= 100 ? (canLiveUpdate(rel) ? 'Download complete. Applying update…' : 'Download complete. Opening Android installer…') : 'Downloading update…'}</p>
              </div>
            ) : (
              <button className="mt-5 flex w-full items-center justify-center gap-3 rounded-full border border-orange-200 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 px-5 py-4 text-[18px] font-extrabold text-white shadow-[0_7px_25px_rgba(242,107,29,.35)] active:scale-[.98]" onClick={() => void update()}><Download size={25}/> Update Now</button>
            )}
            {note && <p className="mt-3 rounded-xl bg-white/10 p-3 text-[12px] font-semibold text-yellow-100">{note}</p>}
            {pct === null && !note && <p className="mt-3 text-[11px] text-orange-100/70">{canLiveUpdate(rel) ? 'Downloads and applies automatically. No installer needed.' : isAndroidApp() ? 'Android will open its installer. Dahilan: ' + (whyNotLive(rel) || 'hindi magamit ang quick update.') : 'Open the downloaded APK and tap Install.'}</p>}
            {forced && <p className="mt-3 text-[11px] font-bold text-yellow-200">This update is required to continue.</p>}
            {!forced && pct === null && <button className="mt-3 text-[13px] font-semibold text-white/65 underline underline-offset-4" onClick={() => { store.set('upd-skip', `${rel.latestVersion}:${rel.latestBuild ?? ''}:${new Date().toISOString().slice(0, 10)}`); setHidden(true); }}>Later</button>}
          </div>
        </div>
      )}
      {updateSuccess && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#120803]/80 p-6" role="alertdialog" aria-modal="true" aria-label="Update successful">
          <div className="w-full max-w-[340px] rounded-[28px] border border-orange-200 bg-gradient-to-br from-[#6B2F10] via-[#4B260F] to-[#241006] p-6 text-center text-white shadow-2xl">
            <CheckCircle2 size={58} className="mx-auto text-emerald-300" />
            <h2 className="mt-3 text-xl font-extrabold">System Update Successful!</h2>
            <p className="mt-2 text-sm text-orange-100">You are now using {APP_NAME} v{APP_VERSION}.</p>
            <button className="mt-5 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-3 font-bold" onClick={() => setUpdateSuccess(false)}>OK</button>
          </div>
        </div>
      )}
      {(latest || (note && !rel)) && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#120803]/80 p-6" onClick={() => { setLatest(false); setNote(''); }}>
          <div className="pop w-full max-w-[310px] rounded-3xl border border-orange-200 bg-gradient-to-br from-[#6B2F10] via-[#4B260F] to-[#241006] p-6 text-center text-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <CheckCircle2 size={48} className="mx-auto text-emerald-300" />
            <p className="mt-3 text-lg font-extrabold">{note || 'You are up to date!'}</p>
            {!note && <p className="mt-1 text-sm text-orange-100">{APP_NAME} v{APP_VERSION}</p>}
            <button className="mt-5 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-3 font-bold" onClick={() => { setLatest(false); setNote(''); }}>OK</button>
          </div>
        </div>
      )}
    </>
  );
}
