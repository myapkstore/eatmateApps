// Phone BACK button support (works in the Android WebView and in browsers) with no native plugin.
// Every popup / sub-screen registers a "layer". Opening a layer pushes one browser-history entry; pressing BACK pops it and closes
// the TOPMOST layer only, so back always returns to the previous selection/screen. With no layer open, BACK exits the app as usual.
import { useEffect, useRef } from 'react';

interface Layer { id: number; close: () => void }
const stack: Layer[] = [];
let seq = 0; let skip = 0; let bound = false;

function onPop() {
  if (skip > 0) { skip--; return; }          // this pop was caused by us closing a layer from the UI
  const top = stack.pop();
  top?.close();
}

/** While `open` is true, the phone's BACK button calls `close` (once per layer, topmost first). */
export function useBackClose(open: boolean, close: () => void) {
  const ref = useRef(close); ref.current = close;
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    if (!bound) { window.addEventListener('popstate', onPop); bound = true; }
    const layer: Layer = { id: ++seq, close: () => ref.current() };
    stack.push(layer); window.history.pushState({ eatmateLayer: layer.id }, '');
    return () => {
      const i = stack.indexOf(layer);
      if (i >= 0) { stack.splice(i, 1); skip++; window.history.back(); }   // closed from the UI: remove its history entry
    };
  }, [open]);
}
