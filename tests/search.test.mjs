/** Căutarea în catalog (0.2.3): filtre, sortare, URL, configurator → căutare. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import {
  activeFilters, buildSearchIndex, countExpired, emptyQuery, fold, groupCounts, perPersonEur, queryFromParams, queryFromTripRequest,
  queryToParams, relaxations, search, searchHref,
} from '../src/catalog/search.ts';
import { initialTripRequest } from '../src/domain/trip-request.ts';
import { exchange } from '../src/config/exchange.ts';

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog } = loadCatalogFiles(root, 'preview');
const index = buildSearchIndex(catalog);
const NOW = new Date('2026-12-15T12:00:00Z');
const ids = q => search(index, { ...emptyQuery(), ...q }, NOW).map(h => h.packageId);
const byId = new Map(index.map(e => [e.packageId, e]));

test('indexul conține toate pachetele active și nicio informație internă', () => {
  assert.equal(index.length, 30);
  assert.doesNotMatch(JSON.stringify(index), /commission|comision|contract/i);
  assert.equal(ids({}).length, 30);
});

test('ordinea recomandată urmează grupele catalogului', () => {
  const groups = ids({}).map(id => byId.get(id).group);
  assert.deepEqual([...new Set(groups)], ['charter', 'circuit', 'city-break', 'cazare']);
});

test('destinația: țară, oraș sau stațiune, fără diacritice și fără majuscule', () => {
  assert.equal(fold('Brașov ŞŢ'), 'brasov st');
  assert.ok(ids({ q: 'grecia' }).every(id => byId.get(id).countries.includes('Grecia')));
  assert.ok(ids({ q: 'Grecia' }).includes('demo-ch-creta'));
  assert.deepEqual(ids({ q: 'brasov' }), ['demo-cz-poiana']);
  assert.deepEqual(ids({ q: 'mitsis' }), ['demo-ch-rodos']);
  assert.deepEqual(ids({ q: 'atlantida' }), []);
});

test('filtrele de grupă, durată, masă, stele și transport', () => {
  assert.ok(ids({ groups: ['circuit'] }).every(id => byId.get(id).group === 'circuit'));
  assert.equal(ids({ groups: ['circuit', 'city-break'] }).length, 16);
  assert.ok(ids({ duration: '1-3' }).every(id => byId.get(id).nights <= 3));
  assert.ok(ids({ duration: '10+' }).every(id => byId.get(id).nights >= 10));
  const ai = ids({ meal: 'all-inclusive' });
  assert.ok(ai.includes('demo-ch-rodos'), 'ultra all inclusive trece de „all inclusive sau mai mult”');
  assert.ok(!ai.includes('demo-ch-corfu'), 'masa necunoscută nu trece de un filtru de masă');
  assert.ok(ids({ stars: 5 }).every(id => byId.get(id).stars === 5));
  assert.ok(ids({ stars: 4 }).every(id => byId.get(id).stars >= 4));
  assert.deepEqual(ids({ transport: 'fara-transport' }).map(id => byId.get(id).transport), Array(4).fill('fara-transport'));
});

test('bugetul compară prețul estimat de persoană, în euro', () => {
  assert.equal(perPersonEur(2293.75, 'EUR', 'total', 2), 1146.875);
  assert.equal(perPersonEur(exchange.eurRon * 100, 'RON', 'per-person', 2), 100);
  const under = ids({ budget: 700 });
  assert.ok(under.length > 0 && under.length < 30);
  assert.ok(under.every(id => byId.get(id).offers.some(o => o.perPersonEur <= 700)));
  assert.ok(!under.includes('demo-ch-rodos'));
});

test('perioada și orașul de plecare (ofertele fără transport se potrivesc oricărui oraș)', () => {
  const june = ids({ from: '2027-06-01', to: '2027-06-30' });
  assert.ok(june.length > 0 && june.every(id => byId.get(id).offers.some(o => o.departureDate.startsWith('2027-06'))));
  const cta = ids({ departureCity: 'Constanța' });
  assert.ok(cta.includes('demo-cb-istanbul') && cta.includes('demo-cz-mamaia'));
  assert.ok(!cta.includes('demo-ch-creta'));
});

test('sortarea după preț și dată', () => {
  const asc = search(index, { ...emptyQuery(), sort: 'pret-asc' }, NOW).map(h => h.cheapest);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const desc = search(index, { ...emptyQuery(), sort: 'pret-desc' }, NOW).map(h => h.cheapest);
  assert.deepEqual(desc, [...asc].reverse());
  const dates = search(index, { ...emptyQuery(), sort: 'plecare' }, NOW).map(h => h.nextDeparture);
  assert.deepEqual(dates, [...dates].sort());
});

test('ofertele expirate dispar din rezultate și sunt numărate separat', () => {
  const later = new Date('2026-12-17T08:00:00Z');
  assert.ok(!search(index, emptyQuery(), later).some(h => h.packageId === 'demo-cz-mamaia'));
  assert.equal(countExpired(index, later), 1);
  assert.equal(countExpired(index, NOW), 0);
});

test('numărul de rezultate pe grupă ține cont de celelalte filtre', () => {
  const c = groupCounts(index, { ...emptyQuery(), q: 'grecia' }, NOW);
  assert.equal(c.charter + c.circuit + c['city-break'] + c.cazare, ids({ q: 'grecia' }).length);
});

test('filtrele trec prin URL fără pierderi; valorile necunoscute sunt ignorate', () => {
  const q = { ...emptyQuery(), q: 'Grecia', groups: ['charter', 'circuit'], from: '2027-05-01', to: '2027-06-30', duration: '7-9', budget: 900, meal: 'mic-dejun', stars: 4, transport: 'avion', departureCity: 'București', sort: 'pret-asc' };
  assert.deepEqual(queryFromParams(queryToParams(q)), q);
  const junk = queryFromParams(new URLSearchParams('tip=nava&tip=circuit&de-la=ieri&nopti=99&buget=-5&masa=caviar&stele=7&transport=racheta&sortare=random'));
  assert.deepEqual(junk, { ...emptyQuery(), groups: ['circuit'] });
  assert.deepEqual(queryFromParams(new URLSearchParams('tip=charter&tip=cazare')).groups, ['charter', 'cazare']);
  assert.equal(queryToParams(emptyQuery()).toString(), '');
});

test('criteriile configuratorului devin filtre de catalog', () => {
  const q = queryFromTripRequest({ ...initialTripRequest, vacationType: 'sejur', country: 'Grecia', budget: 8000, adults: 2, childrenAges: [5, 8] });
  assert.deepEqual(q.groups, ['charter', 'cazare']);
  assert.equal(q.q, 'Grecia');
  assert.equal(q.duration, '7-9');
  assert.equal(q.budget, Math.floor(8000 / 4 / exchange.eurRon));
  assert.equal(q.departureCity, 'București');
  assert.equal(q.from, undefined, 'perioada complet flexibilă nu filtrează datele');
  const exact = queryFromTripRequest({ ...initialTripRequest, startDate: '2027-06-10', flexibility: 'plus-minus-3', budget: 5000, mealPlan: 'all-inclusive', hotelCategory: '4', transport: 'autoturism', departureCity: 'Alt oraș' });
  assert.deepEqual([exact.from, exact.to, exact.meal, exact.stars, exact.transport, exact.departureCity], ['2027-06-07', '2027-06-13', 'all-inclusive', 4, 'fara-transport', undefined]);
  const romania = queryFromTripRequest({ ...initialTripRequest, vacationType: 'romania', budget: 3000 });
  assert.equal(romania.q, 'România');
  const cruise = queryFromTripRequest({ ...initialTripRequest, vacationType: 'croaziera', budget: 3000 });
  assert.equal(cruise.category, 'croaziera');
  assert.match(searchHref(q), /^\/pachete\/\?.*tip=charter%2Ccazare.*#rezultate$/);
});

test('fără rezultate: se propun filtrele de eliminat, cu numărul de oferte', () => {
  const q = { ...emptyQuery(), q: 'creta', budget: 300 };
  assert.deepEqual(ids(q), []);
  const r = relaxations(index, q, NOW);
  assert.ok(r.length >= 1);
  assert.ok(r.every(x => x.count > 0 && search(index, x.without, NOW).length === x.count));
  assert.equal(activeFilters(q).length, 2);
});
