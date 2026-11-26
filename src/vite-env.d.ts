/// <reference types="vite/client" />
declare const __APP_ROLE__: 'client' | 'admin';
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_MAX_UPLOAD_MB?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
