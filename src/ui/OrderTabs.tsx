import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

/** Shopee-style "My Purchases" tabs: a row of icon tabs with a red count badge, plus small chips for the rest (All / Completed / Cancelled). */
export interface OTab { id: string; label: string; icon?: ReactNode; count?: number }

export function OrderTabs({ title, tabs, chips, value, onChange }: { title: string; tabs: OTab[]; chips: OTab[]; value: string; onChange: (id: string) => void }) {
  const all = chips[0];
  return (
    <div className="card !p-3.5">
      <div className="flex items-center justify-between gap-2">
        <b className="font-display text-[19px]">{title}</b>
        {all && <button type="button" className="flex items-center gap-0.5 text-[12.5px] font-bold text-[color:var(--muted)]" onClick={() => onChange(all.id)}>View all orders<ChevronRight size={16} /></button>}
      </div>
      <div className={'mt-3 grid gap-1 ' + (tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3')} role="tablist" aria-label={title}>
        {tabs.map(t => {
          const on = value === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(on && all ? all.id : t.id)} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1.5">
              <span className={'relative grid h-[50px] w-[50px] place-items-center rounded-2xl border transition-all ' + (on ? 'border-transparent text-white shadow-md' : 'bg-[#FFFCF8] text-[#3B1D0C]')} style={on ? { background: 'linear-gradient(135deg,#FF922E,#E85A0C)' } : { borderColor: '#F0D4B2' }}>
                {t.icon}
                {!!t.count && <span className="badge !-right-2 !-top-2 !min-h-[20px] !min-w-[20px] !text-[11px] ring-2 ring-white">{t.count > 99 ? '99+' : t.count}</span>}
              </span>
              <span className={'max-w-full truncate text-[12px] font-bold ' + (on ? 'text-[#C2410C]' : 'text-[#3B1D0C]')}>{t.label}</span>
            </button>);
        })}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label={title + ' filters'}>
        {chips.map(c => <button key={c.id} type="button" role="tab" aria-selected={value === c.id} className={'chip flex items-center gap-1.5' + (value === c.id ? ' on' : '')} onClick={() => onChange(c.id)}>{c.label}{!!c.count && <span className={'rounded-full px-1.5 text-[11px] ' + (value === c.id ? 'bg-white/25' : 'bg-black/[.07]')}>{c.count}</span>}</button>)}
      </div>
    </div>
  );
}
