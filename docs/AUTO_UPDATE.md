# One-tap auto update (Android)

**What the owner does:** push to GitHub. **What the phones do:** show "New version available" -> **Update now** -> in-app download progress reaches 100% -> Android opens its installer and shows the system install progress -> user confirms **Install** -> done.
No Google Drive, no copying APK files.

## One-time setup
1. In Supabase run `supabase/migrations/0012_sizes_bundles_builds.sql` and `0013_security_hardening.sql` (both are also at the end of `setup_all.sql`).
2. In GitHub: repo -> Settings -> Secrets and variables -> Actions -> add
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase -> Project Settings -> API -> **service_role** key.
     Keep it ONLY here. Never put it in the app, in a `VITE_` variable or in the code (it bypasses all security rules).
   - (already needed) `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `DEBUG_KEYSTORE_BASE64` (or use the project keystore fallback only if it is the same certificate as the currently installed app).
3. The repository must be **public** (or the APK link must be reachable without logging in), because phones download the APK from the GitHub Release.
4. Install the first APK signed with the permanent key on each phone. If an older installation was signed with a different temporary key, uninstall it once first; Android cannot update across signing certificates. The keystore bundled in this source may not match an APK already installed on a phone; compare the SHA-256 certificate fingerprint before publishing. After that, updates come from inside the app.
   The first time an in-app update is attempted, Android may ask to allow "Install unknown apps" for EatMate. Enable it, return to EatMate, and tap **Update now** again.

## How a release works
- Every push to `main` builds both APKs, creates a GitHub Release (`build-<number>`), and writes the new build number + download link
  (+ SHA-256 checksum) into `app_releases`. The phones compare their **build number** (Android versionCode = the GitHub run number) with it.
- You do NOT have to change the version for every release. Change `version` in `package.json` only for bigger releases.
- Updates are optional pop-ups ("Later" allowed). To force one, tick *Force update* in Admin > Settings > Publish app update.
- Without the `SUPABASE_SERVICE_ROLE_KEY` secret the build still works; publish by hand in Admin > Settings > Publish app update.

## Safety
- Android only installs an update signed with the SAME key as the installed app (keep `DEBUG_KEYSTORE_BASE64` permanent). CI fails rather than publishing APKs with an ephemeral key.
- The database only accepts APK links of the form `https://github.com/<owner>/<repo>/releases/download/.../*.apk`.
- The phone verifies the SHA-256 checksum (when published) before opening the installer.
