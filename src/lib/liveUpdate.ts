// Over-the-air updates (same idea as Paluwagan): the new WEB bundle (dist-client.zip / dist-admin.zip from the GitHub Release)
// is downloaded inside the app and switched on directly. No APK, no Android "Install" popup.
// A real APK is only needed when native parts changed (release.nativeHash differs from this build's NATIVE_HASH).
import { Capacitor } from '@capacitor/core';
import { APP_BUILD, NATIVE_HASH } from '../env';
import type { Release } from '../types';

/** true = the APK itself must be reinstalled (plugins/icon/native code changed, or the release has no web bundle). */
export const needsNative = (r: Release) => !r.zipUrl || !r.zipSha || !r.nativeHash || !NATIVE_HASH || r.nativeHash !== NATIVE_HASH;
/** true = this release can be applied over the air on this phone. */
export const canLiveUpdate = (r: Release) => { try { return Capacitor.isNativePlatform() && APP_BUILD > 0 && (r.latestBuild ?? 0) > APP_BUILD && !needsNative(r); } catch { return false; } };

/** Plain-words reason why this release cannot be applied over the air (empty = it can). Shown in the update card so a failing setup is visible. */
export function whyNotLive(r: Release): string {
  if (!Capacitor.isNativePlatform()) return '';
  if (!APP_BUILD) return 'Walang build number ang APK na ito (luma pa ang workflow na nag-build). I-install ang APK mula sa bagong build.';
  if (!r.zipUrl || !r.zipSha) return 'Walang web bundle (dist zip) ang release na ito. Tingnan ang GitHub Release assets.';
  if (!r.nativeHash) return 'Walang native fingerprint sa release notes.';
  if (!NATIVE_HASH) return 'Walang native fingerprint ang APK na ito (luma pa ang workflow).';
  if (r.nativeHash !== NATIVE_HASH) return `Nagbago ang native parts (${NATIVE_HASH} → ${r.nativeHash}): kailangan ng bagong APK.`;
  return '';
}

/** Must run once the app has started. If it does not, the plugin rolls back to the last working version. */
export async function liveUpdateReady() {
  if (!Capacitor.isNativePlatform()) return;
  try { const { CapacitorUpdater } = await import('@capgo/capacitor-updater'); await CapacitorUpdater.notifyAppReady(); } catch { /* plugin not in this APK yet */ }
}

/** Downloads the web bundle (reporting 0-100) and switches to it. The app reloads itself into the new version. */
export async function applyLiveUpdate(r: Release, onProgress: (pct: number) => void): Promise<void> {
  if (!r.zipUrl || !r.zipSha) throw new Error('This release has no over-the-air bundle.');
  const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
  const h = await CapacitorUpdater.addListener('download', (e: any) => onProgress(Math.max(0, Math.min(100, Number(e?.percent) || 0))));
  try {
    const bundle = await CapacitorUpdater.download({ url: r.zipUrl, version: `${r.app}-${r.latestBuild}`, checksum: r.zipSha });
    onProgress(100);
    await CapacitorUpdater.set(bundle);   // reloads the app with the new bundle
  } finally { void h.remove(); }
}
