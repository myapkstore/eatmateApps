/// <reference types="vite/client" />
declare const __APP_ROLE__: 'client' | 'admin';
declare const __APP_VERSION__: string;
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_MAX_UPLOAD_MB?: string;
  readonly VITE_BUILD_NUMBER?: string;
  readonly VITE_NATIVE_HASH?: string;
  readonly VITE_GITHUB_REPO?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
