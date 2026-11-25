/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ROLE?: "client" | "admin";
}
interface ImportMeta { readonly env: ImportMetaEnv; }
