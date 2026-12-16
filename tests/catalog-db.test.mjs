/** Catalogul în baza de date (0.3.1): conversia rânduri ↔ model, importul din panou, oferta manuală, regulile SQL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { validateCatalog, errorsOnly } from '../src/catalog/validate.ts';
import { PUBLIC_COLUMNS, catalogFromRows, chunks, countByEntity, expiresAtFor, rowsWithIncoming, toDbItems } from '../src/catalog/db.ts';
import {
  NEW, buildManualItems, draftFromRows, emptyDraft, parseJsonFile, validateFiles, validateIncoming,
} from '../src/components/admin/catalog-data.ts';

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const demoDir = fileURLToPath(new URL('../catalog-data/demo/', import.meta.url));
const AT = '2026-12-16T12:00:00Z';
const NOW = new Date(AT);
const sql = readFileSync(new URL('../supabase/migrations/0002_catalog_oferte.sql', import.meta.url), 'utf8');

const demoFiles = readdirSync(demoDir).filter(f => f.endsWith('.json'))
  .map(f => parseJsonFile(f, readFileSync(demoDir + f, 'utf8'), AT));
const asRows = (files) => files.flatMap(f => f.items.map(i => ({ ...i, origin: f.origin, published: true, channel: 'json', import_run_id: null })));
const byId = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));

test('import demo: fiecare fișier are furnizor, e recunoscut ca demo și are id-uri acceptate de baza de date', () => {
  assert.equal(demoFiles.length, 10);
  for (const f of demoFiles) {
    assert.ok(f.supplierId, f.fileName);
    assert.equal(f.origin, 'demo', f.fileName);
    for (const i of f.items) assert.match(i.id, /^[a-z0-9][a-z0-9:_-]{0,119}$/, `${f.fileName}: ${i.id}`);
    for (const i of f.items) assert.equal(i.data.id, i.id);
  }
});

test('import demo → rânduri → catalog: identic cu citirea din fișiere și fără erori', () => {
  const fromFiles = loadCatalogFiles(root, 'preview', { importedAt: AT }).catalog;
  const { catalog } = catalogFromRows(asRows(demoFiles), ['demo', 'commercial']);
  for (const e of ['suppliers', 'destinations', 'hotels', 'packages', 'offers']) {
    assert.deepEqual(byId(catalog[e]).map(x => x.id), byId(fromFiles[e]).map(x => x.id), e);
  }
  assert.deepEqual(byId(catalog.offers), byId(fromFiles.offers));
  assert.deepEqual(byId(catalog.packages), byId(fromFiles.packages));
  assert.deepEqual(errorsOnly(validateCatalog(catalog)), []);
  const counts = countByEntity(asRows(demoFiles));
  assert.equal(counts.package, 30);
  assert.equal(counts.offer, 30);
});

test('verificarea importului: fișierele se validează împreună; un fișier singur cu dependențe lipsă e semnalat', () => {
  const all = validateFiles([], demoFiles);
  for (const [name, issues] of all) assert.deepEqual(issues.filter(i => i.level === 'error'), [], name);
  // registrul de hoteluri singur, fără destinațiile din celelalte fișiere → erori
  const hotelsOnly = validateFiles([], demoFiles.filter(f => f.fileName === 'voya-hoteluri.json'));
  assert.ok(hotelsOnly.get('voya-hoteluri.json').some(i => i.level === 'error'));
});

test('producție: rândurile demo nu ajung în catalog; pachetele retrase își ascund plecările', () => {
  const rows = asRows(demoFiles);
  assert.equal(catalogFromRows(rows, ['commercial']).catalog.packages.length, 0);
  const pkg = rows.find(r => r.entity === 'package');
  const hidden = rows.map(r => (r === pkg ? { ...r, published: false } : r));
  const { catalog } = catalogFromRows(hidden, ['demo', 'commercial']);
  assert.ok(!catalog.packages.some(p => p.id === pkg.id));
  assert.ok(!catalog.offers.some(o => o.packageId === pkg.id));
});

test('rowsWithIncoming înlocuiește după (entitate, id); chunks împarte în loturi', () => {
  const rows = asRows(demoFiles);
  const pkg = rows.find(r => r.entity === 'package');
  const next = rowsWithIncoming(rows, [{ ...pkg, data: { ...pkg.data, title: 'Alt titlu' } }], 'demo');
  assert.equal(next.length, rows.length);
  assert.equal(next.find(r => r.id === pkg.id && r.entity === 'package').data.title, 'Alt titlu');
  assert.deepEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.equal(toDbItems({ offers: [] }, 'x').length, 0);
});

test('expiresAtFor: sfârșitul zilei dinaintea plecării (și peste lună / an)', () => {
  assert.equal(expiresAtFor('2027-06-15'), '2027-06-14T23:59:59Z');
  assert.equal(expiresAtFor('2027-03-01'), '2027-02-28T23:59:59Z');
  assert.equal(expiresAtFor('2027-01-01'), '2026-12-31T23:59:59Z');
});

// ─── Oferta manuală ────────────────────────────────────────────────────────────────────────────────────────
const baseRows = asRows(demoFiles);
const realDraft = () => ({
  ...emptyDraft(false), supplierId: NEW, newSupplierName: 'Tour-operator test', title: 'Sejur test în Antalya',
  destinationId: NEW, newDestination: { name: 'Antalya Test', country: 'Turcia', region: '' },
  hotelMode: 'new', newHotel: { name: 'Hotel Test Resort', stars: '5', area: 'Lara' }, nights: 7,
  inclusions: 'Zbor\nCazare 7 nopți\n\n', departures: [
    { date: '2027-06-15', city: 'București', amount: '1.234,50', currency: 'EUR', basis: 'per-person', availability: 'on-request', adults: 2 },
    { date: '2027-06-15', city: 'București', amount: '1300', currency: 'EUR', basis: 'per-person', availability: 'confirmed', adults: 2 },
  ],
});

test('oferta manuală reală: furnizor, destinație, hotel, pachet și plecări noi, valide în contextul catalogului', () => {
  const b = buildManualItems(realDraft(), baseRows, NOW, () => 0.5);
  assert.deepEqual(b.problems, []);
  assert.equal(b.origin, 'commercial');
  assert.deepEqual(countByEntity(b.items), { supplier: 1, destination: 1, hotel: 1, package: 1, offer: 2 });
  const offers = b.items.filter(i => i.entity === 'offer');
  assert.equal(new Set(offers.map(o => o.id)).size, 2, 'aceeași dată și oraș → id-uri diferite');
  assert.equal(offers[0].data.price.amount, 1234.5);
  assert.equal(offers[0].data.returnDate, '2027-06-22');
  assert.equal(offers[0].data.expiresAt, '2027-06-14T23:59:59Z');
  assert.equal(offers[0].parent_id, b.packageId);
  assert.deepEqual(b.items.find(i => i.entity === 'package').data.inclusions, ['Zbor', 'Cazare 7 nopți']);
  for (const i of b.items) assert.match(i.id, /^[a-z0-9][a-z0-9:_-]{0,119}$/);
  assert.deepEqual(validateIncoming(baseRows, b.items, b.origin).filter(i => i.level === 'error'), []);
});

test('oferta manuală: o ofertă reală nu poate folosi un hotel demo; câmpurile lipsă sunt semnalate', () => {
  const demoHotel = baseRows.find(r => r.entity === 'hotel');
  const d = { ...realDraft(), destinationId: demoHotel.data.destinationId, hotelMode: 'existing', hotelId: demoHotel.id };
  const b = buildManualItems(d, baseRows, NOW);
  assert.ok(validateIncoming(baseRows, b.items, b.origin).some(i => i.level === 'error'));
  const empty = buildManualItems(emptyDraft(true), baseRows, NOW);
  assert.ok(empty.problems.length >= 3);
});

test('editarea: plecările scoase se retrag, id-urile existente se păstrează', () => {
  const b = buildManualItems(realDraft(), baseRows, NOW, () => 0.5);
  const rows = [...baseRows, ...b.items.map(i => ({ ...i, origin: b.origin, published: true, channel: 'manual', import_run_id: null }))];
  const draft = draftFromRows(rows, b.packageId);
  assert.equal(draft.departures.length, 2);
  assert.equal(draft.supplierId, b.items.find(i => i.entity === 'supplier').id);
  const kept = draft.departures[0];
  const edited = buildManualItems({ ...draft, departures: [{ ...kept, amount: '999' }] }, rows, NOW);
  assert.deepEqual(edited.problems, []);
  assert.equal(edited.packageId, b.packageId);
  assert.equal(edited.items.filter(i => i.entity === 'offer')[0].id, kept.id);
  assert.equal(edited.removedOfferIds.length, 1);
  assert.equal(countByEntity(edited.items).supplier, 0, 'furnizorul existent nu se rescrie');
});

// ─── Regulile din baza de date ─────────────────────────────────────────────────────────────────────────────
test('SQL 0002: RLS pe toate tabelele noi; vizitatorii citesc numai coloanele publice ale ofertelor publicate', () => {
  for (const t of ['app_settings', 'import_runs', 'catalog_items']) {
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`), t);
  }
  const anon = sql.match(/grant select \(([^)]+)\) on public\.catalog_items to anon/);
  assert.ok(anon, 'grant pe coloane pentru anon');
  assert.deepEqual(anon[1].split(',').map(s => s.trim()), PUBLIC_COLUMNS.split(','));
  // vizitatorii nu scriu nimic și nu citesc importurile sau setările
  for (const line of sql.split('\n').filter(l => /^\s*grant\b/i.test(l) && /\banon\b/.test(l))) {
    assert.match(line, /^grant select \([^)]+\) on public\.catalog_items to anon;$/, line);
  }
  for (const t of ['app_settings', 'import_runs', 'catalog_items']) assert.match(sql, new RegExp(`revoke all on public\\.${t} from anon, authenticated`), t);
  assert.match(sql, /for select to anon using \(published\)/);
  assert.match(sql, /revoke all on function public\.catalog_import_batch\(uuid, jsonb\) from public, anon/);
  assert.match(sql, /catalog_no_demo_in_production/);
});
