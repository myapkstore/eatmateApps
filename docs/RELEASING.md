# Releasing a new version (with in-app update popup)

## One-time setup
1. **Permanent signing key** (required for phones to update in place):
   Use the existing `eatmate-debug.keystore` included with this project as the permanent key. Encode it with `base64 -w0 eatmate-debug.keystore` (on Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('eatmate-debug.keystore'))`) and save the output as the GitHub Actions secret **DEBUG_KEYSTORE_BASE64**. Keep a secure offline backup. Do not publish the keystore file or rotate the secret.
   The active GitHub Actions workflow now stops if this secret is missing or invalid. Never rotate this key after users install an APK signed with it.
2. Run `supabase/migrations/0005_app_updates.sql` in Supabase.
3. Your **currently installed** APKs were signed with a random key → uninstall them once and install the first build made with the permanent key.

## "App not installed / conflicts with an existing package"
This means the new APK is signed with a DIFFERENT key than the app on the phone. Android never allows that, whatever the app does.
- The active `.github/workflows/android-apks.yml` and duplicate `ci/android-apks.yml` now **stop** if `DEBUG_KEYSTORE_BASE64` is missing or invalid, so a build with a random key cannot be published.
- Every build prints the signing fingerprint (`keytool` / `apksigner` lines in the log). It must be the SAME in every build.
- Phones that already have an app signed with an older/random key must **uninstall it once** and install the new APK. Their account and orders are online, nothing is lost. After that, updates install over the app normally.
- Make sure `.github/workflows/android-apks.yml` is the same as `ci/android-apks.yml` (hidden folders are easy to miss when uploading to GitHub).

## Every release
1. Bump `"version"` in `package.json` (e.g. `1.2.0`).
2. Commit, then tag and push: `git tag v1.2.0 && git push origin main --tags`
   → GitHub builds both apps and creates a Release containing
   `EatMate-Client-v1.2.0.apk` and `EatMate-Admin-v1.2.0.apk` (also available as workflow artifacts).
3. Copy each APK link from the Release page (repo must be **public** for phones to download without logging in).
4. In the **Admin app → More → Settings → Publish app update**: choose the app, enter the version, paste the link, add notes, keep **Force update** on → Publish. Do it once for Client and once for Admin.

## What users see
- The app checks quietly when opened (and at most every 6 h when reopened). **Nothing appears if they're up to date.**
- If a higher version exists: a popup with the logo, the version and notes → **Update now** opens the download; they tap Install.
- **Force update** on (default): the popup can't be dismissed. Off: they can tap *Later*, and it asks at most once a day.
- Setting **Minimum allowed** above the installed version always forces the update, even if Force is off.
- Offline phones aren't blocked (they can't check). The check also works on the login screen.
