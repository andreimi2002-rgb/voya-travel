/**
 * Catalogul în panoul /admin/ (0.3.1): citire, publicare / retragere, ofertă manuală, import din fișier.
 * Toate scrierile trec prin regulile RLS din supabase/migrations/0002_catalog_oferte.sql.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Availability, Catalog, Currency, DataOrigin, Offer, Price, ProductMealPlan, ProductTransport, SourceRef, TravelPackage } from '../../catalog/model.ts';
import { emptyCatalog } from '../../catalog/model.ts';
import type { CategoryId } from '../../data/categories.ts';
import { catalogFromRows, chunks, countByEntity, expiresAtFor, rowsWithIncoming, toDbItems } from '../../catalog/db.ts';
import { parseDecimal, slugify } from '../../catalog/normalize.ts';
import { addDays } from '../../lib/dates.ts';
import type { DbItem, DbRow } from '../../catalog/db.ts';
import { validateCatalog } from '../../catalog/validate.ts';
import type { CatalogIssue } from '../../catalog/validate.ts';
import { jsonAdapter } from '../../catalog/adapters/json.ts';

export type AdminRow = DbRow & { channel: string; import_run_id: string | null; updated_at: string; updated_by: string | null };

export type ImportRun = {
  id: string; started_at: string; finished_at: string | null; started_by: string | null; supplier_id: string;
  channel: string; origin: DataOrigin; file_name: string; mode: 'complet' | 'partial'; status: 'in-curs' | 'reusit' | 'esuat';
  counts: Record<string, number>; issues: string[];
};

export const ALL_ORIGINS: readonly DataOrigin[] = ['demo', 'commercial'];

/** Tot catalogul (inclusiv ce e retras), în pagini de câte 1000. */
export async function loadCatalogRows(db: SupabaseClient): Promise<AdminRow[]> {
  const out: AdminRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('catalog_items').select('*').order('entity').order('id').range(from, from + 999);
    if (error) throw error;
    out.push(...(data as AdminRow[]));
    if (data.length < 1000) return out;
  }
}

export async function loadEnvironment(db: SupabaseClient): Promise<string> {
  const { data } = await db.from('app_settings').select('value').eq('key', 'environment').maybeSingle();
  return (data?.value as string | undefined) ?? 'development';
}

export async function loadImportRuns(db: SupabaseClient): Promise<ImportRun[]> {
  const { data, error } = await db.from('import_runs').select('*').order('started_at', { ascending: false }).limit(30);
  if (error) throw error;
  return data as ImportRun[];
}

/** Publică sau retrage un pachet (ofertele lui urmează pachetul pe site). */
export async function setPublished(db: SupabaseClient, packageId: string, published: boolean): Promise<void> {
  const { error } = await db.from('catalog_items').update({ published }).eq('entity', 'package').eq('id', packageId);
  if (error) throw error;
}

/** Șterge definitiv un pachet și plecările lui (numai administratorii). */
export async function deletePackage(db: SupabaseClient, packageId: string): Promise<void> {
  const offers = await db.from('catalog_items').delete().eq('entity', 'offer').eq('parent_id', packageId);
  if (offers.error) throw offers.error;
  const pkg = await db.from('catalog_items').delete().eq('entity', 'package').eq('id', packageId);
  if (pkg.error) throw pkg.error;
}

/** Validează înregistrările noi în contextul catalogului existent; întoarce doar problemele lor. */
export function validateIncoming(existing: readonly DbRow[], incoming: readonly DbItem[], origin: DataOrigin): CatalogIssue[] {
  const { catalog } = catalogFromRows(rowsWithIncoming(existing, incoming, origin), ALL_ORIGINS, { includeUnpublished: true });
  const ids = new Set(incoming.map(i => i.id));
  return validateCatalog(catalog).filter(i => ids.has(i.id));
}

/** Salvează o ofertă introdusă manual: rândurile noi se adaugă, cele existente se actualizează; plecările scoase se retrag. */
export async function saveManual(db: SupabaseClient, items: DbItem[], origin: DataOrigin, existing: readonly AdminRow[], removedOfferIds: string[]): Promise<void> {
  const have = new Set(existing.map(r => `${r.entity}:${r.id}`));
  for (const i of items) {
    if (have.has(`${i.entity}:${i.id}`)) {
      const { error } = await db.from('catalog_items')
        .update({ data: i.data, supplier_id: i.supplier_id, parent_id: i.parent_id, ...(i.entity === 'offer' ? { published: true } : {}) })
        .eq('entity', i.entity).eq('id', i.id).eq('channel', 'manual');
      if (error) throw error;
    } else {
      const { error } = await db.from('catalog_items').insert({ ...i, origin, channel: 'manual', published: true });
      if (error) throw error;
    }
  }
  if (removedOfferIds.length) {
    const { error } = await db.from('catalog_items').update({ published: false }).eq('entity', 'offer').in('id', removedOfferIds);
    if (error) throw error;
  }
}

