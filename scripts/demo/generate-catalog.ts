/**
 * Generează catalogul demonstrativ în formatul universal (catalog-data/demo/*.json) din ofertele de piață
 * observate (scripts/demo/packages.ts): câte un fișier pe agenție/platformă, câte o ofertă pe pachet.
 * Scrie și tabelul de research docs/MARKET_OFFERS.md.
 *
 *   node --experimental-strip-types scripts/demo/generate-catalog.ts
 *
 * Datele rămân de tip 'demo' (research de piață): nu ajung niciodată în producție.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Catalog, Destination, Hotel, Offer, Supplier, TravelPackage } from '../../src/catalog/model.ts';
import { addDays, formatDateRo } from '../../src/lib/dates.ts';
import { mealPlanLabel } from '../../src/catalog/view.ts';
import { demoDestinations } from './destinations.ts';
import { OBSERVED_AT, demoPackages, sellers } from './packages.ts';
import type { SellerId } from './packages.ts';
import { HOTELS_VERIFIED_AT, demoHotelRegistry } from './hotels.ts';
import { HOTEL_REGISTRY_SUPPLIER, hotelMatchKey } from '../../src/catalog/hotels.ts';
import type { MediaManifestEntry } from './fetch-media.ts';

const DEMO_DIR = fileURLToPath(new URL('../../catalog-data/demo/', import.meta.url));
const DOC = fileURLToPath(new URL('../../docs/MARKET_OFFERS.md', import.meta.url));
const manifestPath = fileURLToPath(new URL('./media-manifest.json', import.meta.url));
const manifest: Record<string, MediaManifestEntry> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

const usedDestinationIds = new Set(demoPackages.flatMap(p => p.destinationIds));
const unknownDest = [...usedDestinationIds].filter(id => !demoDestinations.some(d => d.id === id));
if (unknownDest.length) throw new Error(`Destinații nedefinite: ${unknownDest.join(', ')}`);

const destinations: Destination[] = demoDestinations.filter(d => usedDestinationIds.has(d.id)).map(d => {
  const m = manifest[d.id];
  return {
    id: d.id, origin: 'demo', name: d.name, country: d.country, region: d.region, description: d.description,
    media: m ? [{
      id: `img-${d.id}`, url: m.url, alt: `${d.name}, ${d.country}`, width: m.width, height: m.height,
      credit: { author: m.author, source: 'Wikimedia Commons', sourceUrl: m.sourceUrl, license: m.license, licenseUrl: m.licenseUrl || undefined, verifiedAt: m.verifiedAt },
    }] : [],
  };
});

/** Agențiile apar ca „furnizori” numai în datele demo de research; fără comision, fără contract. */
const suppliers: Supplier[] = (Object.keys(sellers) as SellerId[]).map(id => ({ id, name: sellers[id], origin: 'demo', active: true }));

const hotels: Hotel[] = [];
const packages: TravelPackage[] = [];
const offers: Offer[] = [];

for (const p of demoPackages) {
  const seller = sellers[p.seller];
  const hotelIds: string[] = [];
  if (p.hotel) {
    // Ca într-un feed de furnizor: codul propriu al agenției, numele și datele afișate de ea. Fișa completă vine din registrul VOYA.
    const id = `h-${p.id.replace(/^demo-/, '')}`;
    hotels.push({ id, origin: 'demo', name: p.hotel.name, destinationId: p.destinationIds[0], stars: p.hotel.stars, area: p.hotel.area, facilities: [], media: [] });
    hotelIds.push(id);
  }
  const externalId = p.id.toUpperCase();
  const observedAt = p.observedAt ?? OBSERVED_AT;
  const source = { supplierId: p.seller, externalId, channel: 'manual' as const, importedAt: observedAt };
  packages.push({
    id: p.id, origin: 'demo', source, productType: p.productType, title: p.title, destinationIds: p.destinationIds, hotelIds,
    nights: p.nights, transport: p.transport, mealPlan: p.mealPlan, accommodation: p.accommodation, inclusions: p.inclusions, exclusions: p.exclusions,
    conditions: `Ofertă observată la ${seller} pe ${formatDateRo(observedAt.slice(0, 10))}, în scop de research. VOYA nu o comercializează; prețul și disponibilitatea se pot schimba.`,
    status: 'active',
  });
  offers.push({
    id: `${p.id}-${p.departureDate.replaceAll('-', '')}`, origin: 'demo', packageId: p.id, source: { ...source, externalId: `${externalId}-${p.departureDate}` },
    departureDate: p.departureDate, returnDate: addDays(p.departureDate, p.nights), departureCity: p.departureCity,
    occupancy: { adults: 2, childrenAges: [] },
    price: { amount: p.price, currency: p.currency, basis: p.basis, taxesIncluded: true },
    availability: 'on-request',
    verifiedAt: observedAt,
    // Oferta dispare din listări în ziua plecării.
    expiresAt: `${addDays(p.departureDate, -1)}T23:59:59Z`,
    observation: { seller, url: p.url, observedAt, fromPrice: p.fromPrice, notes: p.notes },
  });
}

// Fișierele vechi (de ex. tour-operatorii demonstrativi din 0.2.1) se înlocuiesc complet.
for (const f of readdirSync(DEMO_DIR)) if (f.endsWith('.json')) rmSync(`${DEMO_DIR}${f}`);

