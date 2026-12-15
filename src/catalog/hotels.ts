/**
 * Consolidarea hotelurilor: fiecare hotel real are o singură fișă (și o singură pagină), oricâți furnizori l-ar vinde.
 *
 * Două straturi:
 *  1. **Registrul VOYA** — fișierele cu `meta.supplierId: "voya"`: fișe verificate de echipă (descriere, adresă,
 *     facilități, fotografii autorizate, denumiri alternative, coduri la furnizori). Au prioritate.
 *  2. **Feed-urile furnizorilor** — hotelurile care vin odată cu pachetele (nume, stele, zonă, facilități ca text liber).
 *
 * Fiecare hotel din feed este legat de o fișă astfel: (a) după codul lui la furnizor („furnizor:cod”, din
 * `supplierCodes`), (b) după nume + destinație, ignorând cuvinte ca „Hotel”, „Resort”, „Spa”, „Adults Only” și
 * textul dintre paranteze, (c) după același id. Dacă nu se potrivește nimic, se creează automat o fișă nouă
 * (semnalată pentru completare). Câmpurile lipsă din fișă se completează din feed; diferențele se raportează.
 */
import type { Catalog, Hotel, SourceRef } from './model.ts';
import { foldText, slugify, sourceKey } from './normalize.ts';
import { isFacilityCode, normalizeFacility } from './facilities.ts';

/** Furnizorul „virtual” al registrului de hoteluri VOYA. */
export const HOTEL_REGISTRY_SUPPLIER = 'voya';

export type HotelIssue = { level: 'warning' | 'info'; hotelId: string; message: string };

const IGNORED_WORDS = new Set(['hotel', 'hotels', 'hotelul', 'resort', 'resorts', 'spa', 'and', 'the', 'si', 'adults', 'only', 'adult', 'all', 'inclusive', 'by']);

const withoutParens = (name: string) => name.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();

/** Cheia de potrivire: destinația + cuvintele semnificative ale numelui, în ordine alfabetică. */
export function hotelMatchKey(name: string, destinationId: string): string {
  const words = foldText(withoutParens(name)).split(' ').filter(w => w && !IGNORED_WORDS.has(w));
  return `${destinationId}|${[...new Set(words)].sort().join(' ')}`;
}

const isRegistry = (h: Hotel) => h.source?.supplierId === HOTEL_REGISTRY_SUPPLIER;

/** Ordinea în care feed-urile completează fișa: comercial înaintea demo, apoi importul cel mai recent. */
const feedPriority = (a: Hotel, b: Hotel) =>
  (a.origin === b.origin ? 0 : a.origin === 'commercial' ? -1 : 1) || (b.source?.importedAt ?? '').localeCompare(a.source?.importedAt ?? '');

