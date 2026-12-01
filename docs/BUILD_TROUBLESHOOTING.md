# Android update and CI troubleshooting

## Android reports “App not installed as package conflicts with an existing package”

This is usually a package identity or signing-certificate mismatch. The APK must have:

- the same Android application ID as the installed app (`com.eatmatebollima.client` for Client, `com.eatmatebollima.admin` for Admin);
- a `versionCode` greater than or equal to the installed app's next update requirement (normally higher);
- the exact same signing certificate as the installed app.

The workflow now checks the built APK's package ID and verifies that its signer matches the keystore used for that build. It also prints the signing certificate SHA-256 fingerprint in the Actions log.

**Important:** the workflow cannot recreate a lost signing certificate. If the APK currently installed on the phone was signed with another key, using a different keystore will continue to produce the Android package-conflict error. Obtain the original keystore used for that installed APK, put its base64 value in the GitHub Actions secret `DEBUG_KEYSTORE_BASE64`, and keep it unchanged for every future build. If the original key is unavailable, the one-time migration is to back up app data, uninstall the old app, and install a new APK signed with the permanent key.

## GitHub Actions exits during signing setup

The active workflow is `.github/workflows/android-apks.yml`. It uses `DEBUG_KEYSTORE_BASE64` when configured; otherwise it uses `eatmate-debug.keystore` from the repository as a stable fallback. It does not generate a new key on every run. The fallback is safe for in-place updates only if it is the same certificate as the app already installed on the phones.

## Android installer confirmation

The app downloads and verifies the APK, shows an in-app orange progress bar, then opens Android's system installer. Android requires the user to confirm installation on ordinary devices; an app cannot silently approve that system prompt without privileged device-management access. The system installer displays its own installation progress after the download reaches 100%.
