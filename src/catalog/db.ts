/**
 * Catalogul în baza de date (0.3.1): conversia între modelul universal și rândurile tabelului `catalog_items`.
 * Cod pur, fără dependențe de Node sau browser: îl folosesc importul din panou, build-ul site-ului și testele.
 */
import type { Catalog, CatalogEntity, DataOrigin } from './model.ts';
import { emptyCatalog } from './model.ts';
import { mergeCatalogs } from './index.ts';
import { consolidateHotels } from './hotels.ts';
import type { HotelIssue } from './hotels.ts';

export type DbEntity = 'supplier' | 'destination' | 'hotel' | 'package' | 'offer';

export const entityOf: Record<CatalogEntity, DbEntity> = {
  suppliers: 'supplier', destinations: 'destination', hotels: 'hotel', packages: 'package', offers: 'offer',
};
export const collectionOf: Record<DbEntity, CatalogEntity> = {
  supplier: 'suppliers', destination: 'destinations', hotel: 'hotels', package: 'packages', offer: 'offers',
};

/** Rândul trimis la import (originea și canalul vin din importul curent). */
export type DbItem = { entity: DbEntity; id: string; supplier_id: string | null; parent_id: string | null; data: Record<string, unknown> };

/** Rândul citit din baza de date. */
export type DbRow = DbItem & { origin: DataOrigin; published: boolean; updated_at?: string };

/** Coloanele pe care site-ul (rolul anon) are voie să le citească. */
export const PUBLIC_COLUMNS = 'entity,id,origin,supplier_id,parent_id,published,data,updated_at';

/** Catalogul (sau o parte din el) → rânduri pentru import. Ordinea: întâi entitățile de care depind celelalte. */
export function toDbItems(c: Partial<Catalog>, supplierId: string): DbItem[] {
  const items: DbItem[] = [];
  for (const s of c.suppliers ?? []) items.push({ entity: 'supplier', id: s.id, supplier_id: s.id, parent_id: null, data: { ...s } });
  for (const d of c.destinations ?? []) items.push({ entity: 'destination', id: d.id, supplier_id: supplierId, parent_id: null, data: { ...d } });
  for (const h of c.hotels ?? []) items.push({ entity: 'hotel', id: h.id, supplier_id: h.source?.supplierId ?? supplierId, parent_id: null, data: { ...h } });
  for (const p of c.packages ?? []) items.push({ entity: 'package', id: p.id, supplier_id: p.source.supplierId, parent_id: null, data: { ...p } });
  for (const o of c.offers ?? []) items.push({ entity: 'offer', id: o.id, supplier_id: o.source.supplierId, parent_id: o.packageId, data: { ...o } });
  return items;
}

/**
 * Rândurile din baza de date → catalogul folosit de site.
 * - se păstrează doar înregistrările publicate și cu originile permise în mediul curent;
 * - ofertele unui pachet retras (sau absent) nu se afișează;
 * - hotelurile din feed-uri se unesc cu registrul VOYA, ca la citirea din fișiere.
 */
export function catalogFromRows(
  rows: readonly DbRow[], allowed: readonly DataOrigin[], options: { includeUnpublished?: boolean } = {},
): { catalog: Catalog; issues: HotelIssue[] } {
  const part = emptyCatalog();
  for (const r of rows) {
    if ((!r.published && !options.includeUnpublished) || !allowed.includes(r.origin)) continue;
    // originea din coloană are prioritate (ea e verificată de baza de date)
    (part[collectionOf[r.entity]] as unknown[]).push({ ...r.data, origin: r.origin });
  }
  const packages = new Set(part.packages.map(p => p.id));
  part.offers = part.offers.filter(o => packages.has(o.packageId));
  const { catalog, issues } = consolidateHotels(mergeCatalogs([part]));
  return { catalog, issues };
}

/** Împarte o listă în bucăți (importul trimite câte un lot pe apel). */
export function chunks<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** Numărul de înregistrări pe entități, pentru rapoarte. */
export function countByEntity(items: readonly { entity: DbEntity }[]): Record<DbEntity, number> {
  const out: Record<DbEntity, number> = { supplier: 0, destination: 0, hotel: 0, package: 0, offer: 0 };
  for (const i of items) out[i.entity]++;
  return out;
}

/**
 * Validarea unui import (sau a unei oferte introduse manual) în contextul catalogului existent:
 * înregistrările noi le înlocuiesc pe cele cu același id, apoi se validează totul, ca la build.
 * Se raportează numai problemele înregistrărilor noi.
 */
export function rowsWithIncoming(existing: readonly DbRow[], incoming: readonly DbItem[], origin: DataOrigin): DbRow[] {
  const key = (r: { entity: string; id: string }) => `${r.entity}:${r.id}`;
  const replaced = new Set(incoming.map(key));
  return [
    ...existing.filter(r => !replaced.has(key(r))),
    ...incoming.map(i => ({ ...i, origin, published: true })),
  ];
}

/** Data de expirare a unei plecări: sfârșitul zilei dinaintea plecării (regula catalogului VOYA). */
export function expiresAtFor(departureDate: string): string {
  const d = new Date(`${departureDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return `${d.toISOString().slice(0, 10)}T23:59:59Z`;
}
