/**
 * Pregătește datele catalogului pentru afișare (carduri de pachete). Logică pură, fără Astro/React.
 * Nu expune informații interne (comisioane).
 */
import { mealPlanOptions } from '../data/planner-options.ts';
import { formatDateRo } from '../lib/dates.ts';
import { formatLei, plural } from '../lib/format.ts';
import type { Catalog, Currency, DataOrigin, MediaAsset, Offer, Price, ProductMealPlan, ProductTransport, TravelPackage } from './model.ts';
import { isListable, offerState } from './offers.ts';
import type { OfferState } from './offers.ts';

export type PackageGroup = 'charter' | 'circuit' | 'city-break' | 'cazare';

export const packageGroups: readonly { id: PackageGroup; label: string; description: string }[] = [
  { id: 'charter', label: 'Sejururi charter', description: 'Zbor charter, transfer și cazare într-o singură stațiune.' },
  { id: 'circuit', label: 'Circuite', description: 'Itinerarii cu mai multe orașe, cu ghid însoțitor.' },
  { id: 'city-break', label: 'City break', description: 'Câteva zile într-un oraș european, cu zbor și cazare.' },
  { id: 'cazare', label: 'Cazări și sejururi scurte', description: 'Cazare cu transport propriu sau sejur cu autocarul — România și Bulgaria.' },
];

/**
 * Grupa de afișare: cazările fără transport și sejururile cu autocarul (care nu sunt circuite) formează grupa „cazare”;
 * restul se grupează după tipul de produs.
 */
export function groupOf(p: TravelPackage): PackageGroup {
  if (p.productType === 'circuit') return 'circuit';
  if (p.transport === 'fara-transport' || p.transport === 'autocar') return 'cazare';
  if (p.productType === 'city-break') return 'city-break';
  return 'charter';
}

const transportLabels: Record<ProductTransport, string> = {
  avion: 'Avion', autocar: 'Autocar', autoturism: 'Transport individual', tren: 'Tren', 'fara-transport': 'Fără transport',
};
export const transportLabel = (t: ProductTransport) => transportLabels[t];
export const mealPlanLabel = (m: ProductMealPlan) => (m === 'conform-ofertei' ? 'Masă conform ofertei' : mealPlanOptions.find(o => o.value === m)?.label ?? m);

const eurFormatter = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const formatMoney = (amount: number, currency: Currency) => (currency === 'RON' ? formatLei(amount) : eurFormatter.format(amount));

/** Baza prețului, pe înțelesul clientului. */
export const priceBasisLabel = (price: Price, adults: number) =>
  price.basis === 'per-person' ? '/ persoană' : `total, ${plural(adults, 'adult', 'adulți')}`;

/** O observație de piață mai veche de atât se afișează ca „de reverificat”. */
export const OBSERVATION_STALE_DAYS = 7;

const stateLabels: Record<OfferState, string> = {
  available: 'Disponibil', 'on-request': 'La cerere', unverified: 'De reverificat', unknown: 'Neverificat', 'sold-out': 'Epuizat', expired: 'Expirat',
};
export const offerStateLabel = (s: OfferState) => stateLabels[s];

export type PackageCard = {
  id: string;
  origin: DataOrigin;
  group: PackageGroup;
  title: string;
  place: string;
  destinations: string[];
  image?: MediaAsset;
  hotel?: { name: string; stars?: number; area?: string };
  /** Cazarea, când pachetul nu are un hotel unic (circuite). */
  accommodation?: string;
  nights: string;
  transport: string;
  mealPlan: string;
  fromPrice?: { label: string; basis: string; isFrom: boolean };
  departures: { count: number; next?: string; cities: string[] };
  availability?: string;
  /** Toate ofertele pachetului au expirat. */
  expired: boolean;
  /** Sursa ofertei, dacă e o observație de piață. */
  observation?: { seller: string; url: string; observedOn: string; stale: boolean };
  href: string;
};

