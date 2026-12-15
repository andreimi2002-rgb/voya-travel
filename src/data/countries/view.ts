/**
 * Datele pentru paginile de destinație și pentru „Destinația zilei” (0.2.5). Logică pură, fără Astro.
 * Conținutul editorial vine din countries.ts; ofertele și fotografiile, din catalog.
 */
import type { Catalog, MediaAsset } from '../../catalog/model.ts';
import { buildPackageCards } from '../../catalog/view.ts';
import type { PackageCard } from '../../catalog/view.ts';
import { isListable } from '../../catalog/offers.ts';
import { foldText } from '../../catalog/normalize.ts';
import { climateStations } from './climate-stations.ts';
import climateData from './climate.generated.json' with { type: 'json' };
import mapData from './maps.generated.json' with { type: 'json' };
import { countries, countryHref, holidayTypeLabels } from './countries.ts';
import type { Country } from './countries.ts';
import { projection } from './map.ts';
import type { DailyPick } from './daily.ts';

export const monthNames = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
export const monthShort = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];

type ClimateMonth = { tmax: number; tmin: number; precip: number; rainyDays: number; sea?: number };
type ClimateFile = {
  meta: { generatedAt: string; air: { source: string; period: string; license: string }; sea: { source: string; period: string; license: string } };
  stations: Record<string, { elevation: number; months: ClimateMonth[] }>;
};
const climate = climateData as ClimateFile;
type MapFile = { meta: { source: string; license: string; url: string }; maps: Record<string, { width: number; height: number; land: string; neighbors: string }> };
const maps = mapData as MapFile;

export const climateMeta = climate.meta;
export const mapMeta = maps.meta;

/** Ofertele unui pachet aparțin unei țări dacă cel puțin o destinație a pachetului este în acea țară. */
const sameCountry = (a: string, b: string) => foldText(a) === foldText(b);

export type CountryCard = {
  slug: string;
  name: string;
  href: string;
  tagline: string;
  types: string[];
  image?: MediaAsset;
  /** Pachete cu plecări disponibile. */
  offerCount: number;
};

export type CountryPage = CountryCard & {
  description: string[];
  highlights: (Country['highlights'][number] & { n: number; x: number; y: number })[];
  climate: { id: string; name: string; elevation: number; hasSea: boolean; months: (ClimateMonth & { month: string; short: string })[] }[];
  bestTime: Country['bestTime'] & { calendar: { short: string; name: string; level: 'best' | 'good' | 'other' }[]; adviceLabels: string[] };
  map: { width: number; height: number; land: string; neighbors: string };
  packages: PackageCard[];
  /** Destinațiile din catalog din această țară, cu linkul spre ofertele lor. */
  places: { name: string; href: string }[];
  offersHref: string;
  sources: Country['sources'];
};

function countryImage(catalog: Catalog, name: string): MediaAsset | undefined {
  return catalog.destinations.filter(d => sameCountry(d.country, name)).flatMap(d => d.media)[0];
}

function countryPackages(catalog: Catalog, name: string, now: Date): PackageCard[] {
  const ids = new Set(catalog.destinations.filter(d => sameCountry(d.country, name)).map(d => d.id));
  const packageIds = new Set(catalog.packages.filter(p => p.destinationIds.some(id => ids.has(id))).map(p => p.id));
  return buildPackageCards(catalog, now).filter(c => packageIds.has(c.id) && !c.expired);
}

export const offersHrefFor = (query: string) => `/pachete/?q=${encodeURIComponent(query)}#rezultate`;

export function buildCountryCards(catalog: Catalog, now: Date): CountryCard[] {
  return countries.map(c => ({
    slug: c.slug, name: c.name, href: countryHref(c.slug), tagline: c.tagline,
    types: c.types.map(t => holidayTypeLabels[t]),
    image: countryImage(catalog, c.name),
    offerCount: countryPackages(catalog, c.name, now).length,
  }));
}

export function buildCountryPage(catalog: Catalog, slug: string, now: Date): CountryPage | undefined {
  const c = countries.find(x => x.slug === slug);
  const card = buildCountryCards(catalog, now).find(x => x.slug === slug);
  const map = maps.maps[slug];
  if (!c || !card || !map) return undefined;
  const { project } = projection(c.map.bounds);
  return {
    ...card,
    description: c.description,
    highlights: c.highlights.map((h, i) => {
      const [x, y] = project(h.lon, h.lat);
      return { ...h, n: i + 1, x: Math.round(x), y: Math.round(y) };
    }),
    climate: c.climate.map(id => {
      const station = climateStations.find(s => s.id === id);
      const data = climate.stations[id];
      if (!station || !data) throw new Error(`Lipsesc datele de vreme pentru ${id}`);
      return {
        id, name: station.name, elevation: data.elevation, hasSea: Boolean(station.sea),
        months: data.months.map((m, i) => ({ ...m, month: monthNames[i], short: monthShort[i] })),
      };
    }),
    bestTime: {
      ...c.bestTime,
      calendar: monthShort.map((short, i) => ({
        short, name: monthNames[i],
        level: c.bestTime.best.includes(i + 1) ? 'best' : c.bestTime.good.includes(i + 1) ? 'good' : 'other',
      })),
      adviceLabels: c.bestTime.advice.map(a => holidayTypeLabels[a.type]),
    },
    map,
    packages: countryPackages(catalog, c.name, now),
    places: catalog.destinations.filter(d => sameCountry(d.country, c.name)).sort((a, b) => a.name.localeCompare(b.name, 'ro'))
      .map(d => ({ name: d.name, href: offersHrefFor(d.name) })),
    offersHref: offersHrefFor(c.name),
    sources: c.sources,
  };
}

/** Slug-ul paginii de țară pentru numele țării din catalog (dacă pagina există). */
export function countrySlugOf(countryName: string): string | undefined {
  return countries.find(c => sameCountry(c.name, countryName))?.slug;
}

// ── Destinația zilei ─────────────────────────────────────────────────────

export type { DailyPick } from './daily.ts';
export { dayNumber, pickForDay } from './daily.ts';

/** Ordine fixă, amestecată după id, ca zilele consecutive să nu arate aceeași țară. */
const hash = (s: string) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7) >>> 0;

/**
 * Lista din care browserul alege destinația zilei: numai destinațiile cu fotografie documentată
 * și cu cel puțin o ofertă valabilă la momentul build-ului.
 */
export function buildDailyPicks(catalog: Catalog, now: Date): DailyPick[] {
  return catalog.destinations.flatMap(d => {
    const media = d.media[0];
    if (!media) return [];
    const packageIds = new Set(catalog.packages.filter(p => p.status === 'active' && p.destinationIds.includes(d.id)).map(p => p.id));
    const offers = catalog.offers.filter(o => packageIds.has(o.packageId) && isListable(o, now));
    if (!offers.length) return [];
    const until = offers.map(o => o.expiresAt).sort().at(-1)!;
    const slug = countrySlugOf(d.country);
    return [{
      id: d.id, name: d.name, country: d.country,
      countryHref: slug ? countryHref(slug) : undefined,
      offersHref: offersHrefFor(d.name),
      image: {
        url: media.url, alt: `${d.name}, ${d.country}`, width: media.width ?? 1600, height: media.height ?? 1067,
        author: media.credit.author, license: media.credit.license, licenseUrl: media.credit.licenseUrl, sourceUrl: media.credit.sourceUrl,
      },
      until,
    }];
  }).sort((a, b) => hash(a.id) - hash(b.id) || a.id.localeCompare(b.id));
}

/** Numărul zilei (zile întregi de la 1970-01-01) pentru o dată calendaristică locală. */
