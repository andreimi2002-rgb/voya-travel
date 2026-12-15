/**
 * Pregătește datele catalogului pentru afișare (carduri de pachete). Logică pură, fără Astro/React.
 * Nu expune informații interne (comisioane).
 */
import { mealPlanOptions } from '../data/planner-options.ts';
import { formatDateRo } from '../lib/dates.ts';
import { formatLei, plural } from '../lib/format.ts';
import type { Catalog, Currency, DataOrigin, MediaAsset, ProductMealPlan, ProductTransport, TravelPackage } from './model.ts';
import { isListable, offerState } from './offers.ts';
import type { OfferState } from './offers.ts';

export type PackageGroup = 'charter' | 'circuit' | 'city-break' | 'cazare';

export const packageGroups: readonly { id: PackageGroup; label: string; description: string }[] = [
  { id: 'charter', label: 'Sejururi charter', description: 'Zbor charter, transfer și cazare într-o singură stațiune.' },
  { id: 'circuit', label: 'Circuite', description: 'Itinerarii cu mai multe orașe, cu ghid însoțitor.' },
  { id: 'city-break', label: 'City break', description: 'Câteva zile într-un oraș european, cu zbor și cazare.' },
  { id: 'cazare', label: 'Cazări individuale', description: 'Doar cazare, cu transport propriu — România, Bulgaria și Grecia.' },
];

/** Grupa de afișare: cazările fără transport formează o grupă separată de tipul de produs. */
export function groupOf(p: TravelPackage): PackageGroup {
  if (p.transport === 'fara-transport') return 'cazare';
  if (p.productType === 'circuit') return 'circuit';
  if (p.productType === 'city-break') return 'city-break';
  return 'charter';
}

const transportLabels: Record<ProductTransport, string> = {
  avion: 'Avion', autocar: 'Autocar', autoturism: 'Transport individual', tren: 'Tren', 'fara-transport': 'Fără transport',
};
export const transportLabel = (t: ProductTransport) => transportLabels[t];
export const mealPlanLabel = (m: ProductMealPlan) => mealPlanOptions.find(o => o.value === m)?.label ?? m;

const eurFormatter = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const formatMoney = (amount: number, currency: Currency) => (currency === 'RON' ? formatLei(amount) : eurFormatter.format(amount));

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
  nights: string;
  transport: string;
  mealPlan: string;
  fromPrice?: { label: string; basis: string };
  departures: { count: number; next?: string; cities: string[] };
  availability?: string;
};

export function buildPackageCards(catalog: Catalog, now: Date): PackageCard[] {
  const destinations = new Map(catalog.destinations.map(d => [d.id, d]));
  const hotels = new Map(catalog.hotels.map(h => [h.id, h]));
  return catalog.packages
    .filter(p => p.status === 'active')
    .map(p => {
      const dests = p.destinationIds.map(id => destinations.get(id)).filter(d => d !== undefined);
      const countries = [...new Set(dests.map(d => d.country))];
      const offers = catalog.offers.filter(o => o.packageId === p.id && isListable(o, now))
        .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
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
        nights: plural(p.nights, 'noapte', 'nopți'),
        transport: transportLabel(p.transport),
        mealPlan: mealPlanLabel(p.mealPlan),
        fromPrice: cheapest ? {
          label: formatMoney(cheapest.price.amount, cheapest.price.currency),
          basis: cheapest.price.basis === 'per-person' ? '/ persoană' : 'total',
        } : undefined,
        departures: {
          count: departureDates.length,
          next: departureDates[0] ? formatDateRo(departureDates[0]) : undefined,
          cities: [...new Set(offers.map(o => o.departureCity).filter((c): c is string => Boolean(c)))],
        },
        availability: offers[0] ? offerStateLabel(offerState(offers[0], now)) : undefined,
      };
    });
}

/** Toate imaginile catalogului, cu destinația lor — pentru pagina de credite foto. */
export function mediaCredits(catalog: Catalog): { place: string; media: MediaAsset }[] {
  return [
    ...catalog.destinations.flatMap(d => d.media.map(media => ({ place: `${d.name}, ${d.country}`, media }))),
    ...catalog.hotels.flatMap(h => h.media.map(media => ({ place: h.name, media }))),
  ];
}
