import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The build MODE decides which app is compiled. `__APP_ROLE__` is a compile-time
// constant, so the other app's code is tree-shaken out: the Admin APK contains no
// customer screens and the Client APK contains no admin/costing code.
export default defineConfig(({ mode }) => {
  const role = mode === 'admin' ? 'admin' : 'client';
  return {
    base: './',
    plugins: [react()],
    define: { __APP_ROLE__: JSON.stringify(role) },
    build: { outDir: `dist-${role}`, chunkSizeWarningLimit: 900 },
  };
});
