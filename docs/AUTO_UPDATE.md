# One-tap auto update (Android)

**What the owner does:** push to GitHub. **What the phones do:** show "New version available" -> **Update now** -> Android asks **Install** -> done.
No Google Drive, no copying APK files.

## One-time setup
1. In Supabase run `supabase/migrations/0012_sizes_bundles_builds.sql` and `0013_security_hardening.sql` (both are also at the end of `setup_all.sql`).
2. In GitHub: repo -> Settings -> Secrets and variables -> Actions -> add
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase -> Project Settings -> API -> **service_role** key.
     Keep it ONLY here. Never put it in the app, in a `VITE_` variable or in the code (it bypasses all security rules).
   - (already needed) `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `DEBUG_KEYSTORE_BASE64`.
3. The repository must be **public** (or the APK link must be reachable without logging in), because phones download the APK from the GitHub Release.
4. Install the new APK on each phone ONCE the old way. After that, updates come from inside the app.
   The first time the app installs an update, Android asks to allow "Install unknown apps" for EatMate: switch it on, come back, tap **Update now** again.

## How a release works
- Every push to `main` builds both APKs, creates a GitHub Release (`build-<number>`), and writes the new build number + download link
  (+ SHA-256 checksum) into `app_releases`. The phones compare their **build number** (Android versionCode = the GitHub run number) with it.
- You do NOT have to change the version for every release. Change `version` in `package.json` only for bigger releases.
- Updates are optional pop-ups ("Later" allowed). To force one, tick *Force update* in Admin > Settings > Publish app update.
- Without the `SUPABASE_SERVICE_ROLE_KEY` secret the build still works; publish by hand in Admin > Settings > Publish app update.

## Safety
- Android only installs an update signed with the SAME key as the installed app (keep `DEBUG_KEYSTORE_BASE64` permanent).
- The database only accepts APK links of the form `https://github.com/<owner>/<repo>/releases/download/.../*.apk`.
- The phone verifies the SHA-256 checksum (when published) before opening the installer.

## Installer handoff fix
The native updater now launches Android's `ACTION_INSTALL_PACKAGE` intent from the Activity's main thread and grants the installer read access to the verified APK URI (including ClipData). The app still cannot bypass Android's final Install confirmation on ordinary consumer devices. After download reaches 100%, Android's system installer should open automatically; the user taps **Install** there.

## Installer behavior and package conflicts
- Tapping **Update Now** starts the in-app download immediately and shows the progress bar. At 100%, EatMate opens Android's package installer automatically; there is no extra EatMate confirmation screen.
- Android still requires the user to approve **Install**. Ordinary Android apps cannot silently replace themselves. After Android completes the install and EatMate is opened again, the app detects the higher installed versionCode and displays **System Update Successful**. If the user cancels Android's installer, the update screen returns.
- If Android says **App not installed as package conflicts with an existing package**, the downloaded APK is signed with a different certificate from the installed app. This cannot be repaired by the update UI. Set GitHub Actions secret `DEBUG_KEYSTORE_BASE64` to the base64 contents of the exact keystore that signed the currently installed APK. The workflows now fail rather than publishing an APK with a different/temporary signing key. If the old signing key is lost, the one-time recovery is uninstalling the old app and installing a build signed with the new permanent key (local app data may be removed; server-backed account data remains online).
