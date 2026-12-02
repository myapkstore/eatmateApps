# Auto update (over the air, like Paluwagan)

**Normal update:** push to `main` -> GitHub builds -> phones show "New System Update Available" -> **Update Now** -> progress bar 0-100% -> the app applies the update by itself and reopens -> "System Update Successful". **No Android Install popup, no signing conflict.**

**Only when native parts change** (plugins, icon, native code - detected by the `native-<app>:` fingerprint in the release notes) the phone downloads the full APK and Android shows its installer once.

## How it works
- Each release (`build-<run number>`) contains: `EatMate-Client-vX.apk`, `EatMate-Admin-vX.apk`, `dist-client.zip`, `dist-admin.zip`.
- Release notes carry `build:N`, `native-client:<hash>`, `native-admin:<hash>`, `dist-client:<sha256>`, `dist-admin:<sha256>`.
- The app compares its own build number (`VITE_BUILD_NUMBER`, baked into the web bundle) with the release. Same native fingerprint -> `@capgo/capacitor-updater` downloads the zip (SHA-256 checked) and switches to it. If the new bundle fails to start, the plugin rolls back by itself.
- Code: `src/lib/liveUpdate.ts`, `src/ui/UpdateGate.tsx`, `src/data/supabaseRepo.ts` (`githubRelease`), workflow `.github/workflows/android-apks.yml`.

## One-time steps
1. `npm install` locally and commit the updated `package-lock.json`.
2. Keep the secret `DEBUG_KEYSTORE_BASE64` permanent (the workflow stops if it is missing/invalid and verifies the APK signature + package id).
3. Install the first OTA-capable APK on each phone. If Android says "conflicts with an existing package", the old app was signed with a different key: uninstall it ONCE, then install. After that, updates never need the installer again (except native changes).
4. The repo must be public (phones read the release and download the zip without login).
