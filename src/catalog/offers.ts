/**
 * Ciclul de viață al ofertelor: expirare, prospețimea verificării, stare afișabilă,
 * actualizarea tarifelor (upsert cu deduplicare) și comisioane interne.
 */
import type { Commission, Offer, Supplier } from './model.ts';
import { sourceKey } from './normalize.ts';

/** O ofertă „confirmată” este afișată drept disponibilă doar dacă a fost verificată recent. */
export const DEFAULT_MAX_VERIFICATION_AGE_HOURS = 24;

export type OfferState =
  | 'available'   // confirmată, verificată recent, neexpirată
  | 'on-request'  // necesită confirmare de la furnizor
  | 'unverified'  // confirmată, dar verificarea este prea veche — se reverifică înainte de afișare ca disponibilă
  | 'unknown'     // disponibilitate neverificată
  | 'sold-out'
  | 'expired';

export function offerState(offer: Offer, now: Date, maxAgeHours = DEFAULT_MAX_VERIFICATION_AGE_HOURS): OfferState {
  const t = now.getTime();
  if (Date.parse(offer.expiresAt) <= t) return 'expired';
  if (offer.availability === 'sold-out') return 'sold-out';
  if (offer.availability === 'on-request') return 'on-request';
  if (offer.availability === 'unknown') return 'unknown';
  const ageHours = (t - Date.parse(offer.verifiedAt)) / 3_600_000;
  return ageHours <= maxAgeHours ? 'available' : 'unverified';
}

/** Ofertele care pot apărea în rezultate (expiratele și cele epuizate sunt excluse). */
export const isListable = (offer: Offer, now: Date) => !['expired', 'sold-out'].includes(offerState(offer, now));

export type UpsertReport = { offers: Offer[]; added: number; updated: number; unchanged: number; ignoredOlder: number };

const fingerprint = (o: Offer) => JSON.stringify([o.price, o.availability, o.departureDate, o.returnDate, o.departureCity, o.occupancy, o.expiresAt]);

/**
 * Actualizarea tarifelor: îmbină ofertele noi cu cele existente după cheia furnizorului
 * (supplierId + externalId). Păstrează întotdeauna varianta verificată cel mai recent,
 * deci elimină și duplicatele din același import.
 */
export function upsertOffers(existing: Offer[], incoming: Offer[]): UpsertReport {
  const byKey = new Map(existing.map(o => [sourceKey(o.source.supplierId, o.source.externalId), o]));
  const report = { added: 0, updated: 0, unchanged: 0, ignoredOlder: 0 };
  for (const next of incoming) {
    const key = sourceKey(next.source.supplierId, next.source.externalId);
    const current = byKey.get(key);
    if (!current) { byKey.set(key, next); report.added++; continue; }
    if (Date.parse(next.verifiedAt) < Date.parse(current.verifiedAt)) { report.ignoredOlder++; continue; }
    if (fingerprint(next) === fingerprint(current)) report.unchanged++;
    else report.updated++;
    byKey.set(key, { ...next, id: current.id });
  }
  return { offers: [...byKey.values()], ...report };
}

/** Comisionul aplicabil: cel al ofertei, altfel cel implicit al furnizorului. */
export function effectiveCommission(offer: Offer, supplier: Supplier | undefined): Commission | undefined {
  return offer.commission ?? supplier?.defaultCommission;
}

/**
 * Comisionul intern al agenției pentru o sumă vândută (în moneda ofertei).
 * Agenția revânzătoare vinde la prețul tour-operatorului; comisionul nu se adaugă la prețul clientului.
 */
export function commissionAmount(saleAmount: number, commission: Commission | undefined): number {
  if (!commission) return 0;
  if (commission.type === 'percent') return Math.round(saleAmount * commission.value) / 100;
  return commission.value;
}

/** Varianta publică a ofertei: fără informații interne (comision). */
export type PublicOffer = Omit<Offer, 'commission'>;
export function toPublicOffer(offer: Offer): PublicOffer {
  const { commission: _internal, ...publicOffer } = offer;
  return publicOffer;
}
