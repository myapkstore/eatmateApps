# EatMate Bollima — Separate Client and Admin Android Apps

React + TypeScript + Tailwind + Capacitor. The Client and Admin apps have separate Android package IDs and independent APK build outputs, while sharing one backend contract.

## App identities
- Client: `com.eatmatebollima.client` — `EatMate Client`
- Admin: `com.eatmatebollima.admin` — `EatMate Admin`

## Build web previews
```bash
npm install
npm run build:client
npm run build:admin
```

## Build Android locally
Build one app at a time in a clean checkout/worktree because Capacitor generates an Android project per app configuration.

```bash
npm install
npm run build:client
node scripts/use-capacitor-config.mjs client   # Capacitor has no --config option; this selects the config
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

For Admin, use `build:admin` and `node scripts/use-capacitor-config.mjs admin` instead. The included GitHub Actions workflow builds both in separate clean jobs and uploads two APK artifacts.

## GitHub Actions
Create a GitHub repository, push this source to its `main` branch, then open **Actions → Build EatMate Android APKs → Run workflow**. Download the two APK artifacts after both jobs succeed.

## Important implementation status
This is a UI-first starter. Sample data and local preview interactions are not live customer data. Supabase credentials, database migrations/RLS, secure server-side order creation and atomic booking-capacity validation, native SQLite persistence/sync, payment verification, and production messaging still need implementation and testing. Do not publish as a production ordering app until those are completed.

Never put Supabase service-role keys, signing keys, or customer data in the repository. `.env.example` contains placeholders only.

## How the two apps differ
Both apps share `src/App.tsx`. The **build mode** decides which UI is shown:

- `vite build --mode client` -> customer UI (Home, Orders, Chat, Profile), app name "EatMate Bollima", `EatMate-Client.apk`
- `vite build --mode admin` -> admin UI (Dashboard, Order Queue, Customers, Schedule, Reports, Settings), app name "EatMate Bollima Admin", `EatMate-Admin.apk`

`VITE_APP_ROLE=admin|client` can override the mode if ever needed.
