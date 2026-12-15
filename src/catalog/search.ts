/**
 * Căutarea în catalog (0.2.3). Logică pură, folosită la build (index) și în browser (filtrare):
 * - indexul conține doar date publice ale ofertelor (fără comisioane);
 * - filtrele se citesc și se scriu în URL, deci un link păstrează căutarea;
 * - criteriile configuratorului se traduc în aceleași filtre.
 * Expirarea se evaluează la momentul căutării, nu la build.
 */
import { exchange } from '../config/exchange.ts';
import type { HotelCategory, MealPlan, Transport } from '../data/planner-options.ts';
import type { TripRequest } from '../domain/trip-request.ts';
import type { Catalog, ProductMealPlan, ProductTransport } from './model.ts';
import { groupOf, packageGroups } from './view.ts';
import type { PackageGroup } from './view.ts';

// ---------- Index ----------

export type SearchEntry = {
  packageId: string;
  group: PackageGroup;
  /** Ordinea implicită (cea din catalog). */
  rank: number;
  /** Text normalizat pentru căutarea după destinație: țări, destinații, zonă, hotel, titlu. */
  text: string;
  countries: string[];
  nights: number;
  transport: ProductTransport;
  mealPlan: ProductMealPlan;
  stars?: number;
  offers: SearchOffer[];
};

export type SearchOffer = {
  departureDate: string;
  expiresAt: string;
  departureCity: string | null;
  /** Prețul estimat de persoană, în euro (din moneda și baza ofertei), folosit doar la filtrare și sortare. */
  perPersonEur: number;
};

/** Normalizare pentru căutare: fără diacritice (inclusiv ș/ş, ț/ţ), litere mici, spații simple. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function perPersonEur(amount: number, currency: 'EUR' | 'RON', basis: 'per-person' | 'total', adults: number): number {
  const eur = currency === 'RON' ? amount / exchange.eurRon : amount;
  return basis === 'per-person' ? eur : eur / Math.max(1, adults);
}

export function buildSearchIndex(catalog: Catalog): SearchEntry[] {
  const destinations = new Map(catalog.destinations.map(d => [d.id, d]));
  const hotels = new Map(catalog.hotels.map(h => [h.id, h]));
  return catalog.packages
    .filter(p => p.status === 'active')
    .map((p, rank) => {
      const dests = p.destinationIds.map(id => destinations.get(id)).filter(d => d !== undefined);
      const hotel = p.hotelIds.map(id => hotels.get(id)).find(Boolean);
      const countries = [...new Set(dests.map(d => d.country))];
      const words = [p.title, ...countries, ...dests.flatMap(d => [d.name, d.region ?? '']), hotel?.name ?? '', hotel?.area ?? ''];
      return {
        packageId: p.id,
        group: groupOf(p),
        rank,
        text: fold(words.filter(Boolean).join(' | ')),
        countries,
        nights: p.nights,
        transport: p.transport,
        mealPlan: p.mealPlan,
        stars: hotel?.stars,
        offers: catalog.offers
          .filter(o => o.packageId === p.id && o.availability !== 'sold-out')
          .map(o => ({
            departureDate: o.departureDate,
            expiresAt: o.expiresAt,
            departureCity: o.departureCity,
            perPersonEur: Math.round(perPersonEur(o.price.amount, o.price.currency, o.price.basis, o.occupancy.adults) * 100) / 100,
          })),
      };
    });
}

// ---------- Căutarea ----------

export const durationBuckets = [
  { value: '1-3', label: '1–3 nopți', min: 1, max: 3 },
  { value: '4-6', label: '4–6 nopți', min: 4, max: 6 },
  { value: '7-9', label: '7–9 nopți', min: 7, max: 9 },
  { value: '10+', label: '10 nopți sau mai mult', min: 10, max: Infinity },
] as const;
export type DurationBucket = (typeof durationBuckets)[number]['value'];

export const sortOptions = [
  { value: 'recomandate', label: 'Recomandate' },
  { value: 'pret-asc', label: 'Preț crescător' },
  { value: 'pret-desc', label: 'Preț descrescător' },
  { value: 'plecare', label: 'Data plecării' },
  { value: 'durata', label: 'Durată' },
] as const;
export type SortOrder = (typeof sortOptions)[number]['value'];

/** Bugete propuse în filtru (euro de persoană). Se acceptă și alte valori, venite din configurator. */
export const budgetSteps = [300, 500, 750, 1000, 1500, 2000] as const;

