/** Ofertele de pe homepage și fereastra „Contact” (16.12.2026). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadCatalogFiles } from '../src/catalog/load-files.ts';
import { pickHomeOffers } from '../src/catalog/view.ts';
import { contact } from '../src/config/site.ts';
import { readFileSync } from 'node:fs';
import {
  buildContactMessage, CONSENT_VERSION, normalizePhone, normalizeWhatsAppNumber, toRequestRow, validateContactRequest, whatsappHref,
} from '../src/lib/contact-request.ts';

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
  assert.match(validateContactRequest({ message: 'scurt' }).message, /cel puțin 10/);
  assert.match(validateContactRequest({ message: 'x'.repeat(1001) }).message, /cel mult 1000/);
  assert.deepEqual(validateContactRequest({ message: 'Grecia în august, 2 adulți' }), {});
  const text = buildContactMessage({ message: '  Grecia în august, 2 adulți  ', name: 'Ana', when: 'seara', page: 'https://exemplu/pachete/' });
  assert.equal(text, 'Bună ziua! Aș vrea o ofertă de la VOYA Travel.\n\nGrecia în august, 2 adulți\n\nNume: Ana\nMă puteți contacta: seara (17–20)\nTrimis de pe: https://exemplu/pachete/');
  assert.doesNotMatch(buildContactMessage({ message: 'Grecia în august' }), /Nume:/);
  assert.equal(normalizeWhatsAppNumber('+40 712 345 678'), '40712345678');
  assert.equal(normalizeWhatsAppNumber('0712345678'), null, 'fără prefixul țării');
  assert.equal(normalizeWhatsAppNumber(null), null);
  assert.equal(whatsappHref('40712345678', 'Bună ziua & mulțumesc'), 'https://wa.me/40712345678?text=Bun%C4%83%20ziua%20%26%20mul%C8%9Bumesc');
});

test('cererea salvată în baza de date: telefon și acord obligatorii, aceleași limite ca în SQL', () => {
  const opts = { requirePhone: true, requireConsent: true };
  const bad = validateContactRequest({ message: 'Grecia în august, 2 adulți', phone: '123' }, opts);
  assert.ok(bad.phone && bad.consent);
  assert.deepEqual(validateContactRequest({ message: 'Grecia în august, 2 adulți', phone: '0712 345 678', consent: true }, opts), {});
  assert.equal(normalizePhone('0712 345 678'), '+40712345678');
  assert.equal(normalizePhone('0049 151 2345 6789'), '+4915123456789');
  assert.equal(normalizePhone('abc'), null);
  const row = toRequestRow({ message: '  Grecia  în august ', name: ' Ana ', phone: '0712-345-678', when: 'seara', page: 'x'.repeat(400) });
  assert.deepEqual(Object.keys(row).sort(), ['consent_version', 'contact_time', 'message', 'name', 'phone', 'source_page']);
  assert.equal(row.phone, '+40712345678');
  assert.equal(row.source_page.length, 300);
  assert.equal(row.consent_version, CONSENT_VERSION);
  // Coloanele trimise de vizitator sunt exact cele pe care SQL-ul le permite rolului anon.
  const sql = readFileSync(new URL('../supabase/migrations/0001_echipa_cereri_audit.sql', import.meta.url), 'utf8');
  const granted = sql.match(/grant insert \(([^)]+)\) on public\.requests to anon/)[1].split(',').map(c => c.trim()).sort();
  assert.deepEqual(granted, Object.keys(row).sort());
  assert.match(sql, /phone ~ '\^\\\+\?\[0-9\]\{9,15\}\$'/);
});

test('baza de date: RLS activ pe fiecare tabel creat', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0001_echipa_cereri_audit.sql', import.meta.url), 'utf8');
  const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map(m => m[1]);
  assert.deepEqual(tables, ['staff', 'requests', 'audit_log']);
  for (const t of tables) assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`), t);
  assert.doesNotMatch(sql, /grant (all|select)[^;]*to anon/i, 'vizitatorii nu pot citi nimic');
});

test('nicio cheie Supabase în cod (numai în .env / Netlify)', () => {
  for (const f of ['src/lib/supabase.ts', 'src/components/layout/ContactWidget.astro', 'src/components/admin/AdminApp.tsx', '.env.example']) {
    const text = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /sb_(publishable|secret)_[A-Za-z0-9_-]{10,}|eyJhbGciOi/, f);
  }
});
