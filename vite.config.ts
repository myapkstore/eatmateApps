import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const version: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')).version;

// The build MODE decides which app is compiled. `__APP_ROLE__` is a compile-time
// constant, so the other app's code is tree-shaken out: the Admin APK contains no
// customer screens and the Client APK contains no admin/costing code.
export default defineConfig(({ mode }) => {
  const role = mode === 'admin' ? 'admin' : 'client';
  return {
    base: './',
    plugins: [react()],
    define: { __APP_ROLE__: JSON.stringify(role), __APP_VERSION__: JSON.stringify(version) },
    build: { outDir: `dist-${role}`, chunkSizeWarningLimit: 900 },
  };
});