export function consolidateHotels(c: Catalog): { catalog: Catalog; issues: HotelIssue[] } {
  const issues: HotelIssue[] = [];
  const hotels = new Map<string, Hotel>();
  const byName = new Map<string, string>();
  const byCode = new Map<string, string>();

  const normalizedFacilities = (list: string[], hotelId: string) => {
    const out: string[] = [];
    for (const raw of list ?? []) {
      const code = isFacilityCode(raw) ? raw : normalizeFacility(raw);
      if (!code) issues.push({ level: 'warning', hotelId, message: `Facilitate necunoscută „${raw}” — adaug-o în src/catalog/facilities.ts.` });
      else if (!out.includes(code)) out.push(code);
    }
    return out;
  };
  const index = (h: Hotel) => {
    for (const n of [h.name, ...(h.aliases ?? [])]) byName.set(hotelMatchKey(n, h.destinationId), h.id);
    for (const code of h.supplierCodes ?? []) byCode.set(code, h.id);
  };

  // 1. Registrul VOYA
  for (const h of c.hotels.filter(isRegistry)) {
    if (hotels.has(h.id)) { issues.push({ level: 'warning', hotelId: h.id, message: 'Fișă dublată în registrul de hoteluri — se păstrează prima.' }); continue; }
    const hotel: Hotel = { ...h, facilities: normalizedFacilities(h.facilities, h.id), media: [...(h.media ?? [])], aliases: [...(h.aliases ?? [])], sources: [] };
    hotels.set(h.id, hotel);
    index(hotel);
  }

  // 2. Hotelurile din feed-uri
  const remap = new Map<string, string>();
  for (const h of c.hotels.filter(x => !isRegistry(x)).sort(feedPriority)) {
    const supplierId = h.source?.supplierId ?? '';
    const code = sourceKey(supplierId, h.source?.externalId ?? h.id);
    const sameId = hotels.get(h.id);
    let id = byCode.get(code) ?? byName.get(hotelMatchKey(h.name, h.destinationId))
      ?? (sameId && sameId.destinationId === h.destinationId ? sameId.id : undefined);

    if (!id) {
      id = hotels.has(h.id) ? uniqueId(`hotel-${slugify(withoutParens(h.name))}`, hotels) : h.id;
      const created: Hotel = { ...h, id, facilities: [], media: [], aliases: [], supplierCodes: undefined, sources: [] };
      hotels.set(id, created);
      index(created);
      issues.push({ level: 'info', hotelId: id, message: `Fișă creată automat din feed-ul „${supplierId}” — de verificat și completat în registrul VOYA.` });
    }
    const target = hotels.get(id)!;
    mergeInto(target, h, normalizedFacilities(h.facilities, id), issues);
    remap.set(sourceKey(supplierId, h.id), id);
  }

  const packages = c.packages.map(p => {
    const supplierId = p.source?.supplierId ?? '';
    const ids = p.hotelIds.map(hid => remap.get(sourceKey(supplierId, hid)) ?? hid);
    return { ...p, hotelIds: [...new Set(ids)] };
  });
  return { catalog: { ...c, hotels: [...hotels.values()], packages }, issues };
}

function uniqueId(base: string, taken: Map<string, unknown>): string {
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}

function mergeInto(target: Hotel, from: Hotel, facilities: string[], issues: HotelIssue[]) {
  if (from.stars !== undefined) {
    if (target.stars === undefined) target.stars = from.stars;
    else if (target.stars !== from.stars) {
      issues.push({ level: 'warning', hotelId: target.id, message: `Categorie diferită: fișa are ${target.stars}★, „${from.source?.supplierId}” trimite ${from.stars}★.` });
    }
  }
  target.area ??= from.area;
  target.description ??= from.description;
  target.address ??= from.address;
  target.website ??= from.website;
  target.info ??= from.info;
  for (const f of facilities) if (!target.facilities.includes(f)) target.facilities.push(f);
  for (const m of from.media ?? []) if (!target.media.some(x => x.url === m.url)) target.media.push(m);
  if (foldText(from.name) !== foldText(target.name) && !(target.aliases ?? []).some(a => foldText(a) === foldText(from.name))) {
    (target.aliases ??= []).push(from.name);
  }
  if (from.source) (target.sources ??= []).push(from.source as SourceRef);
}

/** Adresele paginilor de hotel: numele fără paranteze; la nume identice se adaugă destinația, apoi un număr. */
export function hotelSlugs(hotels: readonly Hotel[]): Map<string, string> {
  const out = new Map<string, string>();
  const used = new Set<string>();
  for (const h of [...hotels].sort((a, b) => a.id.localeCompare(b.id))) {
    const base = slugify(withoutParens(h.name)).replace(/^hotel-/, '') || h.id;
    let slug = used.has(base) ? `${base}-${h.destinationId}` : base;
    for (let i = 2; used.has(slug); i++) slug = `${base}-${h.destinationId}-${i}`;
    used.add(slug);
    out.set(h.id, slug);
  }
  return out;
}
