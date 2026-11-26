import { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { useApp } from '../data/store';
import { commitMedia } from '../lib/media';
import { marginOf, unitCostOf } from '../lib/costing';
import { peso } from '../lib/format';
import { Field, ImagePicker, Sheet, StoredImage, Tag, TopBar } from '../ui/kit';
import type { MenuItem } from '../types';
import type { Nav } from './AdminApp';

const CATS = ['Meals', 'Pancit', 'Snacks', 'Drinks', 'Dessert'];

export function MenuPage({ nav }: { nav: Nav }) {
  const { snap, repo, run, toast, refresh } = useApp();
  const [edit, setEdit] = useState<Partial<MenuItem> | null>(null); const [busy, setBusy] = useState(false);
  const orig = edit?.id ? snap.menu.find(m => m.id === edit.id)?.imagePath ?? null : null;
  const cost = edit?.id ? unitCostOf(edit.id, snap.recipes, snap.ingredients) : 0; const mg = marginOf(edit?.price ?? 0, cost);

  async function save() {
    if (!edit?.name?.trim() || !(edit.price! >= 0)) return toast('Enter a name and a valid price.', 'err');
    setBusy(true);
    try {
      if (edit.imagePath && edit.imagePath !== orig) await commitMedia(repo, 'menu-images', edit.imagePath);   // file goes to Supabase Storage FIRST; the row stores the filename only
      await repo.saveMenuItem({ id: edit.id, name: edit.name.trim(), description: edit.description?.trim() ?? '', category: edit.category || 'Meals', price: Number(edit.price), imagePath: edit.imagePath ?? null, available: edit.available ?? true });
      toast('Menu saved ✓', 'ok'); setEdit(null); await refresh();
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not save', 'err'); } finally { setBusy(false); }
  }
  return (
    <>
      <TopBar title="Menu Management" onBack={() => nav.go({ more: null })} right={<button className="iconbtn" onClick={() => setEdit({ available: true, category: 'Meals', price: 0, imagePath: null })} aria-label="Add dish"><Plus size={18} /></button>} />
      <div className="scroll">
        {snap.menu.map(m => { const c = unitCostOf(m.id, snap.recipes, snap.ingredients); const g = marginOf(m.price, c); return (
          <div key={m.id} className="card mb-3 flex items-center gap-3 !p-3">
            <button onClick={() => setEdit(m)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><StoredImage bucket="menu-images" path={m.imagePath} category={m.category} className="h-16 w-16 flex-none rounded-xl" />
              <span className="min-w-0"><b className="block truncate">{m.name}</b><span className="text-[13px]">{peso(m.price)}</span>{c > 0 ? <span className="ml-2"><Tag tone={g.marginPct >= snap.settings.targetMarginPct ? 'green' : g.marginPct >= snap.settings.targetMarginPct * .7 ? 'gold' : 'red'}>{g.marginPct.toFixed(0)}% margin</Tag></span> : <small className="ml-2 text-[11px] text-[color:var(--muted)]">no recipe</small>}</span></button>
            <label className="flex flex-col items-center text-[10px] font-bold text-[color:var(--muted)]"><input type="checkbox" className="h-5 w-5 accent-yellow-500" checked={m.available} onChange={e => run(() => repo.saveMenuItem({ ...m, available: e.target.checked }))} />{m.available ? 'ON' : 'SOLD OUT'}</label>
          </div>); })}
      </div>
      {edit && (
        <Sheet title={edit.id ? 'Edit dish' : 'New dish'} onClose={() => setEdit(null)}>
          <ImagePicker bucket="menu-images" value={edit.imagePath ?? null} onChange={p => setEdit({ ...edit, imagePath: p })} category={edit.category} label="Add dish photo" />
          <Field label="Name"><input className="input" value={edit.name ?? ''} onChange={e => setEdit({ ...edit, name: e.target.value })} maxLength={80} /></Field>
          <Field label="Description"><input className="input" value={edit.description ?? ''} onChange={e => setEdit({ ...edit, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Category"><select className="input" value={edit.category} onChange={e => setEdit({ ...edit, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Price (₱)"><input className="input" type="number" inputMode="decimal" min="0" value={edit.price ?? ''} onChange={e => setEdit({ ...edit, price: e.target.value === '' ? undefined : Number(e.target.value) })} /></Field></div>
          {edit.id && <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-ink p-3 text-center text-white"><div><small className="block text-[10px] text-white/55">FOOD COST</small><b>{peso(cost)}</b></div><div><small className="block text-[10px] text-white/55">PROFIT</small><b className="text-gold">{peso(mg.profit)}</b></div><div><small className="block text-[10px] text-white/55">MARGIN</small><b>{mg.marginPct.toFixed(0)}%</b></div></div>}
          <label className="mt-3 flex items-center gap-2 text-[14px]"><input type="checkbox" className="h-5 w-5 accent-yellow-500" checked={edit.available ?? true} onChange={e => setEdit({ ...edit, available: e.target.checked })} /> Available to order</label>
          <button className="btn mt-5" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" size={18} />}Save dish</button>
          {edit.id && <button className="btn-line mt-2" onClick={() => { setEdit(null); nav.go({ more: 'costing' }); }}>Edit recipe & costing</button>}
        </Sheet>
      )}
    </>
  );
}
