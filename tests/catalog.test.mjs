import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import {
  validateCatalog, errorsOnly, mergeCatalogs, offerState, upsertOffers, commissionAmount, effectiveCommission, toPublicOffer,
  resolveEnvironment, assertNoDemoInProduction, catalogFor, countDemo, allowedOrigins,
  normalizeMealPlan, normalizeTransport, normalizeCurrency, parseDecimal, normalizeDate, slugify,
} from '../src/catalog/index.ts';
import { jsonAdapter } from '../src/catalog/adapters/json.ts';
import { csvOfferAdapter, parseCsv } from '../src/catalog/adapters/csv.ts';
import { manualAdapter } from '../src/catalog/adapters/manual.ts';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';

const fixtureUrl = new URL('./fixtures/demo-catalog.json', import.meta.url);
const fixture = readFileSync(fixtureUrl, 'utf8');
const ctx = { supplierId: 'demo-voya', origin: 'demo', importedAt: '2026-12-15T08:00:00Z' };
const load = () => mergeCatalogs([jsonAdapter.parse(fixture, ctx).catalog]);

test('fixture-ul demonstrativ trece validarea', () => {
  const issues = validateCatalog(load());
  assert.deepEqual(errorsOnly(issues), []);
});

test('adaptorul JSON impune originea și furnizorul din context', () => {
  const tampered = JSON.parse(fixture);
  tampered.packages[0].origin = 'commercial';
  tampered.packages[0].source.supplierId = 'altcineva';
  const { catalog } = jsonAdapter.parse(JSON.stringify(tampered), ctx);
  assert.equal(catalog.packages[0].origin, 'demo');
  assert.equal(catalog.packages[0].source.supplierId, 'demo-voya');
  assert.equal(catalog.packages[0].source.channel, 'json');
  assert.ok(jsonAdapter.parse('{nu e json', ctx).issues.length);
});

test('validarea prinde referințe lipsă, date și prețuri greșite, media fără licență', () => {
  const c = load();
  c.offers[0].packageId = 'inexistent';
  c.offers[0].price.amount = 0;
  c.offers[0].returnDate = '2027-07-01';
  c.hotels[0].media[0].credit.license = '';
  c.packages[0].hotelIds = ['hotel-lipsa'];
  c.packages.push({ ...c.packages[0] });
  const messages = errorsOnly(validateCatalog(c)).map(i => i.message).join(' | ');
  for (const fragment of ['nu există', 'Prețul', 'după plecare', 'drepturile de utilizare', 'duplicat']) assert.match(messages, new RegExp(fragment));
});

test('validarea interzice amestecul demo/comercial', () => {
  const c = load();
  c.offers[0].origin = 'commercial';
  assert.match(errorsOnly(validateCatalog(c)).map(i => i.message).join(), /Originea ofertei/);
});

test('starea ofertei: disponibilă, neverificată recent, expirată, la cerere', () => {
  const o = load().offers[0];
  assert.equal(offerState(o, new Date('2026-12-15T20:00:00Z')), 'available');
  assert.equal(offerState(o, new Date('2026-12-17T08:00:00Z')), 'unverified');
  assert.equal(offerState(o, new Date('2027-01-01T00:00:00Z')), 'expired');
  assert.equal(offerState({ ...o, availability: 'on-request' }, new Date('2026-12-15T09:00:00Z')), 'on-request');
});

test('actualizarea tarifelor păstrează verificarea cea mai recentă și elimină duplicatele', () => {
  const [o] = load().offers;
  const newer = { ...o, id: 'altul', price: { ...o.price, amount: 950 }, verifiedAt: '2026-12-16T08:00:00Z' };
  const older = { ...o, price: { ...o.price, amount: 1200 }, verifiedAt: '2026-12-14T08:00:00Z' };
  const r = upsertOffers([o], [newer, older, newer]);
  assert.equal(r.offers.length, 1);
  assert.equal(r.offers[0].price.amount, 950);
  assert.equal(r.offers[0].id, o.id, 'id-ul intern rămâne stabil');
  assert.deepEqual([r.added, r.updated, r.unchanged, r.ignoredOlder], [0, 1, 1, 1]);
});

