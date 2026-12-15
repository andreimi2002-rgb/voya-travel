/**
 * Verificarea catalogului înainte de build (rulează în `npm run build`).
 *  - identifică mediul (development / preview / production);
 *  - validează toate fișierele din catalog-data/;
 *  - OPREȘTE build-ul dacă în producție există orice înregistrare demonstrativă.
 */
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { assertNoDemoInProduction, countDemo, resolveEnvironment } from '../src/catalog/environment.ts';
import { validateCatalog } from '../src/catalog/validate.ts';

// VOYA_CATALOG_DIR permite testarea gărzii pe un folder temporar.
const root = process.env.VOYA_CATALOG_DIR || fileURLToPath(new URL('../catalog-data/', import.meta.url));
const environment = resolveEnvironment(process.env);
// Se citesc toate folderele, pentru ca garda să vadă și datele demo.
const { catalog, files, issues: fileIssues } = loadCatalogFiles(root, environment, { includeAll: true });
const issues = validateCatalog(catalog);
const errors = issues.filter(i => i.level === 'error');
const warnings = issues.filter(i => i.level === 'warning');

console.log(`[catalog] Mediu: ${environment} · fișiere: ${files.length} · pachete: ${catalog.packages.length} · oferte: ${catalog.offers.length} · înregistrări demo: ${countDemo(catalog)}`);
for (const i of fileIssues) console.warn(`[catalog] ${i.file}: ${i.message}`);
for (const w of warnings) console.warn(`[catalog] avertisment ${w.entity}/${w.id}: ${w.message}`);
for (const e of errors) console.error(`[catalog] EROARE ${e.entity}/${e.id}: ${e.message}`);

try {
  assertNoDemoInProduction(catalog, environment);
} catch (e) {
  console.error(`[catalog] ${(e as Error).message}`);
  process.exit(1);
}
if (errors.length) {
  console.error(`[catalog] ${errors.length} erori de validare — build oprit.`);
  process.exit(1);
}
console.log('[catalog] OK');
