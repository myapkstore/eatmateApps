import { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Loader2 } from 'lucide-react';
import jsQR from 'jsqr';
import { decodeQrImage } from '../lib/qr';
import { Sheet } from './kit';

/** QR reader: point the camera at a QR (read live on the phone), or upload a picture / screenshot of it.
 *  Nothing is uploaded or saved: only the text inside the QR is handed to `onResult`. */
export function QrScanSheet({ title = 'Scan QR', hint, onResult, onClose }: { title?: string; hint?: string; onResult: (text: string) => void | Promise<void>; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), file = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  const [state, setState] = useState<'starting' | 'live' | 'off'>('starting'); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);

  const finish = async (text: string) => { if (done.current) return; done.current = true; try { await onResult(text); } finally { onClose(); } };

  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, last = 0, alive = true;
    const canvas = document.createElement('canvas'); const g = canvas.getContext('2d', { willReadFrequently: true });
    const stop = () => { alive = false; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); };
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setState('off'); setMsg('This phone cannot open the camera here. Upload a picture of the QR instead.'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
        if (!alive) { stream.getTracks().forEach(t => t.stop()); return; }
        const v = video.current; if (!v) return; v.srcObject = stream; await v.play().catch(() => undefined); setState('live');
        const tick = (now: number) => {
          if (!alive || done.current) return;
          if (now - last > 120 && v.videoWidth && g) {          // about 8 looks per second is plenty and keeps the phone cool
            last = now; const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
            canvas.width = Math.round(v.videoWidth * k); canvas.height = Math.round(v.videoHeight * k);
            g.drawImage(v, 0, 0, canvas.width, canvas.height);
            const r = jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'attemptBoth' });
            if (r?.data) { stop(); void finish(r.data); return; }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) {
        setState('off');
        const name = e instanceof DOMException ? e.name : '';
        setMsg(name === 'NotAllowedError' || name === 'SecurityError' ? 'Camera permission is off. Allow the camera for this app in your phone settings, or upload a picture of the QR instead.' : 'The camera could not be started. Upload a picture of the QR instead.');
      }
    })();
    return stop;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upload = async (f?: File) => {
    if (!f) return; setBusy(true); setMsg('');
    try { const text = await decodeQrImage(f); if (!text) setMsg('No QR found in that picture. Use a clear, full picture of the QR.'); else await finish(text); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Could not read that picture.'); } finally { setBusy(false); }
  };

  return (
    <Sheet title={title} onClose={onClose}>
      {hint && <p className="mb-3 text-[13px] text-[color:var(--muted)]">{hint}</p>}
      <div className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-3xl bg-black">
        <video ref={video} className="h-full w-full object-cover" playsInline muted />
        {state === 'starting' && <div className="absolute inset-0 grid place-items-center text-white/80"><Loader2 className="animate-spin" size={30} /></div>}
        {state === 'off' && <div className="absolute inset-0 grid place-items-center p-5 text-center text-[13px] text-white/80"><span><Camera className="mx-auto mb-2" size={32} />Camera is not available</span></div>}
        {state === 'live' && <span className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-white/80" style={{ boxShadow: '0 0 0 999px rgba(0,0,0,.28)' }} />}
      </div>
      <p className="mt-3 text-center text-[12.5px] text-[color:var(--muted)]">{state === 'live' ? 'Hold the QR inside the frame. It is read by itself.' : 'You can also upload a picture or screenshot of the QR.'}</p>
      {msg && <p className="mt-2 rounded-xl bg-red-50 p-2.5 text-[12.5px] font-semibold text-red-800">{msg}</p>}
      <button type="button" className="btn-line mt-3 w-full" disabled={busy} onClick={() => file.current?.click()}>{busy ? <Loader2 className="animate-spin" size={16} /> : <ImageIcon size={16} />} Upload QR picture</button>
      <input ref={file} type="file" accept="image/*" hidden onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
    </Sheet>
  );
}
