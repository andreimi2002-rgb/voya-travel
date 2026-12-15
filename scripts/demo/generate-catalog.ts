/**
 * Generează catalogul demonstrativ în formatul universal (catalog-data/demo/*.json).
 * Determinist: aceleași definiții produc aceleași oferte (în afară de momentul generării).
 *
 *   node --experimental-strip-types scripts/demo/generate-catalog.ts
 *
 * Destinațiile și hotelurile sunt reale; prețurile, plecările și disponibilitatea sunt DATE DE TEST.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Catalog, Destination, Hotel, Offer, Supplier, TravelPackage } from '../../src/catalog/model.ts';
import { addDays } from '../../src/lib/dates.ts';
import { demoDestinations } from './destinations.ts';
import { demoPackages } from './packages.ts';
import type { MediaManifestEntry } from './fetch-media.ts';

const OUT = (name: string) => fileURLToPath(new URL(`../../catalog-data/demo/${name}`, import.meta.url));
const manifestPath = fileURLToPath(new URL('./media-manifest.json', import.meta.url));
const manifest: Record<string, MediaManifestEntry> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const generatedAt = process.env.DEMO_GENERATED_AT ?? new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Hash determinist (FNV-1a) pentru variații de preț reproductibile. */
function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const roundPrice = (n: number) => Math.max(9, Math.round(n / 10) * 10 - 1);

const suppliers: Supplier[] = [
  { id: 'demo-to-a', name: 'Tour-operator demonstrativ A', origin: 'demo', active: true, defaultCommission: { type: 'percent', value: 8 } },
  { id: 'demo-to-b', name: 'Tour-operator demonstrativ B', origin: 'demo', active: true, defaultCommission: { type: 'percent', value: 10 } },
];

const destinations: Destination[] = demoDestinations.map(d => {
  const m = manifest[d.id];
  return {
    id: d.id, origin: 'demo', name: d.name, country: d.country, region: d.region, description: d.description,
    media: m ? [{
      id: `img-${d.id}`, url: m.url, alt: `${d.name}, ${d.country}`, width: m.width, height: m.height,
      credit: { author: m.author, source: 'Wikimedia Commons', sourceUrl: m.sourceUrl, license: m.license, licenseUrl: m.licenseUrl || undefined, verifiedAt: m.verifiedAt },
    }] : [],
  };
});

const hotels: Hotel[] = [];
const packages: TravelPackage[] = [];
const offers: Offer[] = [];

for (const p of demoPackages) {
  const hotelIds: string[] = [];
  if (p.hotel) {
    const id = `hotel-${p.id.replace(/^demo-/, '')}`;
    hotels.push({
      id, origin: 'demo', name: p.hotel.name, destinationId: p.destinationIds[0], stars: p.hotel.stars, area: p.hotel.area,
      description: 'Hotel real. Categoria și facilitățile sunt informații publice orientative, de reconfirmat cu furnizorul. Prețurile și disponibilitatea din acest catalog sunt date de test, nu oferte ale hotelului.',
      facilities: p.hotel.facilities, media: [],
    });
    hotelIds.push(id);
  }
  const source = { supplierId: p.supplier, externalId: p.id.toUpperCase(), channel: 'json' as const, importedAt: generatedAt };
  packages.push({
    id: p.id, origin: 'demo', source, productType: p.productType, title: p.title, destinationIds: p.destinationIds, hotelIds,
    nights: p.nights, transport: p.transport, mealPlan: p.mealPlan, inclusions: p.inclusions, exclusions: p.exclusions,
    conditions: 'Date de test: prețul, disponibilitatea și condițiile nu sunt reale și nu pot fi rezervate.', status: 'active',
  });

  const cities = p.departureCities.length ? p.departureCities : [null];
  for (let k = 0; k < 3; k++) {
    const departureDate = addDays(p.firstDeparture, k * p.everyDays);
    cities.forEach((city, ci) => {
      const variation = 1 + ((hash(`${p.id}-${k}-${ci}`) % 21) - 10) / 100; // ±10%
      const seasonal = 1 + k * 0.04;                                          // plecările ulterioare puțin mai scumpe
      const code = `${p.id.toUpperCase()}-${departureDate.replaceAll('-', '')}${city ? `-${ci + 1}` : ''}`;
      offers.push({
        id: code.toLowerCase(), origin: 'demo', packageId: p.id,
        source: { ...source, externalId: code },
        departureDate, returnDate: addDays(departureDate, p.nights), departureCity: city,
        occupancy: { adults: 2, childrenAges: [] },
        price: { amount: roundPrice(p.basePrice * variation * seasonal), currency: p.currency, basis: 'per-person', taxesIncluded: true },
        availability: 'on-request',
        verifiedAt: generatedAt,
        expiresAt: `${addDays(departureDate, -7)}T23:59:59Z`,
      });
    });
  }
}

/** Împarte catalogul pe furnizori; destinațiile (comune) stau în fișierul primului furnizor. */
function fileFor(supplierId: 'demo-to-a' | 'demo-to-b'): Catalog & { meta: object } {
  const pk = packages.filter(p => p.source.supplierId === supplierId);
  const ids = new Set(pk.map(p => p.id));
  const hotelIds = new Set(pk.flatMap(p => p.hotelIds));
  return {
    meta: {
      supplierId,
      note: 'DATE DE TEST — destinații și hoteluri reale, prețuri, plecări și disponibilitate inventate. Interzise în producție.',
      generatedAt,
      generator: 'scripts/demo/generate-catalog.ts',
    },
    suppliers: suppliers.filter(s => s.id === supplierId),
    destinations: supplierId === 'demo-to-a' ? destinations : [],
    hotels: hotels.filter(h => hotelIds.has(h.id)),
    packages: pk,
    offers: offers.filter(o => ids.has(o.packageId)),
  };
}

for (const id of ['demo-to-a', 'demo-to-b'] as const) writeFileSync(OUT(`${id}.json`), JSON.stringify(fileFor(id), null, 2) + '\n');
const missingMedia = destinations.filter(d => !d.media.length).map(d => d.id);
console.log(`Catalog demo: ${packages.length} pachete, ${offers.length} oferte, ${hotels.length} hoteluri, ${destinations.length} destinații.`);
if (missingMedia.length) console.warn(`Destinații fără fotografie: ${missingMedia.join(', ')}`);
