/** Verifică paginile de destinație și „Destinația zilei” (0.2.5). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { countries } from '../src/data/countries/countries.ts';
import { projection } from '../src/data/countries/map.ts';
import { buildCountryCards, buildCountryPage, buildDailyPicks, countrySlugOf } from '../src/data/countries/view.ts';
import { dayNumber, pickForDay } from '../src/data/countries/daily.ts';
import maps from '../src/data/countries/maps.generated.json' with { type: 'json' };

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog } = loadCatalogFiles(root, 'preview');
const NOW = new Date('2026-12-16T12:00:00Z');

test('fiecare țară din catalog are o pagină de destinație, cu hartă, fără vreme pe luni', () => {
  for (const d of catalog.destinations) assert.ok(countrySlugOf(d.country), `${d.country} fără pagină`);
  assert.equal(new Set(countries.map(c => c.slug)).size, countries.length);
  for (const c of countries) {
    assert.match(c.slug, /^[a-z-]+$/);
    assert.ok(maps.maps[c.slug]?.land, `${c.slug} fără hartă`);
    assert.equal('climate' in c, false, `${c.slug}: vremea pe luni a fost scoasă (decizia proprietarului, 16.12.2026)`);
  }
});

test('conținutul editorial: luni valide, surse https, obiectivele pe hartă', () => {
  for (const c of countries) {
    const { best, good } = c.bestTime;
    assert.ok(best.length > 0);
    assert.ok([...best, ...good].every(m => Number.isInteger(m) && m >= 1 && m <= 12), c.slug);
    assert.equal(best.filter(m => good.includes(m)).length, 0, `${c.slug}: o lună e și „recomandată”, și „bună”`);
    assert.ok(c.sources.length && c.sources.every(s => s.url.startsWith('https://')), c.slug);
    assert.ok(c.highlights.length >= 5, c.slug);
    const [w, s, e, n] = c.map.bounds;
    for (const h of c.highlights) assert.ok(h.lon > w && h.lon < e && h.lat > s && h.lat < n, `${c.slug}: ${h.name} în afara hărții`);
    // Diacritice corecte: ș și ț cu virgulă, nu cu sedilă.
    assert.doesNotMatch(JSON.stringify(c), /[şţŞŢ]/, c.slug);
  }
});

test('pagina unei țări: obiective numerotate pe hartă, calendar și ofertele din catalog', () => {
  const page = buildCountryPage(catalog, 'grecia', NOW);
  const { width, height } = projection(countries.find(c => c.slug === 'grecia').map.bounds);
  assert.equal(page.highlights[0].n, 1);
  assert.ok(page.highlights.every(h => h.x >= 0 && h.x <= width && h.y >= 0 && h.y <= height));
  assert.equal(page.bestTime.calendar.length, 12);
  assert.equal(page.bestTime.calendar[5].level, 'best'); // iunie
  assert.equal('climate' in page, false);
  assert.ok(page.packages.length >= 4, 'Grecia are mai multe oferte în catalog');
  assert.ok(page.packages.every(p => !p.expired));
  assert.equal(page.offerCount, page.packages.length);
  assert.equal(page.offersHref, '/pachete/?q=Grecia#rezultate');
  assert.ok(page.places.some(p => p.name === 'Creta'));
  assert.equal(buildCountryPage(catalog, 'inexistent', NOW), undefined);
  // Fără date demo (producție), paginile rămân, dar fără oferte și fără fotografii din catalog.
  const empty = buildCountryCards({ ...catalog, destinations: [], packages: [], offers: [], hotels: [] }, NOW);
  assert.equal(empty.length, countries.length);
  assert.ok(empty.every(c => c.offerCount === 0 && !c.image));
});

test('destinația zilei: numai destinații cu fotografie și ofertă valabilă; aceeași alegere toată ziua', () => {
  const picks = buildDailyPicks(catalog, NOW);
  assert.ok(picks.length >= 20);
  assert.equal(new Set(picks.map(p => p.id)).size, picks.length);
  for (const p of picks) {
    assert.ok(p.image.url && p.image.author && p.image.license && p.image.sourceUrl.startsWith('https://'), p.id);
    assert.ok(Date.parse(p.until) > NOW.getTime(), p.id);
    assert.ok(p.countryHref?.startsWith('/destinatii/'), p.id);
  }
  const day = dayNumber(2026, 12, 16);
  assert.equal(day, Math.floor(Date.UTC(2026, 11, 16) / 86_400_000));
  const a = pickForDay(picks, day, new Date('2026-12-16T06:00:00Z'));
  assert.equal(pickForDay(picks, day, new Date('2026-12-16T20:00:00Z')).id, a.id);
  assert.notEqual(pickForDay(picks, day + 1, NOW).id, a.id);
  // O destinație a cărei ofertă expiră iese din rotație, fără un build nou.
  const mamaia = picks.find(p => p.id === 'mamaia');
  const after = new Date(Date.parse(mamaia.until) + 60_000);
  for (let d = 0; d < picks.length; d++) assert.notEqual(pickForDay(picks, day + d, after)?.id, 'mamaia');
  assert.equal(pickForDay(picks, day, new Date('2030-01-01T00:00:00Z')), undefined);
});