/** Ordinea regimurilor de masă: filtrul înseamnă „cel puțin” regimul ales. */
const mealRank: Partial<Record<ProductMealPlan, number>> = {
  'fara-masa': 0, 'mic-dejun': 1, demipensiune: 2, 'pensiune-completa': 3, 'all-inclusive': 4, 'ultra-all-inclusive': 5,
};

export type SearchQuery = {
  /** Destinație, țară, oraș, stațiune sau hotel. */
  q: string;
  groups: PackageGroup[];
  /** Fereastra datelor de plecare (ISO), inclusiv capetele. */
  from?: string;
  to?: string;
  duration?: DurationBucket;
  /** Preț maxim estimat de persoană, în euro. */
  budget?: number;
  meal?: Exclude<MealPlan, 'indiferent'>;
  stars?: 3 | 4 | 5;
  transport?: 'avion' | 'autocar' | 'fara-transport';
  departureCity?: string;
  sort: SortOrder;
  /** Categoria din configurator care nu are încă un filtru dedicat (doar pentru mesaj). */
  category?: string;
};

export const emptyQuery = (): SearchQuery => ({ q: '', groups: [], sort: 'recomandate' });

type Filter = Exclude<keyof SearchQuery, 'sort' | 'category'>;

function offerMatches(o: SearchOffer, q: SearchQuery, now: number): boolean {
  if (Date.parse(o.expiresAt) <= now) return false;
  if (q.from && o.departureDate < q.from) return false;
  if (q.to && o.departureDate > q.to) return false;
  if (q.budget !== undefined && o.perPersonEur > q.budget) return false;
  // Ofertele fără transport inclus nu au oraș de plecare: se potrivesc oricărui oraș.
  if (q.departureCity && o.departureCity !== null && fold(o.departureCity) !== fold(q.departureCity)) return false;
  return true;
}

function packageMatches(e: SearchEntry, q: SearchQuery): boolean {
  if (q.q) {
    const terms = fold(q.q).split(/[ ,]+/).filter(Boolean);
    if (!terms.every(t => e.text.includes(t))) return false;
  }
  if (q.groups.length && !q.groups.includes(e.group)) return false;
  if (q.duration) {
    const b = durationBuckets.find(x => x.value === q.duration);
    if (b && (e.nights < b.min || e.nights > b.max)) return false;
  }
  if (q.meal) {
    const have = mealRank[e.mealPlan];
    if (have === undefined || have < (mealRank[q.meal] ?? 0)) return false;
  }
  if (q.stars && (e.stars === undefined || e.stars < q.stars)) return false;
  if (q.transport && e.transport !== q.transport) return false;
  return true;
}

export type SearchHit = { packageId: string; cheapest: number; nextDeparture: string };

/** Pachetele care au cel puțin o plecare potrivită, sortate. */
export function search(index: SearchEntry[], q: SearchQuery, now: Date): SearchHit[] {
  const t = now.getTime();
  const hits: (SearchHit & { e: SearchEntry })[] = [];
  for (const e of index) {
    if (!packageMatches(e, q)) continue;
    const offers = e.offers.filter(o => offerMatches(o, q, t));
    if (!offers.length) continue;
    hits.push({
      e,
      packageId: e.packageId,
      cheapest: Math.min(...offers.map(o => o.perPersonEur)),
      nextDeparture: offers.map(o => o.departureDate).sort()[0],
    });
  }
  const groupOrder = (g: PackageGroup) => packageGroups.findIndex(x => x.id === g);
  const cmp: Record<SortOrder, (a: (typeof hits)[number], b: (typeof hits)[number]) => number> = {
    recomandate: (a, b) => groupOrder(a.e.group) - groupOrder(b.e.group) || a.e.rank - b.e.rank,
    'pret-asc': (a, b) => a.cheapest - b.cheapest,
    'pret-desc': (a, b) => b.cheapest - a.cheapest,
    plecare: (a, b) => a.nextDeparture.localeCompare(b.nextDeparture),
    durata: (a, b) => a.e.nights - b.e.nights || a.cheapest - b.cheapest,
  };
  return hits.sort(cmp[q.sort]).map(({ e: _e, ...hit }) => hit);
}

