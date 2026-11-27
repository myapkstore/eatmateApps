// Native Android tweaks applied after `cap add/sync` (runs from the Capacitor hooks in package.json).
// 1) Turn OFF Android/Google autofill for the whole app, so saved emails/passwords are never suggested or re-filled.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CAPACITOR_ROOT_DIR || process.cwd();
const javaRoot = process.env.JAVA_SRC_DIR || join(root, 'android', 'app', 'src', 'main', 'java');
if (!existsSync(javaRoot)) { console.log('[native] no android java dir yet - skipping'); process.exit(0); }

function find(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { const r = find(p); if (r) return r; }
    else if (n === 'MainActivity.java') return p;
  }
  return null;
}
const file = find(javaRoot);
if (!file) { console.log('[native] MainActivity.java not found - skipping'); process.exit(0); }
const src = readFileSync(file, 'utf8');
const pkg = /^\s*package\s+([\w.]+);/m.exec(src)?.[1];
if (!pkg || !src.includes('BridgeActivity')) { console.log('[native] unexpected MainActivity - leaving it alone'); process.exit(0); }
if (src.includes('IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS')) { console.log('[native] autofill already disabled'); process.exit(0); }

writeFileSync(file, `package ${pkg};

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // no password-manager / autofill popups inside the app (API 26+)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getWindow().getDecorView().setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }
    }
}
`);
console.log('[native] autofill disabled in', file);