test('comisioane interne: implicit de la furnizor, eliminate din varianta publică', () => {
  const c = load();
  const offer = c.offers[0];
  const commission = effectiveCommission(offer, c.suppliers[0]);
  assert.equal(commissionAmount(2000, commission), 160);
  assert.equal(commissionAmount(2000, { type: 'fixed', value: 50, currency: 'EUR' }), 50);
  assert.equal('commission' in toPublicOffer({ ...offer, commission: { type: 'percent', value: 10 } }), false);
});

test('mediile: detectare fail-safe și blocarea datelor demo în producție', () => {
  assert.equal(resolveEnvironment({}), 'development');
  assert.equal(resolveEnvironment({ CONTEXT: 'deploy-preview' }), 'preview');
  assert.equal(resolveEnvironment({ CONTEXT: 'production' }), 'production');
  assert.equal(resolveEnvironment({ CI: 'true' }), 'production', 'alt hosting fără configurare = producție');
  assert.equal(resolveEnvironment({ VOYA_ENV: 'preview', CI: 'true' }), 'preview');
  assert.throws(() => resolveEnvironment({ VOYA_ENV: 'staging' }));
  const c = load();
  assert.equal(countDemo(c), 5);
  assert.throws(() => assertNoDemoInProduction(c, 'production'), /demonstrative/);
  assert.doesNotThrow(() => assertNoDemoInProduction(c, 'preview'));
  assert.equal(catalogFor(c, 'production').packages.length, 0);
  assert.deepEqual(allowedOrigins('production'), ['commercial']);
});

test('normalizare: masă, transport, monedă, numere, date', () => {
  assert.equal(normalizeMealPlan('AI'), 'all-inclusive');
  assert.equal(normalizeMealPlan('Demipensiune'), 'demipensiune');
  assert.equal(normalizeMealPlan('Fără masă'), 'fara-masa');
  assert.equal(normalizeMealPlan('ceva'), null);
  assert.equal(normalizeTransport('Charter'), 'avion');
  assert.equal(normalizeTransport('fără transport'), 'fara-transport');
  assert.equal(normalizeCurrency('lei'), 'RON');
  assert.equal(normalizeCurrency('€'), 'EUR');
  assert.equal(parseDecimal('1.234,50'), 1234.5);
  assert.equal(parseDecimal('1234.50'), 1234.5);
  assert.equal(parseDecimal('1 234'), 1234);
  assert.equal(parseDecimal('1.234.567'), 1234567);
  assert.equal(parseDecimal('abc'), null);
  assert.equal(normalizeDate('10.07.2027'), '2027-07-10');
  assert.equal(normalizeDate('31.02.2027'), null);
  assert.equal(slugify('Hotel Mare & Soare Ștefănești'), 'hotel-mare-soare-stefanesti');
});

test('parser CSV: ghilimele, separator detectat, rânduri goale', () => {
  const rows = parseCsv('a;b;c\n"x;1";"spune ""da""";3\n\n4;5;6\n');
  assert.deepEqual(rows, [['a', 'b', 'c'], ['x;1', 'spune "da"', '3'], ['4', '5', '6']]);
});

