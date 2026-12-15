/**
 * Separarea strictă a mediilor: Development (localhost), Deploy Preview și Production.
 * Datele demonstrative sunt permise numai în Development și Deploy Preview.
 *
 * Ordinea de decizie (fail-safe):
 *   1. VOYA_ENV explicit („development” | „preview” | „production”);
 *   2. CONTEXT de la Netlify („deploy-preview”/„branch-deploy” → preview, „production” → production);
 *   3. orice alt mediu de CI/hosting (variabila CI setată) → production, ca să nu scape date demo
 *      dacă proiectul este mutat la alt furnizor fără configurare;
 *   4. altfel (localhost) → development.
 */
import type { Catalog, DataOrigin } from './model.ts';
import { catalogEntities } from './model.ts';

export type AppEnvironment = 'development' | 'preview' | 'production';

type Env = Record<string, string | undefined>;

export function resolveEnvironment(env: Env): AppEnvironment {
  const explicit = env.VOYA_ENV?.trim();
  if (explicit) {
    if (explicit === 'development' || explicit === 'preview' || explicit === 'production') return explicit;
    throw new Error(`VOYA_ENV are o valoare necunoscută: „${explicit}”.`);
  }
  if (env.CONTEXT === 'deploy-preview' || env.CONTEXT === 'branch-deploy') return 'preview';
  if (env.CONTEXT === 'production') return 'production';
  if (env.CI && env.CI !== 'false' && env.CI !== '0') return 'production';
  return 'development';
}

export function allowedOrigins(environment: AppEnvironment): readonly DataOrigin[] {
  return environment === 'production' ? ['commercial'] : ['demo', 'commercial'];
}

/** Numărul de înregistrări demo, pe entități. */
export function countDemo(catalog: Catalog): number {
  return catalogEntities.reduce((n, e) => n + (catalog[e] as { origin: DataOrigin }[]).filter(x => x.origin === 'demo').length, 0);
}

/** Aruncă eroare dacă în producție există orice înregistrare demonstrativă. */
export function assertNoDemoInProduction(catalog: Catalog, environment: AppEnvironment): void {
  if (environment !== 'production') return;
  const demo = countDemo(catalog);
  if (demo > 0) {
    throw new Error(`Build de producție oprit: catalogul conține ${demo} înregistrări demonstrative. Datele demo nu au voie în producție.`);
  }
}

/** Filtrează catalogul la originile permise în mediul dat. */
export function catalogFor(catalog: Catalog, environment: AppEnvironment): Catalog {
  const allowed = allowedOrigins(environment);
  const keep = <T extends { origin: DataOrigin }>(items: T[]) => items.filter(i => allowed.includes(i.origin));
  return {
    suppliers: keep(catalog.suppliers),
    destinations: keep(catalog.destinations),
    hotels: keep(catalog.hotels),
    packages: keep(catalog.packages),
    offers: keep(catalog.offers),
  };
}
