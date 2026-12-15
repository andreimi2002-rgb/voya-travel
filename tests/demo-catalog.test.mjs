/** Verifică catalogul demonstrativ 0.2.1 față de deciziile proprietarului (15.12.2026). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { validateCatalog, errorsOnly, countDemo, catalogFor } from '../src/catalog/index.ts';
import { buildPackageCards, groupOf, mediaCredits } from '../src/catalog/view.ts';

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog, issues } = loadCatalogFiles(root, 'preview');

test('fișierele demo se încarcă fără probleme și trec validarea', () => {
  assert.deepEqual(issues, []);
  assert.deepEqual(errorsOnly(validateCatalog(catalog)), []);
});

test('40 de pachete: 10 charter, 10 circuite, 10 city break, 10 cazări individuale', () => {
  assert.equal(catalog.packages.length, 40);
  const count = g => catalog.packages.filter(p => groupOf(p) === g).length;
  assert.deepEqual([count('charter'), count('circuit'), count('city-break'), count('cazare')], [10, 10, 10, 10]);
  for (const p of catalog.packages.filter(p => groupOf(p) === 'charter')) assert.equal(p.transport, 'avion', p.id);
});

test('cazările individuale sunt numai în România, Bulgaria și Grecia, fără transport', () => {
  const dest = new Map(catalog.destinations.map(d => [d.id, d]));
  for (const p of catalog.packages.filter(p => groupOf(p) === 'cazare')) {
    assert.equal(p.transport, 'fara-transport');
    for (const id of p.destinationIds) assert.ok(['România', 'Bulgaria', 'Grecia'].includes(dest.get(id).country), `${p.id}: ${dest.get(id).country}`);
  }
});

test('totul este marcat demo; hotelurile reale nu au prețuri prezentate ca oferte', () => {
  assert.equal(countDemo(catalog), catalog.suppliers.length + catalog.destinations.length + catalog.hotels.length + catalog.packages.length + catalog.offers.length);
  for (const h of catalog.hotels) assert.match(h.description, /date de test/);
  for (const p of catalog.packages) assert.match(p.conditions, /Date de test/);
  assert.equal(catalogFor(catalog, 'production').packages.length, 0);
});

test('fiecare destinație are o fotografie cu licență liberă documentată, prezentă pe disc', () => {
  for (const d of catalog.destinations) {
    assert.equal(d.media.length, 1, `${d.id} fără fotografie`);
    const { credit, url } = d.media[0];
    assert.match(credit.license, /^(CC0|Public domain|PD|CC[ -]BY(?:[ -]SA)?[ -]\d)/i, `${d.id}: ${credit.license}`);
    assert.doesNotMatch(credit.license, /NC|ND/);
    assert.ok(credit.author && credit.sourceUrl.startsWith('https://commons.wikimedia.org/'), d.id);
    assert.ok(existsSync(fileURLToPath(new URL(`../public${url}`, import.meta.url))), `${url} lipsește`);
  }
  assert.equal(mediaCredits(catalog).length, catalog.destinations.length);
});

test('cardurile afișează preț de la, plecări și nicio informație internă', () => {
  const cards = buildPackageCards(catalog, new Date('2026-12-15T12:00:00Z'));
  assert.equal(cards.length, 40);
  for (const c of cards) {
    assert.ok(c.fromPrice, `${c.id} fără preț`);
    assert.ok(c.departures.count >= 1, `${c.id} fără plecări`);
    assert.equal(c.origin, 'demo');
    assert.doesNotMatch(JSON.stringify(c), /commission|comision/i);
  }
  const creta = cards.find(c => c.id === 'demo-ch-creta');
  assert.equal(creta.place, 'Creta, Grecia');
  assert.equal(creta.hotel.name, 'Aldemar Knossos Royal');
  assert.equal(creta.hotel.area, 'Hersonissos');
  assert.deepEqual(creta.departures.cities, ['București', 'Cluj-Napoca']);
});