// ─── Import din fișier ─────────────────────────────────────────────────────────────────────────────────────

export type ParsedFile = {
  fileName: string;
  supplierId: string;
  origin: DataOrigin;
  items: DbItem[];
  parseIssues: string[];
};

/** Citește un fișier JSON în formatul universal (vezi docs/CATALOG.md) și îl transformă în rânduri de import. */
export function parseJsonFile(fileName: string, text: string, importedAt: string): ParsedFile {
  text = text.replace(/^﻿/, '');
  let raw: Record<string, unknown> & { meta?: { supplierId?: unknown } } = {};
  try { raw = JSON.parse(text); } catch { return { fileName, supplierId: '', origin: 'commercial', items: [], parseIssues: ['Fișierul nu este JSON valid.'] }; }
  const supplierId = String(raw.meta?.supplierId ?? '').trim();
  // Originea: demo numai dacă toate înregistrările din fișier se declară explicit demo.
  const declared = ['suppliers', 'destinations', 'hotels', 'packages', 'offers']
    .flatMap(k => (Array.isArray(raw[k]) ? (raw[k] as { origin?: unknown }[]) : []).map(r => r?.origin));
  const origin: DataOrigin = declared.length > 0 && declared.every(o => o === 'demo') ? 'demo' : 'commercial';
  const parseIssues: string[] = supplierId ? [] : ['Lipsește meta.supplierId (furnizorul fișierului).'];
  const result = jsonAdapter.parse(text, { supplierId, origin, importedAt });
  result.issues.forEach(i => parseIssues.push(`${i.field ? `[${i.field}${i.row !== undefined ? ` #${i.row}` : ''}] ` : ''}${i.message}`));
  return { fileName, supplierId, origin, items: toDbItems(result.catalog as Partial<Catalog>, supplierId), parseIssues };
}

/**
 * Verifică împreună toate fișierele alese (un fișier poate depinde de destinațiile sau hotelurile altuia),
 * în contextul catalogului existent. Întoarce problemele fiecărui fișier.
 */
export function validateFiles(existing: readonly DbRow[], files: readonly ParsedFile[]): Map<string, CatalogIssue[]> {
  let rows: DbRow[] = [...existing];
  for (const f of files) rows = rowsWithIncoming(rows, f.items, f.origin);
  const { catalog } = catalogFromRows(rows, ALL_ORIGINS, { includeUnpublished: true });
  const all = validateCatalog(catalog);
  const out = new Map<string, CatalogIssue[]>();
  for (const f of files) {
    const ids = new Set(f.items.map(i => i.id));
    out.set(f.fileName, all.filter(i => ids.has(i.id)));
  }
  return out;
}

export type ImportOutcome ={ runId: string; written: number; keptManual: number; retired: number };

/** Rulează importul unui fișier: un raport în import_runs, loturi de câte 400 de rânduri, apoi încheierea. */
export async function runImport(
  db: SupabaseClient, file: ParsedFile, mode: 'complet' | 'partial', warnings: string[], onProgress: (done: number, total: number) => void,
): Promise<ImportOutcome> {
  const run = await db.from('import_runs')
    .insert({ supplier_id: file.supplierId, channel: 'json', origin: file.origin, file_name: file.fileName, mode })
    .select('id').single();
  if (run.error) throw run.error;
  const runId = run.data.id as string;
  let written = 0, keptManual = 0, done = 0;
  try {
    for (const batch of chunks(file.items, 400)) {
      const { data, error } = await db.rpc('catalog_import_batch', { p_run: runId, p_items: batch });
      if (error) throw error;
      written += (data as { scrise: number }).scrise;
      keptManual += (data as { pastrate_manual: number }).pastrate_manual;
      done += batch.length;
      onProgress(done, file.items.length);
    }
    const counts = { ...countByEntity(file.items), scrise: written, pastrate_manual: keptManual };
    const fin = await db.rpc('catalog_import_finish', { p_run: runId, p_counts: counts, p_issues: warnings.slice(0, 200) });
    if (fin.error) throw fin.error;
    return { runId, written, keptManual, retired: (fin.data as { retrase: number }).retrase };
  } catch (e) {
    await db.from('import_runs').update({ status: 'esuat', finished_at: new Date().toISOString(), issues: [String((e as Error).message ?? e)] }).eq('id', runId);
    throw e;
  }
}