/** Ofertele care au expirat (pentru mesajul „N oferte expirate nu sunt afișate”). */
export const countExpired = (index: SearchEntry[], now: Date) =>
  index.filter(e => e.offers.length > 0 && e.offers.every(o => Date.parse(o.expiresAt) <= now.getTime())).length;

/** Câte rezultate ar avea fiecare grupă, cu restul filtrelor neschimbate. */
export function groupCounts(index: SearchEntry[], q: SearchQuery, now: Date): Record<PackageGroup, number> {
  const out = Object.fromEntries(packageGroups.map(g => [g.id, 0])) as Record<PackageGroup, number>;
  for (const g of packageGroups) out[g.id] = search(index, { ...q, groups: [g.id] }, now).length;
  return out;
}

/** Filtrele active, pe înțelesul clientului, cu interogarea obținută prin eliminarea fiecăruia. */
export function activeFilters(q: SearchQuery): { key: Filter; label: string; without: SearchQuery }[] {
  const list: { key: Filter; label: string }[] = [];
  if (q.q) list.push({ key: 'q', label: `„${q.q}”` });
  if (q.groups.length) list.push({ key: 'groups', label: q.groups.map(g => packageGroups.find(x => x.id === g)?.label ?? g).join(', ') });
  if (q.from || q.to) list.push({ key: 'from', label: describeWindow(q.from, q.to) });
  if (q.duration) list.push({ key: 'duration', label: durationBuckets.find(b => b.value === q.duration)?.label ?? q.duration });
  if (q.budget !== undefined) list.push({ key: 'budget', label: `max. ${q.budget.toLocaleString('ro-RO')} € / pers.` });
  if (q.meal) list.push({ key: 'meal', label: `${mealLabels[q.meal]} sau mai mult` });
  if (q.stars) list.push({ key: 'stars', label: q.stars === 5 ? '5★' : `min. ${q.stars}★` });
  if (q.transport) list.push({ key: 'transport', label: transportFilterLabels[q.transport] });
  if (q.departureCity) list.push({ key: 'departureCity', label: `din ${q.departureCity}` });
  return list.map(f => ({ ...f, without: without(q, f.key) }));
}

export function without(q: SearchQuery, key: Filter): SearchQuery {
  const next: SearchQuery = { ...q, groups: [...q.groups] };
  if (key === 'q') next.q = '';
  else if (key === 'groups') next.groups = [];
  else if (key === 'from' || key === 'to') { delete next.from; delete next.to; }
  else delete next[key];
  return next;
}

/** Pentru „niciun rezultat”: filtrele a căror eliminare ar aduce rezultate, cu numărul lor. */
export function relaxations(index: SearchEntry[], q: SearchQuery, now: Date) {
  return activeFilters(q)
    .map(f => ({ ...f, count: search(index, f.without, now).length }))
    .filter(f => f.count > 0)
    .sort((a, b) => b.count - a.count);
}

export const mealLabels: Record<Exclude<MealPlan, 'indiferent'>, string> = {
  'fara-masa': 'Fără masă', 'mic-dejun': 'Mic dejun', demipensiune: 'Demipensiune', 'pensiune-completa': 'Pensiune completă',
  'all-inclusive': 'All inclusive', 'ultra-all-inclusive': 'Ultra all inclusive',
};
export const transportFilterLabels = { avion: 'Avion', autocar: 'Autocar', 'fara-transport': 'Transport propriu' } as const;

