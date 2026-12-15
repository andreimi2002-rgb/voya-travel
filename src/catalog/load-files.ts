/**
 * Încărcarea catalogului din fișiere, la build (Node). NU se importă din cod care rulează în browser.
 *
 * Structură:
 *   catalog-data/demo/*.json        → origin „demo” (date de test; interzise în producție)
 *   catalog-data/commercial/*.json  → origin „commercial”
 * Originea este dată de folder, nu de conținutul fișierului. Fiecare fișier declară
 * `meta.supplierId`, furnizorul căruia îi aparțin pachetele și ofertele.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsonAdapter } from './adapters/json.ts';
import type { Catalog, DataOrigin } from './model.ts';
import { mergeCatalogs } from './index.ts';
import { consolidateHotels } from './hotels.ts';
import { allowedOrigins } from './environment.ts';
import type { AppEnvironment } from './environment.ts';

export type FileIssue = { file: string; message: string };
export type LoadResult = { catalog: Catalog; files: string[]; issues: FileIssue[] };

const ORIGIN_FOLDERS: Record<DataOrigin, string> = { demo: 'demo', commercial: 'commercial' };

/**
 * Încarcă fișierele permise în mediul dat. În producție folderul demo nu este nici măcar citit;
 * dacă `includeAll` este true (verificare), se citesc toate, pentru ca garda să poată detecta datele demo.
 */
export function loadCatalogFiles(rootDir: string, environment: AppEnvironment, options: { includeAll?: boolean; importedAt?: string } = {}): LoadResult {
  const importedAt = options.importedAt ?? new Date().toISOString();
  const origins: readonly DataOrigin[] = options.includeAll ? ['demo', 'commercial'] : allowedOrigins(environment);
  const parts: Partial<Catalog>[] = [];
  const files: string[] = [];
  const issues: FileIssue[] = [];

  for (const origin of origins) {
    const dir = join(rootDir, ORIGIN_FOLDERS[origin]);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
      const file = join(dir, name);
      const text = readFileSync(file, 'utf8');
      let supplierId = '';
      try { supplierId = String((JSON.parse(text) as { meta?: { supplierId?: unknown } }).meta?.supplierId ?? ''); } catch { /* raportat de adaptor */ }
      if (!supplierId) issues.push({ file, message: 'Lipsește meta.supplierId.' });
      const result = jsonAdapter.parse(text, { supplierId, origin, importedAt });
      result.issues.forEach(i => issues.push({ file, message: `${i.field ? `[${i.field}${i.row !== undefined ? ` #${i.row}` : ''}] ` : ''}${i.message}` }));
      parts.push(result.catalog);
      files.push(file);
    }
  }
  // Un hotel vândut de mai mulți furnizori devine o singură fișă; registrul VOYA completează datele din feed-uri.
  const consolidated = consolidateHotels(mergeCatalogs(parts));
  consolidated.issues.forEach(i => issues.push({ file: '(hoteluri)', message: `${i.level === 'info' ? 'info' : 'atenție'} ${i.hotelId}: ${i.message}` }));
  return { catalog: consolidated.catalog, files, issues };
}