// ─── Oferta introdusă manual ───────────────────────────────────────────────────────────────────────────────

export type DepartureDraft = {
  /** Id-ul plecării existente (la editare); gol pentru o plecare nouă. */
  id?: string;
  date: string;
  city: string;
  amount: string;
  currency: Currency;
  basis: Price['basis'];
  availability: Availability;
  adults: number;
};

export type ManualDraft = {
  packageId?: string;
  demo: boolean;
  supplierId: string;
  newSupplierName: string;
  productType: CategoryId;
  title: string;
  destinationId: string;
  newDestination: { name: string; country: string; region: string };
  hotelMode: 'existing' | 'new' | 'none';
  hotelId: string;
  newHotel: { name: string; stars: string; area: string };
  accommodation: string;
  nights: number;
  transport: ProductTransport;
  mealPlan: ProductMealPlan;
  inclusions: string;
  exclusions: string;
  conditions: string;
  departures: DepartureDraft[];
};

export const NEW = '__nou';

export const emptyDeparture = (): DepartureDraft => ({ date: '', city: 'București', amount: '', currency: 'EUR', basis: 'per-person', availability: 'on-request', adults: 2 });

export const emptyDraft = (demo: boolean): ManualDraft => ({
  demo, supplierId: '', newSupplierName: '', productType: 'sejur', title: '', destinationId: '',
  newDestination: { name: '', country: '', region: '' }, hotelMode: 'existing', hotelId: '',
  newHotel: { name: '', stars: '', area: '' }, accommodation: '', nights: 7, transport: 'avion', mealPlan: 'all-inclusive',
  inclusions: '', exclusions: '', conditions: '', departures: [emptyDeparture()],
});

const idPart = (s: string, max: number) => slugify(s).slice(0, max).replace(/-+$/, '') || 'x';
const lines = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean);

/** Formularul pentru un pachet existent (numai cele introduse manual se editează). */
export function draftFromRows(rows: readonly AdminRow[], packageId: string): ManualDraft | null {
  const pkgRow = rows.find(r => r.entity === 'package' && r.id === packageId);
  if (!pkgRow) return null;
  const p = pkgRow.data as unknown as TravelPackage;
  const offers = rows.filter(r => r.entity === 'offer' && r.parent_id === packageId && r.published).map(r => r.data as unknown as Offer);
  return {
    packageId, demo: pkgRow.origin === 'demo', supplierId: p.source.supplierId, newSupplierName: '', productType: p.productType, title: p.title,
    destinationId: p.destinationIds[0] ?? '', newDestination: { name: '', country: '', region: '' },
    hotelMode: p.hotelIds.length ? 'existing' : 'none', hotelId: p.hotelIds[0] ?? '', newHotel: { name: '', stars: '', area: '' },
    accommodation: p.accommodation ?? '', nights: p.nights, transport: p.transport, mealPlan: p.mealPlan,
    inclusions: p.inclusions.join('\n'), exclusions: p.exclusions.join('\n'), conditions: p.conditions ?? '',
    departures: offers.sort((a, b) => a.departureDate.localeCompare(b.departureDate)).map(o => ({
      id: o.id, date: o.departureDate, city: o.departureCity ?? '', amount: String(o.price.amount), currency: o.price.currency,
      basis: o.price.basis, availability: o.availability, adults: o.occupancy.adults,
    })),
  };
}

export type ManualBuild = { packageId: string; origin: DataOrigin; items: DbItem[]; removedOfferIds: string[]; problems: string[] };

/**
 * Formularul → înregistrările de salvat: furnizorul / destinația / hotelul noi (dacă e cazul), pachetul și plecările.
 * `problems` conține erorile de completare; validarea completă a catalogului se face separat (validateIncoming).
 */