test('adaptor CSV: rânduri valide devin oferte, cele greșite sunt raportate', () => {
  const csv = [
    'Cod;Pachet;Plecare;Intoarcere;Oras;Adulti;Copii;Pret;Moneda;Baza;Stare;Valabil',
    'EX-1-0710;pkg-exemplu;10.07.2027;17.07.2027;București;2;;"1.050,00";EUR;pp;DA;31.12.2026',
    'EX-1-0717;pkg-exemplu;17.07.2027;24.07.2027;București;2;5|9;1100;EUR;pp;RQ;31.12.2026',
    'EX-1-BAD;pkg-exemplu;30.02.2027;24.07.2027;București;0;;-5;XYZ;?;poate;mâine',
  ].join('\n');
  const adapter = csvOfferAdapter({
    columns: { externalId: 'Cod', packageId: 'Pachet', departureDate: 'Plecare', returnDate: 'Intoarcere', departureCity: 'Oras', adults: 'Adulti', childrenAges: 'Copii', price: 'Pret', currency: 'Moneda', priceBasis: 'Baza', availability: 'Stare', expiresAt: 'Valabil' },
  });
  const { catalog, issues } = adapter.parse(csv, ctx);
  assert.equal(catalog.offers.length, 2);
  assert.equal(catalog.offers[0].price.amount, 1050);
  assert.equal(catalog.offers[0].availability, 'confirmed');
  assert.deepEqual(catalog.offers[1].occupancy.childrenAges, [5, 9]);
  assert.equal(catalog.offers[1].availability, 'on-request');
  assert.ok(issues.filter(i => i.row === 4).length >= 5);
  // Ofertele importate din CSV se integrează cu catalogul JSON și trec validarea.
  const merged = mergeCatalogs([jsonAdapter.parse(fixture, ctx).catalog, catalog]);
  assert.equal(merged.offers.length, 2, 'EX-1-0710 din CSV actualizează oferta existentă');
  assert.deepEqual(errorsOnly(validateCatalog(merged)), []);
  assert.ok(adapter.parse('Cod;Altceva\n1;2', ctx).issues[0].message.startsWith('Coloane lipsă'));
});

test('introducerea manuală completează sursa și originea', () => {
  const c = load();
  const { catalog } = manualAdapter.parse({ packages: [{ ...c.packages[0], source: undefined }] }, { ...ctx, supplierId: 'demo-voya' });
  assert.equal(catalog.packages[0].source.channel, 'manual');
  assert.equal(catalog.packages[0].source.externalId, 'pkg-exemplu');
  assert.equal(catalog.packages[0].origin, 'demo');
});

test('încărcarea din foldere: originea vine din folder, demo nu se citește în producție', () => {
  const root = mkdtempSync(join(tmpdir(), 'voya-catalog-'));
  try {
    mkdirSync(join(root, 'demo'));
    copyFileSync(fixtureUrl, join(root, 'demo', 'exemplu.json'));
    assert.equal(loadCatalogFiles(root, 'preview').catalog.packages.length, 1);
    assert.equal(loadCatalogFiles(root, 'production').catalog.packages.length, 0);
    assert.equal(countDemo(loadCatalogFiles(root, 'production', { includeAll: true }).catalog), 5);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scriptul de verificare oprește build-ul de producție dacă există date demo', () => {
  const run = env => spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'scripts/verify-catalog.ts'], {
    cwd: new URL('..', import.meta.url), env: { ...process.env, CI: '', CONTEXT: '', ...env }, encoding: 'utf8',
  });
  // Catalogul din repository conține date demo (0.2.1) → preview trece, producția este oprită.
  assert.equal(run({ VOYA_ENV: 'preview' }).status, 0);
  assert.equal(run({ VOYA_ENV: 'production' }).status, 1);
  // Un folder fără date demo trece și în producție.
  const clean = mkdtempSync(join(tmpdir(), 'voya-clean-'));
  try { assert.equal(run({ VOYA_CATALOG_DIR: clean, VOYA_ENV: 'production' }).status, 0); }
  finally { rmSync(clean, { recursive: true, force: true }); }
  // Cu date demo: preview trece, producția (inclusiv alt hosting cu CI=true) este oprită.
  const root = mkdtempSync(join(tmpdir(), 'voya-guard-'));
  try {
    mkdirSync(join(root, 'demo'));
    copyFileSync(fixtureUrl, join(root, 'demo', 'exemplu.json'));
    assert.equal(run({ VOYA_CATALOG_DIR: root, CONTEXT: 'deploy-preview' }).status, 0);
    const prod = run({ VOYA_CATALOG_DIR: root, CONTEXT: 'production' });
    assert.equal(prod.status, 1);
    assert.match(prod.stderr, /Datele demo nu au voie în producție/);
    assert.equal(run({ VOYA_CATALOG_DIR: root, CI: 'true' }).status, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