const usedSellers = [...new Set(demoPackages.map(p => p.seller))];
usedSellers.forEach((sellerId, i) => {
  const pk = packages.filter(p => p.source.supplierId === sellerId);
  const ids = new Set(pk.map(p => p.id));
  const hotelIds = new Set(pk.flatMap(p => p.hotelIds));
  const file: Catalog & { meta: object } = {
    meta: {
      supplierId: sellerId,
      note: `RESEARCH DE PIAȚĂ — oferte publice observate la ${sellers[sellerId]} pe ${[...new Set(pk.map(p => p.source.importedAt.slice(0, 10)))].sort().join(', ')}. Nu sunt oferte VOYA. Date demo, interzise în producție.`,
      generator: 'scripts/demo/generate-catalog.ts',
    },
    suppliers: suppliers.filter(s => s.id === sellerId),
    destinations: i === 0 ? destinations : [],
    hotels: hotels.filter(h => hotelIds.has(h.id)),
    packages: pk,
    offers: offers.filter(o => ids.has(o.packageId)),
  };
  writeFileSync(`${DEMO_DIR}${sellerId}.json`, JSON.stringify(file, null, 2) + '\n');
});

// ── Registrul de hoteluri VOYA (0.2.4) ───────────────────────────────
const registry: Hotel[] = demoHotelRegistry.map(h => ({
  id: h.id, origin: 'demo', name: h.name, destinationId: h.destinationId, stars: h.stars, area: h.area, address: h.address, website: h.website,
  description: h.description, facilities: h.facilities, media: [], aliases: h.aliases, info: { sourceUrl: h.sourceUrl, verifiedAt: h.verifiedAt ?? HOTELS_VERIFIED_AT },
}));
const registryKeys = new Set(registry.flatMap(h => [h.name, ...(h.aliases ?? [])].map(n => hotelMatchKey(n, h.destinationId))));
const unmatched = hotels.filter(h => !registryKeys.has(hotelMatchKey(h.name, h.destinationId))).map(h => h.name);
if (unmatched.length) console.warn(`Hoteluri fără fișă în registru: ${unmatched.join(', ')}`);
writeFileSync(`${DEMO_DIR}voya-hoteluri.json`, JSON.stringify({
  meta: {
    supplierId: HOTEL_REGISTRY_SUPPLIER,
    note: `Registrul de hoteluri VOYA (demo): fișe din surse publice, verificate pe ${HOTELS_VERIFIED_AT}. Date demo, interzise în producție.`,
    generator: 'scripts/demo/generate-catalog.ts',
  },
  hotels: registry,
}, null, 2) + '\n');

// ── Tabelul de research ────────────────────────────────────────────────
const latestObservation = demoPackages.map(p => p.observedAt ?? OBSERVED_AT).sort().at(-1)!;
const money = (n: number, c: string) => `${n.toLocaleString('ro-RO', { maximumFractionDigits: 2 })} ${c === 'EUR' ? '€' : 'lei'}`;
const groupNames = { charter: 'Sejururi charter', circuit: 'Circuite', 'city-break': 'City break', cazare: 'Cazări' } as const;
const rows = (Object.keys(groupNames) as (keyof typeof groupNames)[]).map(g => {
  const list = demoPackages.filter(p => p.group === g);
  return [
    `### ${groupNames[g]} (${list.length})`, '',
    '| Pachet | Hotel / cazare | Plecare | Nopți | Masă | Preț | Sursa |', '|---|---|---|---|---|---|---|',
    ...list.map(p => `| ${p.title} | ${p.hotel ? `${p.hotel.name}${p.hotel.stars ? ` ${p.hotel.stars}★` : ''}` : (p.accommodation ?? '—')} | ${formatDateRo(p.departureDate)}${p.departureCity ? `, ${p.departureCity}` : ''} | ${p.nights} | ${mealPlanLabel(p.mealPlan)} | ${p.fromPrice ? 'de la ' : ''}${money(p.price, p.currency)} ${p.basis === 'total' ? '(total, 2 adulți)' : '/ pers.'} | [${sellers[p.seller]}](${p.url}) |`),
    '',
  ].join('\n');
});
writeFileSync(DOC, `# Oferte reale observate în piață (${formatDateRo(OBSERVED_AT.slice(0, 10))}, actualizat ${formatDateRo(latestObservation.slice(0, 10))})

Generat de \`scripts/demo/generate-catalog.ts\` din \`scripts/demo/packages.ts\` — nu edita manual.

Research de piață: ${demoPackages.length} oferte publice, câte o plecare, văzute la agenții și platforme din România.
Nu sunt oferte VOYA și nu implică parteneriate. Prețurile se schimbă zilnic; reverificarea se face la cerere.
Observații și neconcordanțe pentru fiecare ofertă: câmpul \`notes\` din \`scripts/demo/packages.ts\` (afișate și pe pagina ofertei).

${rows.join('\n')}`);

const missingMedia = destinations.filter(d => !d.media.length).map(d => d.id);
console.log(`Catalog de piață: ${packages.length} pachete, ${offers.length} oferte, ${hotels.length} hoteluri, ${destinations.length} destinații, ${usedSellers.length} surse.`);
if (missingMedia.length) console.warn(`Destinații fără fotografie: ${missingMedia.join(', ')}`);