export function buildManualItems(d: ManualDraft, rows: readonly AdminRow[], now: Date, random = Math.random): ManualBuild {
  const origin: DataOrigin = d.demo ? 'demo' : 'commercial';
  const at = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const problems: string[] = [];
  const exists = (entity: string, id: string) => rows.some(r => r.entity === entity && r.id === id);
  const part: Catalog = emptyCatalog();

  let supplierId = d.supplierId;
  if (supplierId === NEW) {
    if (!d.newSupplierName.trim()) problems.push('Scrie numele furnizorului (tour-operatorului).');
    supplierId = `${d.demo ? 'demo-' : ''}furnizor-${idPart(d.newSupplierName, 40)}`;
    if (exists('supplier', supplierId)) problems.push('Furnizorul există deja — alege-l din listă.');
    else part.suppliers.push({ id: supplierId, name: d.newSupplierName.trim(), origin, active: true });
  } else if (!supplierId) problems.push('Alege furnizorul.');

  const packageId = d.packageId ?? `${d.demo ? 'demo-' : ''}voya-${idPart(d.title, 50)}-${Math.floor(random() * 36 ** 4).toString(36).padStart(4, '0')}`;
  const source = (externalId: string): SourceRef => ({ supplierId, externalId, channel: 'manual', importedAt: at });

  let destinationId = d.destinationId;
  if (destinationId === NEW) {
    const nd = d.newDestination;
    if (!nd.name.trim() || !nd.country.trim()) problems.push('Destinația nouă are nevoie de nume și țară.');
    destinationId = `${d.demo ? 'demo-' : ''}${idPart(nd.name, 60)}`;
    if (exists('destination', destinationId)) problems.push('Destinația există deja — alege-o din listă.');
    else part.destinations.push({ id: destinationId, origin, name: nd.name.trim(), country: nd.country.trim(), ...(nd.region.trim() ? { region: nd.region.trim() } : {}), media: [] });
  } else if (!destinationId) problems.push('Alege destinația.');

  const hotelIds: string[] = [];
  if (d.hotelMode === 'existing') {
    if (d.hotelId) hotelIds.push(d.hotelId); else problems.push('Alege hotelul sau marchează „fără hotel unic”.');
  } else if (d.hotelMode === 'new') {
    const nh = d.newHotel;
    if (!nh.name.trim()) problems.push('Scrie numele hotelului.');
    const id = `${d.demo ? 'demo-' : ''}h-${idPart(nh.name, 60)}`;
    if (exists('hotel', id)) problems.push('Hotelul există deja — alege-l din listă.');
    else {
      const stars = nh.stars ? Number(nh.stars) : undefined;
      part.hotels.push({
        id, origin, name: nh.name.trim(), destinationId, ...(stars ? { stars } : {}), ...(nh.area.trim() ? { area: nh.area.trim() } : {}),
        facilities: [], media: [], source: source(id),
      });
    }
    hotelIds.push(id);
  } else if (!d.accommodation.trim()) problems.push('Descrie cazarea (de ex. „Hoteluri de 3★ pe traseu”).');

  part.packages.push({
    id: packageId, origin, source: source(packageId), productType: d.productType, title: d.title.trim(),
    destinationIds: destinationId ? [destinationId] : [], hotelIds, nights: Number(d.nights), transport: d.transport, mealPlan: d.mealPlan,
    ...(d.accommodation.trim() ? { accommodation: d.accommodation.trim() } : {}),
    inclusions: lines(d.inclusions), exclusions: lines(d.exclusions), ...(d.conditions.trim() ? { conditions: d.conditions.trim() } : {}),
    status: 'active',
  });

  if (!d.departures.length) problems.push('Adaugă cel puțin o plecare.');
  const used = new Set<string>();
  d.departures.forEach((dep, n) => {
    const amount = parseDecimal(dep.amount);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dep.date)) problems.push(`Plecarea ${n + 1}: alege data.`);
    if (amount === null) problems.push(`Plecarea ${n + 1}: prețul nu este un număr.`);
    let id = dep.id ?? `${packageId}-${dep.date.replace(/-/g, '')}-${idPart(dep.city || 'fara-transport', 20)}`;
    for (let k = 2; !dep.id && used.has(id); k++) id = `${packageId}-${dep.date.replace(/-/g, '')}-${idPart(dep.city || 'fara-transport', 20)}-${k}`;
    used.add(id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dep.date)) return;
    part.offers.push({
      id, origin, packageId, source: source(id), departureDate: dep.date, returnDate: addDays(dep.date, Number(d.nights)),
      departureCity: dep.city.trim() || null, occupancy: { adults: Number(dep.adults) || 1, childrenAges: [] },
      price: { amount: amount ?? NaN, currency: dep.currency, basis: dep.basis, taxesIncluded: true },
      availability: dep.availability, verifiedAt: at, expiresAt: expiresAtFor(dep.date),
    });
  });

  const kept = new Set(part.offers.map(o => o.id));
  const removedOfferIds = rows.filter(r => r.entity === 'offer' && r.parent_id === packageId && r.published && !kept.has(r.id)).map(r => r.id);
  const items = toDbItems(part, supplierId);
  for (const i of items) if (!/^[a-z0-9][a-z0-9:_-]{0,119}$/.test(i.id)) problems.push(`Identificator invalid generat: ${i.id}`);
  return { packageId, origin, items, removedOfferIds, problems };
}
