/** Verifică catalogul demonstrativ 0.2.2 — oferte reale observate în piață (decizia proprietarului, 15.12.2026). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { validateCatalog, errorsOnly, countDemo, catalogFor } from '../src/catalog/index.ts';
import { buildPackageCards, buildPackageDetail, groupOf, mediaCredits } from '../src/catalog/view.ts';

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog, issues } = loadCatalogFiles(root, 'preview');
const OBSERVED = new Date('2026-12-15T12:00:00Z');

test('fișierele demo se încarcă fără probleme și trec validarea', () => {
  assert.deepEqual(issues, []);
  assert.deepEqual(errorsOnly(validateCatalog(catalog)), []);
});

test('30 de oferte: 9 charter, 10 circuite, 6 city break, 5 cazări', () => {
  assert.equal(catalog.packages.length, 30);
  const count = g => catalog.packages.filter(p => groupOf(p) === g).length;
  assert.deepEqual([count('charter'), count('circuit'), count('city-break'), count('cazare')], [9, 10, 6, 5]);
  for (const p of catalog.packages.filter(p => groupOf(p) === 'charter')) assert.equal(p.transport, 'avion', p.id);
});

test('cazările sunt numai în România și Bulgaria', () => {
  const dest = new Map(catalog.destinations.map(d => [d.id, d]));
  for (const p of catalog.packages.filter(p => groupOf(p) === 'cazare')) {
    for (const id of p.destinationIds) assert.ok(['România', 'Bulgaria'].includes(dest.get(id).country), `${p.id}: ${dest.get(id).country}`);
  }
});

test('fiecare pachet are exact o ofertă observată, cu sursă verificabilă, și nimic nu ajunge în producție', () => {
  for (const p of catalog.packages) {
    const offers = catalog.offers.filter(o => o.packageId === p.id);
    assert.equal(offers.length, 1, p.id);
    const { observation } = offers[0];
    assert.ok(observation, `${p.id} fără observație`);
    assert.ok(observation.seller.trim(), p.id);
    assert.match(observation.url, /^https:\/\//, p.id);
    // 15.12.2026: research inițial; 16.12.2026: ofertele înlocuite pentru că expiraseră.
    assert.ok(['2026-12-15T12:00:00Z', '2026-12-16T12:00:00Z'].includes(observation.observedAt), p.id);
    assert.match(p.conditions, /VOYA nu o comercializează/);
  }
  assert.equal(countDemo(catalog), catalog.suppliers.length + catalog.destinations.length + catalog.hotels.length + catalog.packages.length + catalog.offers.length);
  assert.equal(catalogFor(catalog, 'production').packages.length, 0);
  assert.ok(catalog.suppliers.every(s => !s.defaultCommission && !s.contractRef), 'agențiile observate nu au comision sau contract');
});

test('o observație de piață nu este acceptată în date comerciale', () => {
  const offer = { ...catalog.offers[0], origin: 'commercial' };
  const errors = errorsOnly(validateCatalog({ ...catalog, offers: [offer, ...catalog.offers.slice(1)] }));
  assert.ok(errors.some(e => /observație de piață/.test(e.message)), JSON.stringify(errors));
});

test('fiecare destinație folosită are o fotografie cu licență liberă documentată; nu există destinații nefolosite', () => {
  const used = new Set(catalog.packages.flatMap(p => p.destinationIds));
  for (const d of catalog.destinations) {
    assert.ok(used.has(d.id), `${d.id} nefolosită`);
    assert.equal(d.media.length, 1, `${d.id} fără fotografie`);
    const { credit, url } = d.media[0];
    assert.match(credit.license, /^(CC0|Public domain|PD|CC[ -]BY(?:[ -]SA)?[ -]\d)/i, `${d.id}: ${credit.license}`);
    assert.doesNotMatch(credit.license, /NC|ND/);
    assert.ok(credit.author && credit.sourceUrl.startsWith('https://commons.wikimedia.org/'), d.id);
    assert.ok(existsSync(fileURLToPath(new URL(`../public${url}`, import.meta.url))), `${url} lipsește`);
  }
  assert.equal(mediaCredits(catalog).length, catalog.destinations.length);
});

test('cardurile afișează prețul, sursa și nicio informație internă', () => {
  const cards = buildPackageCards(catalog, OBSERVED);
  assert.equal(cards.length, 30);
  for (const c of cards) {
    assert.ok(c.fromPrice, `${c.id} fără preț`);
    assert.equal(c.departures.count, 1, c.id);
    assert.ok(c.observation?.seller, c.id);
    assert.equal(c.observation.stale, false);
    assert.equal(c.href, `/pachete/${c.id}/`);
    assert.doesNotMatch(JSON.stringify(c), /commission|comision/i);
  }
  const rodos = cards.find(c => c.id === 'demo-ch-rodos');
  assert.equal(rodos.hotel.name, 'Mitsis Rodos Maris');
  assert.equal(rodos.fromPrice.basis, 'total, 2 adulți');
  assert.equal(rodos.fromPrice.isFrom, false);
  assert.equal(rodos.observation.seller, 'Coral Travel');
  const creta = cards.find(c => c.id === 'demo-ch-creta');
  assert.equal(creta.fromPrice.isFrom, true);
  assert.equal(creta.fromPrice.basis, '/ persoană');
  assert.equal(cards.find(c => c.id === 'demo-ch-corfu').mealPlan, 'Masă conform ofertei');
  assert.equal(cards.find(c => c.id === 'demo-ci-italia').accommodation, 'Hoteluri de 3★ pe traseu');
});

test('ofertele expiră în ziua plecării, iar observațiile vechi devin „de reverificat”', () => {
  assert.ok(buildPackageCards(catalog, new Date('2026-12-17T08:00:00Z')).every(c => !c.expired && !c.observation.stale));
  // Mamaia: plecare pe 02.01.2027, deci oferta expiră după 01.01.2027.
  const later = buildPackageCards(catalog, new Date('2027-01-02T08:00:00Z'));
  const mamaia = later.find(c => c.id === 'demo-cz-mamaia');
  assert.equal(mamaia.expired, true);
  assert.equal(mamaia.fromPrice, undefined);
  assert.equal(mamaia.availability, 'Ofertă expirată');
  assert.equal(later.find(c => c.id === 'demo-ch-creta').expired, false);
  assert.ok(buildPackageCards(catalog, new Date('2026-12-24T12:00:00Z')).every(c => c.expired || c.observation.stale));
});

test('pagina ofertei are servicii, observații și o singură plecare rezervabilă', () => {
  const d = buildPackageDetail(catalog, 'demo-ci-balcani', OBSERVED);
  assert.ok(d.inclusions.length && d.exclusions.length);
  assert.equal(d.offers.length, 1);
  assert.equal(d.offers[0].bookable, true);
  assert.ok(d.offers[0].notes.some(n => /opționale/.test(n)));
  assert.equal(buildPackageDetail(catalog, 'demo-cz-mamaia', new Date('2027-01-02T08:00:00Z')).offers[0].bookable, false);
  assert.equal(buildPackageDetail(catalog, 'inexistent', OBSERVED), undefined);
});
