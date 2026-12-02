// Styled replacement for the plain Android window.confirm() box: `if (await askConfirm({...})) ...`
import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { useBackClose } from '../lib/backStack';

export interface ConfirmOptions { title: string; message?: ReactNode; confirmLabel?: string; cancelLabel?: string; tone?: 'approve' | 'danger' | 'warn' }
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let show: ((p: Pending) => void) | null = null;

export function askConfirm(o: ConfirmOptions): Promise<boolean> {
  return new Promise(resolve => { if (show) show({ ...o, resolve }); else resolve(window.confirm(`${o.title}${typeof o.message === 'string' ? '\n' + o.message : ''}`)); });
}

export function ConfirmHost() {
  const [p, setP] = useState<Pending | null>(null);
  useEffect(() => { show = setP; return () => { show = null; }; }, []);
  const done = (ok: boolean) => { p?.resolve(ok); setP(null); };
  useBackClose(!!p, () => done(false));
  if (!p) return null;
  const tone = p.tone ?? 'warn';
  const Icon = tone === 'approve' ? CheckCircle2 : tone === 'danger' ? Trash2 : AlertTriangle;
  const iconCls = tone === 'approve' ? 'bg-green-100 text-green-600' : tone === 'danger' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-gold';
  return (
    <div className="fixed inset-0 z-[65] grid place-items-center bg-[#2B1408]/65 px-6" role="alertdialog" aria-modal="true" aria-label={p.title} onClick={() => done(false)}>
      <div className="pop w-full max-w-[340px] rounded-3xl bg-white p-6 text-center shadow-2xl" onClick={e => e.stopPropagation()}>
        <span className={'mx-auto grid h-16 w-16 place-items-center rounded-full ' + iconCls}><Icon size={30} /></span>
        <h2 className="mt-3 font-display text-[22px] font-bold text-ink">{p.title}</h2>
        {p.message && <div className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-black/70">{p.message}</div>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn-line btn-compact" onClick={() => done(false)}>{p.cancelLabel ?? 'Cancel'}</button>
          <button className={(tone === 'danger' ? 'btn-danger' : 'btn') + ' btn-compact'} onClick={() => done(true)}>{p.confirmLabel ?? 'OK'}</button>
        </div>
      </div>
    </div>
  );
}
