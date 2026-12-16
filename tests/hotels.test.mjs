/** Hoteluri (0.2.4): dicționarul de facilități, consolidarea feed-urilor în fișe unice și paginile de hotel. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { consolidateHotels, hotelMatchKey, hotelSlugs, HOTEL_REGISTRY_SUPPLIER } from '../src/catalog/hotels.ts';
import { normalizeFacility, groupFacilities } from '../src/catalog/facilities.ts';
import { emptyCatalog, errorsOnly, validateCatalog } from '../src/catalog/index.ts';
import { buildHotelCards, buildHotelDetail, buildPackageCards } from '../src/catalog/view.ts';

const src = (supplierId, externalId, origin = 'commercial', importedAt = '2027-01-01T00:00:00Z') => ({ supplierId, externalId, channel: 'json', importedAt });
const hotel = (id, name, supplierId, extra = {}) => ({
  id, origin: extra.origin ?? 'commercial', name, destinationId: 'rodos', facilities: [], media: [], source: src(supplierId, extra.code ?? id), ...extra,
});
const pkg = (id, supplierId, hotelIds) => ({
  id, origin: 'commercial', source: src(supplierId, id), productType: 'sejur', title: id, destinationIds: ['rodos'], hotelIds,
  nights: 7, transport: 'avion', mealPlan: 'all-inclusive', inclusions: [], exclusions: [], status: 'active',
});

test('facilitățile în română sau engleză ajung la aceleași coduri', () => {
  assert.equal(normalizeFacility('Outdoor pool'), 'piscina-exterioara');
  assert.equal(normalizeFacility('Piscină exterioară'), 'piscina-exterioara');
  assert.equal(normalizeFacility('FREE Wi-Fi'), 'wifi');
  assert.equal(normalizeFacility('Kids Club'), 'club-copii');
  assert.equal(normalizeFacility('Hammam'), 'baie-turceasca');
  assert.equal(normalizeFacility('heliport'), null);
  assert.deepEqual(groupFacilities(['wifi', 'spa', 'piscina-exterioara']).map(g => g.items), [['Piscină exterioară'], ['Centru spa'], ['Wi-Fi']]);
});

test('cheia de potrivire ignoră diacriticele, cuvintele generice și parantezele', () => {
  const k = name => hotelMatchKey(name, 'mamaia');
  assert.equal(k('Hotel Splendid Conference & Spa (Adults Only 16+)'), k('Splendid Conference & Spa Hotel – Adults Only'));
  assert.equal(k('Hotel Poienița'), k('Poienita'));
  assert.notEqual(k('Xanadu Resort'), k('Xanadu Makadi Bay'));
  assert.notEqual(hotelMatchKey('Hotel Sinaia', 'sinaia'), hotelMatchKey('Hotel Sinaia', 'mamaia'));
});

test('feed-urile se leagă de registru după cod, nume sau denumire alternativă; registrul are prioritate', () => {
  const c = emptyCatalog();
  c.hotels.push(
    hotel('hotel-maris', 'Mitsis Rodos Maris', HOTEL_REGISTRY_SUPPLIER, { origin: 'commercial', stars: 5, description: 'Fișa VOYA', facilities: ['spa'], aliases: ['Rodos Maris Resort'], supplierCodes: ['op-c:RM-77'] }),
    hotel('101', 'MITSIS RODOS MARIS RESORT & SPA', 'op-a', { stars: 4, description: 'Text furnizor', facilities: ['Outdoor pool', 'heliport'] }),
    hotel('x9', 'Rodos Maris Resort', 'op-b'),
    hotel('zz', 'Nume complet diferit', 'op-c', { code: 'RM-77' }),
  );
  c.packages.push(pkg('p1', 'op-a', ['101']), pkg('p2', 'op-b', ['x9']), pkg('p3', 'op-c', ['zz']));
  const { catalog, issues } = consolidateHotels(c);

  assert.equal(catalog.hotels.length, 1);
  const h = catalog.hotels[0];
  assert.equal(h.id, 'hotel-maris');
  assert.equal(h.description, 'Fișa VOYA');
  assert.equal(h.stars, 5);
  assert.deepEqual(h.facilities, ['spa', 'piscina-exterioara']);
  assert.equal(h.sources.length, 3);
  assert.ok(h.aliases.includes('MITSIS RODOS MARIS RESORT & SPA'));
  assert.deepEqual(catalog.packages.map(p => p.hotelIds), [['hotel-maris'], ['hotel-maris'], ['hotel-maris']]);
  assert.ok(issues.some(i => i.level === 'warning' && /4★/.test(i.message)), 'diferența de stele este semnalată');
  assert.ok(issues.some(i => /heliport/.test(i.message)), 'facilitatea necunoscută este semnalată');
});

test('fără fișă în registru: același hotel de la doi furnizori devine o singură fișă, creată automat', () => {
  const c = emptyCatalog();
  c.hotels.push(
    hotel('55', 'Hotel Lindos Mare', 'op-a', { origin: 'demo', importedAt: '2026-01-01T00:00:00Z', area: 'Lindos' }),
    hotel('55', 'Lindos Mare Hotel', 'op-b', { stars: 4, facilities: ['WiFi'] }),
    hotel('56', 'Alt hotel', 'op-b'),
  );
  c.packages.push(pkg('p1', 'op-a', ['55']), pkg('p2', 'op-b', ['55']), pkg('p3', 'op-b', ['56']));
  const { catalog, issues } = consolidateHotels(c);

  assert.equal(catalog.hotels.length, 2);
  const lindos = catalog.hotels.find(h => h.name.includes('Lindos'));
  assert.equal(lindos.name, 'Lindos Mare Hotel', 'feed-ul comercial are prioritate față de cel demo');
  assert.equal(lindos.stars, 4);
  assert.equal(lindos.area, 'Lindos', 'câmpurile lipsă se completează din celălalt feed');
  assert.deepEqual(lindos.facilities, ['wifi']);
  assert.equal(catalog.packages[0].hotelIds[0], catalog.packages[1].hotelIds[0]);
  assert.notEqual(catalog.packages[2].hotelIds[0], lindos.id, 'id-ul „56” al altui furnizor nu se confundă');
  assert.equal(issues.filter(i => i.level === 'info').length, 2, 'fișele create automat sunt semnalate');
});

test('adresele paginilor sunt unice și lizibile', () => {
  const slugs = hotelSlugs([
    { id: 'a', name: 'Hotel Sinaia', destinationId: 'sinaia' },
    { id: 'b', name: 'Hotel Sinaia', destinationId: 'mamaia' },
    { id: 'c', name: 'Hotel Splendid (Adults Only 16+)', destinationId: 'mamaia' },
  ]);
  assert.deepEqual([...slugs.values()], ['sinaia', 'sinaia-mamaia', 'splendid']);
});

// ── Catalogul demo ──
const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog, issues } = loadCatalogFiles(root, 'preview');
const NOW = new Date('2026-12-15T12:00:00Z');

test('catalogul demo: 20 de hoteluri, toate legate de fișele din registru, fără probleme', () => {
  assert.deepEqual(issues, []);
  assert.deepEqual(errorsOnly(validateCatalog(catalog)), []);
  assert.equal(catalog.hotels.length, 20);
  for (const h of catalog.hotels) {
    assert.equal(h.sources.length, 1, `${h.id}: o singură ofertă de la o agenție`);
    assert.ok(h.description && h.info?.sourceUrl.startsWith('https://'), h.id);
  }
  const ids = new Set(catalog.hotels.map(h => h.id));
  for (const p of catalog.packages) for (const id of p.hotelIds) assert.ok(ids.has(id), `${p.id} → ${id}`);
});

test('pagina de hotel: fișa, facilitățile grupate, fotografia destinației marcată și ofertele', () => {
  const cards = buildHotelCards(catalog, NOW);
  assert.equal(cards.length, 20);
  assert.equal(new Set(cards.map(c => c.slug)).size, 20);
  const teleferic = buildHotelDetail(catalog, 'hotel-teleferic-grand', NOW);
  assert.equal(teleferic.href, '/hoteluri/teleferic-grand-hotel/');
  assert.ok(teleferic.facilities.some(g => g.items.includes('Aproape de pârtie')));
  assert.ok(teleferic.facilities.some(g => g.items.includes('Centru spa')));
  assert.equal(teleferic.imageIsDestination, true);
  assert.equal(teleferic.packages.length, 1);
  assert.match(teleferic.searchHref, /^\/pachete\/\?q=/);

  // Oferta reînnoită din Mamaia (Travelminit scrie „Hotel Sulina Internațional Mamaia”) se leagă de fișă prin alias.
  const sulina = buildHotelDetail(catalog, 'hotel-sulina-international', NOW);
  assert.equal(sulina.packages.length, 1);
  assert.equal(sulina.packages[0].id, 'demo-cz-mamaia');

  const offer = buildPackageCards(catalog, NOW).find(c => c.id === 'demo-ch-rodos');
  assert.equal(offer.hotel.href, '/hoteluri/mitsis-rodos-maris/');
});
