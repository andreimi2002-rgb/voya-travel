/**
 * Punctul de intrare al motorului de pachete (fără dependențe de Node sau browser).
 */
import type { Catalog } from './model.ts';
import { emptyCatalog } from './model.ts';
import { upsertOffers } from './offers.ts';

export * from './model.ts';
export * from './normalize.ts';
export * from './validate.ts';
export * from './offers.ts';
export * from './environment.ts';
export * from './hotels.ts';
export * from './facilities.ts';

/**
 * Combină mai multe surse (furnizori, canale) într-un singur catalog.
 * Ofertele sunt deduplicate după cheia furnizorului, păstrând verificarea cea mai recentă.
 * Celelalte entități se combină după id; un id repetat este semnalat la validare.
 */
export function mergeCatalogs(parts: Partial<Catalog>[]): Catalog {
  const out = emptyCatalog();
  for (const part of parts) {
    out.suppliers.push(...(part.suppliers ?? []));
    out.destinations.push(...(part.destinations ?? []));
    out.hotels.push(...(part.hotels ?? []));
    out.packages.push(...(part.packages ?? []));
    out.offers = upsertOffers(out.offers, part.offers ?? []).offers;
  }
  return out;
}
