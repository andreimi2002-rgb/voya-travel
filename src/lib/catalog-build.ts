/**
 * Accesul la catalog în timpul build-ului Astro (rulează în Node, niciodată în browser).
 *
 * Sursa (0.3.1):
 * - `supabase`: ofertele publicate din baza de date (tabelul catalog_items) — implicit când proiectul e configurat;
 * - `files`: fișierele din catalog-data/ (ca până în 0.3.0) — implicit fără Supabase, sau cu VOYA_CATALOG_SOURCE=files.
 * Mediul decide ce date sunt permise: în producție, datele demo nu se încarcă, iar garda oprește build-ul dacă apar.
 */
import { join } from 'node:path';
import { loadCatalogFiles } from '../catalog/load-files.ts';
import { allowedOrigins, assertNoDemoInProduction, resolveEnvironment } from '../catalog/environment.ts';
import type { AppEnvironment } from '../catalog/environment.ts';
import type { Catalog } from '../catalog/model.ts';
import { catalogFromRows, PUBLIC_COLUMNS } from '../catalog/db.ts';
import type { DbRow } from '../catalog/db.ts';
import { errorsOnly, validateCatalog } from '../catalog/validate.ts';

export type CatalogSource = 'supabase' | 'files';
type Loaded = { catalog: Catalog; environment: AppEnvironment; source: CatalogSource };

let cached: Promise<Loaded> | undefined;

const env = (k: string) => process.env[k] ?? (import.meta.env?.[k] as string | undefined);

export function catalogSource(): CatalogSource {
  const explicit = env('VOYA_CATALOG_SOURCE');
  if (explicit === 'files' || explicit === 'supabase') return explicit;
  if (explicit) throw new Error(`VOYA_CATALOG_SOURCE are o valoare necunoscută: „${explicit}”.`);
  return env('PUBLIC_SUPABASE_URL') && env('PUBLIC_SUPABASE_PUBLISHABLE_KEY') ? 'supabase' : 'files';
}

/** Toate rândurile publicate, în pagini de câte 1000 (limita API-ului). */
export async function fetchPublishedRows(url: string, key: string): Promise<DbRow[]> {
  const rows: DbRow[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const res = await fetch(`${url}/rest/v1/catalog_items?select=${PUBLIC_COLUMNS}&published=eq.true&order=entity.asc,id.asc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + page - 1}`, 'Range-Unit': 'items' },
    });
    if (!res.ok) throw new Error(`Catalogul nu a putut fi citit din baza de date (${res.status}): ${(await res.text()).slice(0, 300)}`);
    const batch = (await res.json()) as DbRow[];
    rows.push(...batch);
    if (batch.length < page) return rows;
  }
}

async function load(): Promise<Loaded> {
  const environment = resolveEnvironment(process.env);
  let source = catalogSource();
  let catalog: Catalog;
  let rows: DbRow[] | null = null;
  if (source === 'supabase') {
    try {
      rows = await fetchPublishedRows(env('PUBLIC_SUPABASE_URL')!, env('PUBLIC_SUPABASE_PUBLISHABLE_KEY')!);
    } catch (e) {
      // Tabelul catalogului încă nu există (migrarea 0002 nerulată): numai în afara producției revenim la fișiere.
      if (environment === 'production' || !/PGRST205|42P01|catalog_items/.test(String(e))) throw e;
      console.warn('[catalog] ATENȚIE: tabelul catalog_items lipsește — se folosesc fișierele din catalog-data/. Rulează migrarea 0002.');
    }
    if (rows && !rows.some(r => r.entity === 'package') && environment !== 'production') {
      console.warn('[catalog] ATENȚIE: baza de date nu are încă pachete publicate — se folosesc fișierele din catalog-data/ (importă-le din /admin/ → Import).');
      rows = null;
    }
  }
  if (rows) {
    catalog = catalogFromRows(rows, allowedOrigins(environment)).catalog;
    const errors = errorsOnly(validateCatalog(catalog));
    if (errors.length) {
      throw new Error(`Catalogul din baza de date are ${errors.length} erori, de exemplu ${errors[0].entity}/${errors[0].id}: ${errors[0].message}`);
    }
    if (!catalog.packages.length) console.warn('[catalog] Baza de date nu are pachete publicate: site-ul se construiește fără oferte.');
  } else {
    if (source === 'supabase') source = 'files';
    const root = process.env.VOYA_CATALOG_DIR || join(process.cwd(), 'catalog-data');
    catalog = loadCatalogFiles(root, environment).catalog;
  }
  assertNoDemoInProduction(catalog, environment);
  console.log(`[catalog] sursa: ${source === 'supabase' ? 'baza de date' : 'fișiere'} · mediu: ${environment} · pachete: ${catalog.packages.length} · oferte: ${catalog.offers.length}`);
  return { catalog, environment, source };
}

/** Catalogul pentru build (încărcat o singură dată). */
export function getCatalog(): Promise<Loaded> {
  cached ??= load();
  return cached;
}
