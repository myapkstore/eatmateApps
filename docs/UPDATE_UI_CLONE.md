# EatMate system update UI

The update dialog in `src/ui/UpdateGate.tsx` has been restyled to match the supplied Paluwagan reference: blue gradient glass panel, current/latest version comparison, Update Now action, download progress, and a ready-to-install confirmation state.

## Existing update mechanism retained

- `repo.latestRelease(APP_ROLE)` reads the release record for the installed Client or Admin app from Supabase.
- The popup is checked on app startup and when the app returns to the foreground (no more often than every six hours).
- `downloadAndInstall()` uses the existing native Android `ApkInstaller` plugin to download the APK, report download progress, verify the optional SHA-256, and hand the APK to Android's package installer.
- Android still requires the user to confirm **Install**. An app cannot silently replace its own installed APK.
- The app's existing manual **Check for updates** action remains connected through the `eatmate-check-update` event.

## Publishing

Publish the matching Client/Admin release in Admin → Settings → Publish app update, or follow the existing `docs/AUTO_UPDATE.md` and GitHub Actions workflow. Each APK must be signed with the same permanent signing key as the installed APK. The APK URL must be a public GitHub Release download URL.

## Version shown

The UI reads the current version from `package.json` at build time (`__APP_VERSION__`). The uploaded project currently declares version `1.5.0`; change it only when intentionally releasing a new app version.
