import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { CheckCircle2, Download, Loader2, RefreshCw, X } from 'lucide-react';
import logo from '../assets/logo.png';
import { repo } from '../data/repo';
import { APP_NAME, APP_ROLE, APP_VERSION } from '../env';
import { downloadAndInstall, installedBuild, isAndroidApp } from '../lib/updater';
import { cmpVersion } from '../lib/version';
import type { Release } from '../types';

const RECHECK_MS = 6 * 3600 * 1000;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };

async function isNewer(r: Release) {
  const c = cmpVersion(APP_VERSION, r.latestVersion);
  if (c < 0) return true;
  if (c > 0 || r.latestBuild == null) return false;
  const b = await installedBuild();
  return b != null && r.latestBuild > b;
}

const backdrop: CSSProperties = {
  background: 'radial-gradient(ellipse at 50% 0%, rgba(20,125,255,.34), transparent 48%), rgba(1,8,30,.88)',
  backdropFilter: 'blur(10px)',
};
const panel: CSSProperties = {
  background: 'linear-gradient(145deg, #0757C9 0%, #073B9E 48%, #061E68 100%)',
  border: '1px solid rgba(75,220,255,.8)',
  boxShadow: '0 0 0 1px rgba(35,170,255,.2), 0 18px 60px rgba(0,80,255,.38), inset 0 1px 0 rgba(255,255,255,.28)',
};

