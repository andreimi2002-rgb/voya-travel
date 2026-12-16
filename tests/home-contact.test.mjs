/** Ofertele de pe homepage și fereastra „Contact” (16.12.2026). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { pickHomeOffers } from '../src/catalog/view.ts';
import { contact } from '../src/config/site.ts';
import { buildContactMessage, normalizeWhatsAppNumber, validateContactRequest, whatsappHref } from '../src/lib/contact-request.ts';

const root = fileURLToPath(new URL('../catalog-data/', import.meta.url));
const { catalog } = loadCatalogFiles(root, 'preview');
const NOW = new Date('2026-12-16T12:00:00Z');

test('homepage: 6 oferte valabile, din toate grupele, fără dubluri', () => {
  const { featured, groups, total } = pickHomeOffers(catalog, NOW, 6);
  assert.equal(featured.length, 6);
  assert.equal(new Set(featured.map(c => c.id)).size, 6);
  assert.ok(featured.every(c => !c.expired));
  assert.ok(groups.every(g => featured.some(c => c.group === g.id)), 'fiecare grupă are cel puțin o ofertă afișată');
  assert.equal(groups.reduce((s, g) => s + g.count, 0), total);
});

test('homepage fără date demo (producție): nicio ofertă, secțiunea afișează mesajul de așteptare', () => {
  const empty = pickHomeOffers({ ...catalog, destinations: [], packages: [], offers: [], hotels: [] }, NOW, 6);
  assert.deepEqual([empty.featured.length, empty.groups.length, empty.total], [0, 0, 0]);
});

test('contact: datele nu sunt inventate — rămân goale până la confirmarea proprietarului', () => {
  assert.deepEqual(contact, { whatsapp: null, phone: null, email: null });
});

test('contact: mesajul WhatsApp și validarea', () => {
  assert.match(validateContactRequest({ message: 'scurt' }), /cel puțin 10/);
  assert.match(validateContactRequest({ message: 'x'.repeat(1001) }), /cel mult 1000/);
  assert.equal(validateContactRequest({ message: 'Grecia în august, 2 adulți' }), null);
  const text = buildContactMessage({ message: '  Grecia în august, 2 adulți  ', name: 'Ana', when: 'seara', page: 'https://exemplu/pachete/' });
  assert.equal(text, 'Bună ziua! Aș vrea o ofertă de la VOYA Travel.\n\nGrecia în august, 2 adulți\n\nNume: Ana\nMă puteți contacta: seara (17–20)\nTrimis de pe: https://exemplu/pachete/');
  assert.doesNotMatch(buildContactMessage({ message: 'Grecia în august' }), /Nume:/);
  assert.equal(normalizeWhatsAppNumber('+40 712 345 678'), '40712345678');
  assert.equal(normalizeWhatsAppNumber('0712345678'), null, 'fără prefixul țării');
  assert.equal(normalizeWhatsAppNumber(null), null);
  assert.equal(whatsappHref('40712345678', 'Bună ziua & mulțumesc'), 'https://wa.me/40712345678?text=Bun%C4%83%20ziua%20%26%20mul%C8%9Bumesc');
});
