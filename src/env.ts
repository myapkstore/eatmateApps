export const APP_ROLE = __APP_ROLE__;
export const IS_ADMIN = APP_ROLE === 'admin';
export const APP_NAME = IS_ADMIN ? 'EatMate Admin' : 'EatMate Bollima';
export const APP_VERSION = __APP_VERSION__;   // from package.json at build time
/** Hard ceiling for photos picked from the phone camera/gallery BEFORE compression. */
export const RAW_PICK_LIMIT_MB = 25;
export const FALLBACK_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 3;
/** Build number of the WEB bundle (GitHub run number). It follows over-the-air updates, unlike the APK's own versionCode. 0 = local/dev build. */
export const APP_BUILD = Number(import.meta.env.VITE_BUILD_NUMBER || 0);
/** Fingerprint of the native parts this APK was built with. A release with a different one needs a new APK; same one = over-the-air update. */
export const NATIVE_HASH: string = import.meta.env.VITE_NATIVE_HASH || '';
