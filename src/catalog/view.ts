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
import { groupFacilities } from './facilities.ts';
import { hotelSlugs } from './hotels.ts';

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
  avion: 'Avion', autocar: 'Autocar', autoturism: 'Transport individual', 'fara-transport': 'Fără transport',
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
  hotel?: { name: string; stars?: number; area?: string; href: string };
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
  const slugs = hotelSlugs(catalog.hotels);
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
        hotel: hotel ? { name: hotel.name, stars: hotel.stars, area: hotel.area, href: hotelHref(slugs.get(hotel.id)!) } : undefined,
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

// ── Hoteluri (0.2.4) ─────────────────────────────────────────────────────

export const hotelHref = (slug: string) => `/hoteluri/${slug}/`;

export type HotelCard = {
  id: string;
  slug: string;
  href: string;
  origin: DataOrigin;
  name: string;
  stars?: number;
  area?: string;
  destination: string;
  country: string;
  /** Fotografia hotelului; dacă lipsește, cea a destinației (marcată ca atare). */
  image?: MediaAsset;
  imageIsDestination: boolean;
  /** Pachete cu cel puțin o plecare disponibilă. */
  activeCount: number;
  packageCount: number;
};

export type HotelDetail = HotelCard & {
  description?: string;
  address?: string;
  website?: string;
  facilities: { id: string; label: string; items: string[] }[];
  gallery: MediaAsset[];
  destinationText?: string;
  packages: PackageCard[];
  info?: { url: string; verifiedOn: string };
  /** Căutarea în catalog după numele hotelului. */
  searchHref: string;
};

export function buildHotelCards(catalog: Catalog, now: Date): HotelCard[] {
  const destinations = new Map(catalog.destinations.map(d => [d.id, d]));
  const slugs = hotelSlugs(catalog.hotels);
  const cards = buildPackageCards(catalog, now);
  return catalog.hotels.map(h => {
    const dest = destinations.get(h.destinationId);
    const own = h.media[0];
    const packageIds = new Set(catalog.packages.filter(p => p.status === 'active' && p.hotelIds.includes(h.id)).map(p => p.id));
    const related = cards.filter(c => packageIds.has(c.id));
    const slug = slugs.get(h.id)!;
    return {
      id: h.id, slug, href: hotelHref(slug), origin: h.origin, name: h.name, stars: h.stars, area: h.area,
      destination: dest?.name ?? '', country: dest?.country ?? '',
      image: own ?? dest?.media[0], imageIsDestination: !own,
      activeCount: related.filter(c => c.departures.count > 0).length,
      packageCount: related.length,
    };
  }).sort((a, b) => a.country.localeCompare(b.country, 'ro') || a.destination.localeCompare(b.destination, 'ro') || a.name.localeCompare(b.name, 'ro'));
}

export function buildHotelDetail(catalog: Catalog, hotelId: string, now: Date): HotelDetail | undefined {
  const h = catalog.hotels.find(x => x.id === hotelId);
  const card = buildHotelCards(catalog, now).find(c => c.id === hotelId);
  if (!h || !card) return undefined;
  const dest = catalog.destinations.find(d => d.id === h.destinationId);
  const packageIds = new Set(catalog.packages.filter(p => p.status === 'active' && p.hotelIds.includes(h.id)).map(p => p.id));
  // Pachetele cu plecări disponibile primele, apoi cele expirate.
  const packages = buildPackageCards(catalog, now).filter(c => packageIds.has(c.id)).sort((a, b) => Number(a.expired) - Number(b.expired));
  return {
    ...card,
    description: h.description,
    address: h.address,
    website: h.website,
    facilities: groupFacilities(h.facilities),
    gallery: h.media.length ? h.media : (dest?.media ?? []),
    destinationText: dest?.description,
    packages,
    info: h.info ? { url: h.info.sourceUrl, verifiedOn: formatDateRo(h.info.verifiedAt.slice(0, 10)) } : undefined,
    searchHref: `/pachete/?q=${encodeURIComponent(h.name)}#rezultate`,
  };
}

/** Toate imaginile catalogului, cu destinația lor — pentru pagina de credite foto. */
export function mediaCredits(catalog: Catalog): { place: string; media: MediaAsset }[] {
  return [
    ...catalog.destinations.flatMap(d => d.media.map(media => ({ place: `${d.name}, ${d.country}`, media }))),
    ...catalog.hotels.flatMap(h => h.media.map(media => ({ place: h.name, media }))),
  ];
}

/**
 * Ofertele recomandate pe homepage: numai pachete cu plecări valabile, alese pe rând din fiecare grupă
 * (charter, circuit, city break, cazare), ca să se vadă varietatea; plus numărul de oferte pe grupă.
 */
export function pickHomeOffers(catalog: Catalog, now: Date, limit: number) {
  const cards = buildPackageCards(catalog, now).filter(c => !c.expired);
  const byGroup = packageGroups.map(g => ({ ...g, cards: cards.filter(c => c.group === g.id) }));
  const featured: PackageCard[] = [];
  for (let i = 0; featured.length < limit && byGroup.some(g => g.cards[i]); i++) {
    for (const g of byGroup) if (g.cards[i] && featured.length < limit) featured.push(g.cards[i]);
  }
  return {
    featured,
    groups: byGroup.filter(g => g.cards.length > 0).map(g => ({ id: g.id, label: g.label, count: g.cards.length })),
    total: cards.length,
  };
}