export function UpdateGate({ children }: { children: ReactNode }) {
  const [rel, setRel] = useState<Release | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [latest, setLatest] = useState(false);
  const [success, setSuccess] = useState(false);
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
    void check();
    // After Android replaces the APK, the app is relaunched. Compare the installed
    // versionCode with the one saved immediately before handing off to Android.
    const confirmInstalledUpdate = async () => {
      const before = Number(store.get('upd-before-build') || 0);
      if (!before) return;
      const now = await installedBuild();
      if (now != null && now > before) {
        store.set('upd-before-build', '');
        store.set('upd-handoff-at', '');
        setPct(null);
        setSuccess(true);
        setRel(null);
        setHidden(true);
      } else {
        const handoffAt = Number(store.get('upd-handoff-at') || 0);
        if (handoffAt && Date.now() - handoffAt > 1500) {
          // The user cancelled Android's installer; return to the update screen.
          store.set('upd-before-build', '');
          store.set('upd-handoff-at', '');
          setPct(null);
        }
      }
    };
    void confirmInstalledUpdate();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void confirmInstalledUpdate();
        if (Date.now() - Number(store.get('upd-last') || 0) > RECHECK_MS) void check();
      }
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
    try {
      if (isAndroidApp()) {
        const currentBuild = await installedBuild();
        if (currentBuild != null) store.set('upd-before-build', String(currentBuild));
      }
      const r = await downloadAndInstall(rel.apkUrl, p => setPct(Math.max(0, Math.min(100, Math.round(p)))), rel.apkSha256);
      if (r === 'needs-permission') {
        store.set('upd-before-build', '');
        setNote('Allow EatMate to install unknown apps in Android settings, return here, then tap Update Now again.');
        setPct(null);
      } else if (!isAndroidApp()) setPct(null);
      else store.set('upd-handoff-at', String(Date.now()));
      // On Android, keep the progress state while the system installer takes over.
      // A successful install replaces the app; the next launch shows the success screen.
    } catch (e) {
      store.set('upd-before-build', '');
      store.set('upd-handoff-at', '');
      setNote(e instanceof Error ? e.message : 'Could not download the update. Check your internet and try again.');
      setPct(null);
    }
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
            <div className="relative mx-auto grid h-[88px] w-[88px] place-items-center rounded-full border-2 border-cyan-300/70 bg-blue-400/20 shadow-[0_0_30px_rgba(0,210,255,.55)]">
              <RefreshCw size={46} strokeWidth={2.8} className="text-cyan-100" />
              <span className="absolute -right-1 top-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-red-600 text-sm font-black">1</span>
            </div>
            <h2 className="mt-4 text-[23px] font-extrabold leading-tight tracking-tight">New System Update Available</h2>
            <p className="mx-auto mt-2 max-w-[310px] text-[14px] leading-relaxed text-blue-50/95">A newer version of {APP_NAME} is available. For the best experience, please update now.</p>
            <div className="mt-5 grid grid-cols-[1fr_1px_1fr] items-center rounded-2xl border border-cyan-300/70 bg-blue-950/35 px-3 py-4">
              <div><small className="block text-[11px] text-blue-100">Current Version</small><strong className="mt-1 block text-[21px] font-extrabold">v{APP_VERSION}</strong></div>
              <span className="h-11 bg-cyan-200/60"/>
              <div><small className="block text-[11px] text-blue-100">Latest Version</small><strong className="mt-1 block text-[21px] font-extrabold text-yellow-300">v{version}</strong></div>
            </div>
            {rel.notes && <p className="mt-3 max-h-20 overflow-y-auto whitespace-pre-line text-left text-[12px] text-blue-100/90">{rel.notes}</p>}
            {pct !== null ? (
              <div className="mt-5 rounded-2xl border border-cyan-300/40 bg-blue-950/40 p-4">
                <Loader2 size={42} className="mx-auto animate-spin text-cyan-200"/>
                <h3 className="mt-2 text-lg font-extrabold">Updating {APP_NAME}…</h3>
                <p className="mt-1 text-xs text-blue-100/85">Please do not close the app.</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full border border-cyan-200/60 bg-blue-950"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-400 transition-all duration-300" style={{ width: `${pct}%` }}/></div>
                <strong className="mt-2 block text-xl tabular-nums text-cyan-100">{pct}%</strong>
                <p className="mt-1 text-xs text-blue-100/80">Downloading and preparing update…</p>
              </div>
            ) : (
              <button className="mt-5 flex w-full items-center justify-center gap-3 rounded-full border border-cyan-200 bg-gradient-to-r from-cyan-400 via-blue-500 to-blue-600 px-5 py-4 text-[18px] font-extrabold text-white shadow-[0_7px_25px_rgba(0,210,255,.35)] active:scale-[.98]" onClick={() => void update()}><Download size={25}/> Update Now</button>
            )}
            {note && <p className="mt-3 rounded-xl bg-white/10 p-3 text-[12px] font-semibold text-yellow-100">{note}</p>}
            {pct === null && !note && <p className="mt-3 text-[11px] text-blue-100/70">{isAndroidApp() ? 'Download securely; Android will open its installer when ready.' : 'Open the downloaded APK and tap Install.'}</p>}
            {forced && <p className="mt-3 text-[11px] font-bold text-yellow-200">This update is required to continue.</p>}
            {!forced && pct === null && <button className="mt-3 text-[13px] font-semibold text-white/65 underline underline-offset-4" onClick={() => { store.set('upd-skip', `${rel.latestVersion}:${rel.latestBuild ?? ''}:${new Date().toISOString().slice(0, 10)}`); setHidden(true); }}>Later</button>}
          </div>
        </div>
      )}
      {success && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-6" role="alertdialog" aria-modal="true">
          <div className="w-full max-w-[330px] rounded-3xl border border-cyan-200 bg-gradient-to-br from-blue-700 to-blue-950 p-6 text-center text-white shadow-2xl">
            <CheckCircle2 size={58} className="mx-auto text-emerald-300"/>
            <h3 className="mt-3 text-xl font-extrabold">System Update Successful!</h3>
            <p className="mt-2 text-sm text-blue-100">{APP_NAME} is now updated to v{APP_VERSION}.</p>
            <button className="mt-5 w-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3 font-bold" onClick={() => setSuccess(false)}>Done</button>
          </div>
        </div>
      )}
      {(latest || (note && !rel)) && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/65 p-6" onClick={() => { setLatest(false); setNote(''); }}>
          <div className="pop w-full max-w-[310px] rounded-3xl border border-cyan-200 bg-gradient-to-br from-blue-700 to-blue-950 p-6 text-center text-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <CheckCircle2 size={48} className="mx-auto text-emerald-300" />
            <p className="mt-3 text-lg font-extrabold">{note || 'You are up to date!'}</p>
            {!note && <p className="mt-1 text-sm text-blue-100">{APP_NAME} v{APP_VERSION}</p>}
            <button className="mt-5 w-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3 font-bold" onClick={() => { setLatest(false); setNote(''); }}>OK</button>
          </div>
        </div>
      )}
    </>
  );
}
