// Replaces the old updater component (minified name `Fw`, in index-*.js).
// ONE card, ONE progress bar: Downloading -> Installing. No separate "Updating" / "Update Ready" modals.
// Adjust the imports to match your project (names in comments = minified names in the v1.5.0 bundle).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, X } from "lucide-react";
// import { registerPlugin, Capacitor } from "@capacitor/core";
// import { supabaseApi as mt } from "...";          // mt.latestRelease(app)
// import { APP_NAME as zl, APP_VERSION as Ds, APP_KEY as H0 } from "...";

declare const mt: { latestRelease(app: string): Promise<Release | null> };
declare const zl: string, Ds: string, H0: string;
declare const ApkInstaller: {
  info(): Promise<{ versionCode: number }>;
  install(o: { url: string; sha256?: string }): Promise<void>;
  addListener(ev: "progress", cb: (e: { percent: number }) => void): Promise<{ remove(): void }>;
};
declare const isAndroidNative: () => boolean;

type Release = {
  latestVersion: string; minVersion: string; apkUrl: string; notes?: string;
  forceUpdate: boolean; latestBuild: number | null; apkSha256: string | null;
};
type Stage = "idle" | "downloading" | "installing" | "error";

const cmp = (a: string, b: string) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
};
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
};
const SIX_HOURS = 6 * 3600 * 1000;

async function needsUpdate(r: Release) {
  const c = cmp(Ds, r.latestVersion);
  if (c < 0) return true;
  if (c > 0 || r.latestBuild == null) return false;
  try { return r.latestBuild > Number((await ApkInstaller.info()).versionCode); } catch { return false; }
}

export default function UpdateGate({ children }: { children: ReactNode }) {
  const [rel, setRel] = useState<Release | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState("");
  const installing = useRef(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      store.set("upd-last", String(Date.now()));
      const r = await mt.latestRelease(H0).catch(() => null);
      if (alive) setRel(r && (await needsUpdate(r)) ? r : null);
    };
    check();
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      // Came back from the Android installer without the app restarting => install failed/cancelled.
      if (installing.current) {
        installing.current = false;
        setStage("error");
        setMsg("Hindi natuloy ang install. Kung 'package conflicts' ang lumabas: i-uninstall ang luma, i-install ang bagong APK nang isang beses, at gagana na ang susunod na updates.");
        return;
      }
      if (Date.now() - Number(store.get("upd-last") || 0) > SIX_HOURS) check();
    };
    const manual = () => { setDismissed(false); check(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("eatmate-check-update", manual);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); window.removeEventListener("eatmate-check-update", manual); };
  }, []);

  const required = !!rel && (rel.forceUpdate || cmp(Ds, rel.minVersion) < 0);
  const skipKey = rel ? `${rel.latestVersion}:${rel.latestBuild ?? ""}:${new Date().toISOString().slice(0, 10)}` : "";
  const show = !!rel && !dismissed && (required || store.get("upd-skip") !== skipKey);

  async function start() {
    if (!rel || stage === "downloading" || stage === "installing") return;
    setMsg(""); setPct(0); setStage("downloading");
    if (!isAndroidNative()) { window.open(rel.apkUrl, "_system"); setStage("idle"); return; }
    const sub = await ApkInstaller.addListener("progress", (e) => setPct(Math.max(0, Math.min(100, Math.round(e.percent)))));
    try {
      await ApkInstaller.install({ url: rel.apkUrl, sha256: rel.apkSha256 || undefined });
      setPct(100); setStage("installing"); installing.current = true;   // same bar, now in "installing" state
    } catch (e: any) {
      setStage("error");
      setMsg(String(e?.message || "").includes("NEEDS_PERMISSION")
        ? "I-enable ang “Allow from this source” para sa EatMate, bumalik dito, tapos i-tap ulit ang Update."
        : e?.message || "Hindi ma-download ang update. Check ang internet at subukan ulit.");
    } finally { sub.remove(); }
  }

  const busy = stage === "downloading" || stage === "installing";
  const label = stage === "downloading" ? `Downloading… ${pct}%` : stage === "installing" ? "Installing… tap Install sa Android prompt" : "";

  return (
    <>
      {children}
      {show && rel && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-5" role="alertdialog" aria-modal="true">
          <div className="relative w-full max-w-[390px] rounded-[30px] border border-amber-700/50 bg-[#1a0d05] p-6 text-center text-amber-50">
            {!required && !busy && (
              <button aria-label="Close" className="absolute right-4 top-4 rounded-full bg-white/10 p-2" onClick={() => setDismissed(true)}><X size={18} /></button>
            )}
            <h2 className="text-2xl font-extrabold text-orange-700">New version available</h2>
            <p className="mt-2 text-sm text-amber-100/80">
              {zl} <b>v{rel.latestVersion}{rel.latestBuild ? ` (build ${rel.latestBuild})` : ""}</b> is ready. You have v{Ds}.
            </p>
            {rel.notes && <p className="mt-3 max-h-20 overflow-y-auto whitespace-pre-line text-left text-xs text-amber-100/70">{rel.notes}</p>}

            {busy ? (
              <div className="mt-5">
                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={"h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300 " + (stage === "installing" ? "animate-pulse" : "")}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-sm font-semibold tabular-nums">{label}</p>
                <p className="mt-1 text-[11px] text-amber-100/60">Please don’t close the app.</p>
              </div>
            ) : (
              <button onClick={() => void start()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-600 to-orange-800 px-5 py-4 text-lg font-extrabold text-white active:scale-[.98]">
                <Download size={22} /> {stage === "error" ? "Try again" : "Update Now"}
              </button>
            )}

            {msg && <p className="mt-3 rounded-xl bg-white/10 p-3 text-xs font-semibold text-yellow-100">{msg}</p>}
            {required && <p className="mt-3 text-[11px] font-bold text-yellow-200">This update is required to continue.</p>}
            {!required && !busy && (
              <button className="mt-3 text-[13px] text-white/60 underline underline-offset-4"
                onClick={() => { store.set("upd-skip", skipKey); setDismissed(true); }}>Later</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
