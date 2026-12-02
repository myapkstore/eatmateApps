import { Capacitor } from '@capacitor/core';

export type ExportResult = 'shared' | 'saved' | 'downloaded';

/**
 * Exports rows as a CSV file.
 *  - Android app: writes a real file, then opens the phone share sheet (Drive, Gmail, Messenger, "Save to files"...).
 *    If sharing is cancelled/unavailable the file is saved in the phone's Documents folder instead.
 *  - Browser: normal download.
 * Throws if nothing worked, so the screen can show the real error instead of a fake "ready".
 */
export async function exportCsv(filename: string, rows: (string | number)[][]): Promise<ExportResult> {
  const esc = (v: string | number) => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = '\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n');   // BOM so Excel shows ₱ and Filipino letters correctly
  const safe = filename.replace(/[^\w.\-]+/g, '_');

  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    // 1) real file in the app cache, then the share sheet
    try {
      const f = await Filesystem.writeFile({ path: safe, data: text, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true });
      try { await Share.share({ title: safe, dialogTitle: 'Save or send report', url: f.uri }); return 'shared'; }
      catch (e) { if (!/cancel|abort|dismiss/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e))) throw e; }
    } catch { /* fall through to a saved copy */ }
    // 2) share cancelled/unavailable: keep a copy in Documents
    await Filesystem.writeFile({ path: safe, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    return 'saved';
  }

  const file = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = safe; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