const months = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
const short = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${months[m - 1]} ${y}`; };
function describeWindow(from?: string, to?: string) {
  if (from && to) return from === to ? `plecare ${short(from)}` : `plecare ${short(from)} – ${short(to)}`;
  return from ? `plecare după ${short(from)}` : `plecare până la ${short(to!)}`;
}

// ---------- URL ----------

const isIso = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const groupIds = packageGroups.map(g => g.id) as readonly string[];

/** Citește filtrele din URL; valorile necunoscute sunt ignorate. */
export function queryFromParams(p: URLSearchParams): SearchQuery {
  const q = emptyQuery();
  q.q = (p.get('q') ?? '').slice(0, 80).trim();
  q.groups = [...new Set(p.getAll('tip').flatMap(t => t.split(',')))].filter(g => groupIds.includes(g)) as PackageGroup[];
  const from = p.get('de-la'), to = p.get('pana-la');
  if (isIso(from)) q.from = from;
  if (isIso(to)) q.to = to;
  const d = p.get('nopti');
  if (durationBuckets.some(b => b.value === d)) q.duration = d as DurationBucket;
  const budget = Number(p.get('buget'));
  if (p.get('buget') && Number.isFinite(budget) && budget > 0 && budget <= 100_000) q.budget = Math.round(budget);
  const meal = p.get('masa');
  if (meal && meal in mealLabels) q.meal = meal as SearchQuery['meal'];
  const stars = Number(p.get('stele'));
  if (stars === 3 || stars === 4 || stars === 5) q.stars = stars;
  const tr = p.get('transport');
  if (tr && tr in transportFilterLabels) q.transport = tr as SearchQuery['transport'];
  const city = (p.get('plecare') ?? '').slice(0, 40).trim();
  if (city) q.departureCity = city;
  const sort = p.get('sortare');
  if (sortOptions.some(s => s.value === sort)) q.sort = sort as SortOrder;
  const cat = p.get('categorie');
  if (cat && cat in unsupportedCategories) q.category = cat;
  return q;
}

export function queryToParams(q: SearchQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (q.q) p.set('q', q.q);
  if (q.groups.length) p.set('tip', q.groups.join(','));
  if (q.from) p.set('de-la', q.from);
  if (q.to) p.set('pana-la', q.to);
  if (q.duration) p.set('nopti', q.duration);
  if (q.budget !== undefined) p.set('buget', String(q.budget));
  if (q.meal) p.set('masa', q.meal);
  if (q.stars) p.set('stele', String(q.stars));
  if (q.transport) p.set('transport', q.transport);
  if (q.departureCity) p.set('plecare', q.departureCity);
  if (q.sort !== 'recomandate') p.set('sortare', q.sort);
  if (q.category) p.set('categorie', q.category);
  return p;
}

// ---------- Configurator → căutare ----------

/** Categoriile configuratorului fără un filtru propriu încă: căutarea le ignoră și afișează un mesaj. */
export const unsupportedCategories: Record<string, string> = {
  exotic: 'Destinații exotice',
  croaziera: 'Croaziere',
  'early-booking': 'Early Booking',
  'last-minute': 'Last Minute',
};

const flexDays = { exacte: 0, 'plus-minus-3': 3, 'plus-minus-7': 7, flexibil: 0 } as const;
const addDaysIso = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/**
 * Criteriile validate ale configuratorului → filtrele catalogului.
 * Bugetul total în lei devine prețul maxim de persoană, în euro (cursul BNR din config/exchange.ts).
 */
export function queryFromTripRequest(r: TripRequest): SearchQuery {
  const q = emptyQuery();
  const place = [r.destination, r.country].map(s => s.trim()).filter(Boolean);
  if (r.vacationType === 'sejur') q.groups = ['charter', 'cazare'];
  else if (r.vacationType === 'circuit') q.groups = ['circuit'];
  else if (r.vacationType === 'city-break') q.groups = ['city-break'];
  else if (r.vacationType === 'romania' && !place.length) place.push('România');
  else if (r.vacationType in unsupportedCategories) q.category = r.vacationType;
  q.q = place.join(' ');
  if (r.startDate && r.flexibility !== 'flexibil') {
    const m = flexDays[r.flexibility];
    q.from = addDaysIso(r.startDate, -m);
    q.to = addDaysIso(r.startDate, m);
  }
  q.duration = durationBuckets.find(b => r.nights >= b.min && r.nights <= b.max)?.value;
  const travelers = r.adults + r.childrenAges.length;
  if (r.budget) q.budget = Math.floor(r.budget / Math.max(1, travelers) / exchange.eurRon);
  if (r.mealPlan !== 'indiferent') q.meal = r.mealPlan;
  const stars: Record<HotelCategory, SearchQuery['stars']> = { indiferent: undefined, '3': 3, '4': 4, '5': 5 };
  q.stars = stars[r.hotelCategory];
  const tr: Record<Transport, SearchQuery['transport']> = { indiferent: undefined, avion: 'avion', autocar: 'autocar', autoturism: 'fara-transport', tren: undefined };
  q.transport = tr[r.transport];
  if (r.departureCity && r.departureCity !== 'Alt oraș') q.departureCity = r.departureCity;
  for (const k of Object.keys(q) as (keyof SearchQuery)[]) if (q[k] === undefined) delete q[k];
  return q;
}

export const searchHref = (q: SearchQuery) => {
  const s = queryToParams(q).toString();
  return `/pachete/${s ? `?${s}` : ''}#rezultate`;
};
