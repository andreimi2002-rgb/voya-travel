/**
 * Introducere manuală (viitorul panou de administrare, 0.3.0). Înregistrările sunt deja în
 * formatul universal; adaptorul doar completează sursa și originea, ca la orice alt import.
 */
import type { Catalog } from '../model.ts';
import { emptyCatalog } from '../model.ts';
import type { ImportContext, ImportResult, SourceAdapter } from './types.ts';

export const manualAdapter: SourceAdapter<Partial<Catalog>> = {
  channel: 'manual',
  parse(input: Partial<Catalog>, ctx: ImportContext): ImportResult {
    const catalog = { ...emptyCatalog(), ...structuredClone(input) };
    const stamp = <T extends { origin: string }>(item: T): T => ({ ...item, origin: ctx.origin });
    catalog.suppliers = catalog.suppliers.map(stamp);
    catalog.destinations = catalog.destinations.map(stamp);
    catalog.hotels = catalog.hotels.map(stamp);
    const withSource = <T extends { id: string; source: { externalId?: string } }>(item: T): T => ({
      ...item,
      origin: ctx.origin,
      source: { supplierId: ctx.supplierId, externalId: item.source?.externalId || item.id, channel: 'manual' as const, importedAt: ctx.importedAt },
    });
    catalog.packages = catalog.packages.map(withSource);
    catalog.offers = catalog.offers.map(withSource);
    return { catalog, issues: [] };
  },
};
