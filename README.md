# EatMate update fix

## 1. Conflict ("App not installed as package conflicts with an existing package")
Ang v1.5.0 APK ay naka-sign ng *bagong* Android Debug key na ginawa sa mismong build (valid from Dec 1 2026 17:33).
Bawat build = ibang signature = hindi pwedeng i-update sa ibabaw ng naka-install.

Steps:
1. `./generate-keystore.sh` (isang beses lang; itago ang .jks)
2. GitHub > Settings > Secrets: ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS (eatmate), ANDROID_KEY_PASSWORD
3. Idagdag `android/app-build.gradle.snippet` sa `android/app/build.gradle`
4. Gamitin ang `.github/workflows/android-release.yml`
5. Dapat tumaas ang versionCode (build 213 -> 214...)
6. I-uninstall ang luma NANG ISANG BESES, i-install ang unang build na naka-sign ng bagong key. Pagkatapos, gagana na ang in-app updates.

## 2. Isang UI na lang
`src/components/UpdateGate.tsx` ang pamalit sa updater component (minified `Fw`). Isang card, isang progress bar:
Downloading % -> Installing. Wala nang hiwalay na "Updating" at "Update Ready" modal.
Ayusin ang imports sa taas (mt, zl, Ds, H0, ApkInstaller) ayon sa project mo.
Note: ang "Installing…" box na may Cancel ay sa Android mismo; hindi iyon matatanggal ng app.
