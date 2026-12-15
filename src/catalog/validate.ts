/**
 * Validarea integrității catalogului: identificatori unici, referințe existente, date coerente,
 * prețuri valide, drepturi media complete și consecvența marcajului demo/comercial.
 */
import { categoryIds } from '../data/categories.ts';
import { daysBetween, parseIsoDate } from '../lib/dates.ts';
import { availabilityValues, catalogEntities, currencyValues, mealPlanValues, transportValues } from './model.ts';
import type { Catalog, CatalogEntity, DataOrigin, MediaAsset } from './model.ts';
import { isFacilityCode } from './facilities.ts';

export type CatalogIssue = { level: 'error' | 'warning'; entity: CatalogEntity; id: string; message: string };

const isDateTime = (s: string) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(s) && !Number.isNaN(Date.parse(s));
const isOrigin = (o: unknown): o is DataOrigin => o === 'demo' || o === 'commercial';

export function validateCatalog(c: Catalog): CatalogIssue[] {
  const issues: CatalogIssue[] = [];
  const err = (entity: CatalogEntity, id: string, message: string) => issues.push({ level: 'error', entity, id, message });
  const warn = (entity: CatalogEntity, id: string, message: string) => issues.push({ level: 'warning', entity, id, message });

  // Identificatori unici și marcaj de origine pe fiecare entitate
  for (const entity of catalogEntities) {
    const seen = new Set<string>();
    for (const item of c[entity] as { id: string; origin: unknown }[]) {
      if (!item.id) err(entity, '(fără id)', 'Lipsește identificatorul.');
      else if (seen.has(item.id)) err(entity, item.id, 'Identificator duplicat.');
      seen.add(item.id);
      if (!isOrigin(item.origin)) err(entity, item.id, 'Marcajul de origine trebuie să fie „demo” sau „commercial”.');
    }
  }

  const suppliers = new Map(c.suppliers.map(s => [s.id, s]));
  const destinations = new Map(c.destinations.map(d => [d.id, d]));
  const hotels = new Map(c.hotels.map(h => [h.id, h]));
  const packages = new Map(c.packages.map(p => [p.id, p]));

  const checkMedia = (entity: CatalogEntity, id: string, media: MediaAsset[]) => {
    for (const m of media) {
      const cr = m.credit;
      if (!m.url || !m.alt) err(entity, id, `Imaginea ${m.id} nu are URL sau text alternativ.`);
      if (!cr || !cr.author || !cr.source || !cr.sourceUrl || !cr.license || parseIsoDate(cr.verifiedAt ?? '') === null) {
        err(entity, id, `Imaginea ${m.id} nu are drepturile de utilizare documentate (autor, sursă, licență, dată).`);
      }
    }
  };

  for (const s of c.suppliers) {
    if (s.origin === 'commercial' && !s.contractRef) warn('suppliers', s.id, 'Furnizor comercial fără referință de contract.');
  }

  for (const d of c.destinations) checkMedia('destinations', d.id, d.media);

  for (const h of c.hotels) {
    const dest = destinations.get(h.destinationId);
    if (!dest) err('hotels', h.id, `Destinația „${h.destinationId}” nu există.`);
    else if (dest.origin === 'demo' && h.origin === 'commercial') err('hotels', h.id, 'Un hotel comercial nu poate depinde de o destinație demo.');
    if (h.stars !== undefined && !(Number.isInteger(h.stars) && h.stars >= 1 && h.stars <= 5)) err('hotels', h.id, 'Categoria trebuie să fie între 1 și 5 stele.');
    checkMedia('hotels', h.id, h.media);
    if (!h.name?.trim()) err('hotels', h.id, 'Lipsește numele hotelului.');
    if (h.website && !/^https:\/\//.test(h.website)) warn('hotels', h.id, 'Site-ul oficial trebuie să fie un link https.');
    if (h.info && (!/^https:\/\//.test(h.info.sourceUrl ?? '') || parseIsoDate(h.info.verifiedAt ?? '') === null)) warn('hotels', h.id, 'Sursa informațiilor trebuie să aibă link https și dată de verificare.');
    const unknown = (h.facilities ?? []).filter(f => !isFacilityCode(f));
    if (unknown.length) warn('hotels', h.id, `Facilități necunoscute: ${unknown.join(', ')}.`);
  }

  for (const p of c.packages) {
    const supplier = suppliers.get(p.source?.supplierId);
    if (!supplier) err('packages', p.id, `Furnizorul „${p.source?.supplierId}” nu există.`);
    else if (supplier.origin !== p.origin) err('packages', p.id, 'Originea pachetului diferă de cea a furnizorului.');
    if (!categoryIds.includes(p.productType)) err('packages', p.id, `Tip de produs necunoscut: „${p.productType}”.`);
    if (!p.title?.trim()) err('packages', p.id, 'Lipsește titlul.');
    if (!p.destinationIds.length) err('packages', p.id, 'Pachetul trebuie să aibă cel puțin o destinație.');
    p.destinationIds.forEach(id => { if (!destinations.has(id)) err('packages', p.id, `Destinația „${id}” nu există.`); });
    p.hotelIds.forEach(id => {
      const h = hotels.get(id);
      if (!h) err('packages', p.id, `Hotelul „${id}” nu există.`);
      else if (h.origin === 'demo' && p.origin === 'commercial') err('packages', p.id, `Pachet comercial cu hotel demo („${id}”).`);
    });
    if (!Number.isInteger(p.nights) || p.nights < 1 || p.nights > 60) err('packages', p.id, 'Numărul de nopți trebuie să fie între 1 și 60.');
    if (!transportValues.includes(p.transport)) err('packages', p.id, `Transport necunoscut: „${p.transport}”.`);
    if (!mealPlanValues.includes(p.mealPlan)) err('packages', p.id, `Regim de masă necunoscut: „${p.mealPlan}”.`);
  }

  for (const o of c.offers) {
    const p = packages.get(o.packageId);
    if (!p) err('offers', o.id, `Pachetul „${o.packageId}” nu există.`);
    else if (p.origin !== o.origin) err('offers', o.id, 'Originea ofertei diferă de cea a pachetului.');
    if (!suppliers.has(o.source?.supplierId)) err('offers', o.id, `Furnizorul „${o.source?.supplierId}” nu există.`);

    const nights = daysBetween(o.departureDate, o.returnDate);
    if (nights === null) err('offers', o.id, 'Datele de plecare/întoarcere nu sunt valide.');
    else if (nights < 1) err('offers', o.id, 'Data întoarcerii trebuie să fie după plecare.');
    else if (p && nights !== p.nights) warn('offers', o.id, `Oferta are ${nights} nopți, pachetul ${p.nights}.`);

    if (p && p.transport !== 'fara-transport' && p.transport !== 'autoturism' && !o.departureCity) {
      err('offers', o.id, 'Oferta cu transport inclus trebuie să aibă oraș de plecare.');
    }
    if (!Number.isInteger(o.occupancy?.adults) || o.occupancy.adults < 1) err('offers', o.id, 'Ocuparea trebuie să includă cel puțin un adult.');
    if (o.occupancy?.childrenAges.some(a => !Number.isInteger(a) || a < 0 || a > 17)) err('offers', o.id, 'Vârstele copiilor trebuie să fie între 0 și 17 ani.');

    if (!(Number.isFinite(o.price?.amount) && o.price.amount > 0)) err('offers', o.id, 'Prețul trebuie să fie un număr pozitiv.');
    if (!currencyValues.includes(o.price?.currency)) err('offers', o.id, `Monedă necunoscută: „${o.price?.currency}”.`);
    if (o.price?.basis !== 'per-person' && o.price?.basis !== 'total') err('offers', o.id, 'Baza de preț trebuie să fie „per-person” sau „total”.');
    if (!availabilityValues.includes(o.availability)) err('offers', o.id, `Stare de disponibilitate necunoscută: „${o.availability}”.`);

    if (o.observation) {
      // Observațiile de piață sunt research, nu oferte vândute de VOYA: numai în date demo, cu sursă verificabilă.
      if (o.origin !== 'demo') err('offers', o.id, 'O observație de piață poate exista numai în date demo.');
      if (!o.observation.seller?.trim()) err('offers', o.id, 'Observația de piață trebuie să numească agenția sau platforma.');
      if (!/^https:\/\//.test(o.observation.url ?? '')) err('offers', o.id, 'Observația de piață trebuie să aibă un link https către sursă.');
      if (!isDateTime(o.observation.observedAt)) err('offers', o.id, 'Lipsește momentul observării (ISO 8601).');
    }

    if (!isDateTime(o.verifiedAt)) err('offers', o.id, 'Lipsește momentul verificării (ISO 8601).');
    if (!isDateTime(o.expiresAt)) err('offers', o.id, 'Lipsește data expirării (ISO 8601).');
    else if (isDateTime(o.verifiedAt) && Date.parse(o.expiresAt) <= Date.parse(o.verifiedAt)) err('offers', o.id, 'Oferta expiră înainte de verificare.');

    if (o.commission && !(Number.isFinite(o.commission.value) && o.commission.value >= 0)) err('offers', o.id, 'Comision invalid.');
    if (o.commission?.type === 'percent' && o.commission.value > 100) err('offers', o.id, 'Comisionul procentual nu poate depăși 100%.');
  }

  return issues;
}

export const errorsOnly = (issues: CatalogIssue[]) => issues.filter(i => i.level === 'error');
