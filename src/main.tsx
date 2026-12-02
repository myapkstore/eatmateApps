import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { AppProvider } from './data/store';
import { Toasts } from './ui/kit';
import { UpdateGate } from './ui/UpdateGate';
import { ConfirmHost } from './ui/confirm';
import { liveUpdateReady } from './lib/liveUpdate';

// __APP_ROLE__ is fixed at build time, so each APK only contains its own app.
async function boot() {
  void liveUpdateReady();   // tells the updater this web bundle started fine (otherwise it rolls back to the last working one)
  const App = __APP_ROLE__ === 'admin' ? (await import('./admin/AdminApp')).default : (await import('./client/ClientApp')).default;
  createRoot(document.getElementById('root')!).render(<React.StrictMode><UpdateGate><AppProvider><App /><Toasts /><ConfirmHost /></AppProvider></UpdateGate></React.StrictMode>);
}
void boot();
