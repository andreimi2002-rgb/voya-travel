/**
 * Accesul la catalog în timpul build-ului Astro (rulează în Node, niciodată în browser).
 * Mediul decide ce date sunt încărcate: în producție, folderul demo nu este citit deloc,
 * iar garda oprește build-ul dacă apar totuși date demonstrative.
 */
import { join } from 'node:path';
import { loadCatalogFiles } from '../catalog/load-files.ts';
import { assertNoDemoInProduction, resolveEnvironment } from '../catalog/environment.ts';
import type { AppEnvironment } from '../catalog/environment.ts';
import type { Catalog } from '../catalog/model.ts';

let cached: { catalog: Catalog; environment: AppEnvironment } | undefined;

export function getCatalog(): { catalog: Catalog; environment: AppEnvironment } {
  if (cached) return cached;
  const environment = resolveEnvironment(process.env);
  const root = process.env.VOYA_CATALOG_DIR || join(process.cwd(), 'catalog-data');
  const { catalog } = loadCatalogFiles(root, environment);
  assertNoDemoInProduction(catalog, environment);
  cached = { catalog, environment };
  return cached;
}