export function buildPackageCards(catalog: Catalog, now: Date): PackageCard[] {
  const destinations = new Map(catalog.destinations.map(d => [d.id, d]));
  const hotels = new Map(catalog.hotels.map(h => [h.id, h]));
  return catalog.packages
    .filter(p => p.status === 'active')
    .map(p => {
      const dests = p.destinationIds.map(id => destinations.get(id)).filter(d => d !== undefined);
      const countries = [...new Set(dests.map(d => d.country))];
      const all = catalog.offers.filter(o => o.packageId === p.id);
      const offers = all.filter(o => isListable(o, now)).sort((a, b) => a.departureDate.localeCompare(b.departureDate));
      const cheapest = offers.reduce<(typeof offers)[number] | undefined>((min, o) => (!min || o.price.amount < min.price.amount ? o : min), undefined);
      const hotel = p.hotelIds.map(id => hotels.get(id)).find(Boolean);
      const departureDates = [...new Set(offers.map(o => o.departureDate))];
      return {
        id: p.id,
        origin: p.origin,
        group: groupOf(p),
        title: p.title,
        place: dests.length === 1 ? `${dests[0].name}, ${dests[0].country}` : countries.join(', '),
        destinations: dests.map(d => d.name),
        image: dests.flatMap(d => d.media)[0],
        hotel: hotel ? { name: hotel.name, stars: hotel.stars, area: hotel.area } : undefined,
        accommodation: p.accommodation,
        nights: plural(p.nights, 'noapte', 'nopți'),
        transport: transportLabel(p.transport),
        mealPlan: mealPlanLabel(p.mealPlan),
        fromPrice: cheapest ? {
          label: formatMoney(cheapest.price.amount, cheapest.price.currency),
          basis: priceBasisLabel(cheapest.price, cheapest.occupancy.adults),
          isFrom: offers.length > 1 || Boolean(cheapest.observation?.fromPrice) || !cheapest.observation,
        } : undefined,
        departures: {
          count: departureDates.length,
          next: departureDates[0] ? formatDateRo(departureDates[0]) : undefined,
          cities: [...new Set(offers.map(o => o.departureCity).filter((c): c is string => Boolean(c)))],
        },
        availability: offers[0] ? offerStateLabel(offerState(offers[0], now)) : all.length ? 'Ofertă expirată' : undefined,
        expired: all.length > 0 && offers.length === 0,
        observation: observationOf(all[0], now),
        href: `/pachete/${p.id}/`,
      };
    });
}

function observationOf(o: Offer | undefined, now: Date): PackageCard['observation'] {
  if (!o?.observation) return undefined;
  const { seller, url, observedAt } = o.observation;
  const ageDays = (now.getTime() - Date.parse(observedAt)) / 86_400_000;
  return { seller, url, observedOn: formatDateRo(observedAt.slice(0, 10)), stale: ageDays > OBSERVATION_STALE_DAYS };
}

export type OfferDetail = {
  id: string;
  departure: string;
  return: string;
  departureCity?: string;
  price: { label: string; basis: string; isFrom: boolean };
  state: string;
  bookable: boolean;
  notes: string[];
};

export type PackageDetail = PackageCard & {
  descriptions: { name: string; text?: string }[];
  inclusions: string[];
  exclusions: string[];
  conditions?: string;
  offers: OfferDetail[];
};

/** Datele pentru pagina unui pachet: cardul, plus serviciile, condițiile și toate plecările (inclusiv expirate). */
export function buildPackageDetail(catalog: Catalog, packageId: string, now: Date): PackageDetail | undefined {
  const card = buildPackageCards(catalog, now).find(c => c.id === packageId);
  const p = catalog.packages.find(x => x.id === packageId);
  if (!card || !p) return undefined;
  const destinations = new Map(catalog.destinations.map(d => [d.id, d]));
  const offers = catalog.offers.filter(o => o.packageId === p.id).sort((a, b) => a.departureDate.localeCompare(b.departureDate)).map(o => {
    const state = offerState(o, now);
    return {
      id: o.id,
      departure: formatDateRo(o.departureDate),
      return: formatDateRo(o.returnDate),
      departureCity: o.departureCity ?? undefined,
      price: { label: formatMoney(o.price.amount, o.price.currency), basis: priceBasisLabel(o.price, o.occupancy.adults), isFrom: Boolean(o.observation?.fromPrice) },
      state: offerStateLabel(state),
      bookable: isListable(o, now),
      notes: o.observation?.notes ?? [],
    };
  });
  return {
    ...card,
    descriptions: p.destinationIds.map(id => destinations.get(id)).filter(d => d !== undefined).map(d => ({ name: d.name, text: d.description })),
    inclusions: p.inclusions,
    exclusions: p.exclusions,
    conditions: p.conditions,
    offers,
  };
}

/** Toate imaginile catalogului, cu destinația lor — pentru pagina de credite foto. */
export function mediaCredits(catalog: Catalog): { place: string; media: MediaAsset }[] {
  return [
    ...catalog.destinations.flatMap(d => d.media.map(media => ({ place: `${d.name}, ${d.country}`, media }))),
    ...catalog.hotels.flatMap(h => h.media.map(media => ({ place: h.name, media }))),
  ];
}
