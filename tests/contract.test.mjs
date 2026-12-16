/** Contractul și documentele (0.3.3): textul fixat, golurile, starea linkurilor, numele fișierelor, regulile SQL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CONTRACT_TEMPLATE_VERSION, MISSING, buildContractSnapshot, clientMessage, contractGaps, contractLinkState, contractSections, contractUrl,
  infoFormSections, safeFileName,
} from '../src/lib/contract.ts';
import { emptyBookingDraft } from '../src/lib/booking.ts';
import { agency } from '../src/config/site.ts';

const sql = readFileSync(new URL('../supabase/migrations/0004_documente_contract.sql', import.meta.url), 'utf8');
const NOW = new Date('2026-12-16T12:00:00Z');
const booking = (over = {}) => ({
  ...emptyBookingDraft(), id: 'b1', number: 'VOYA-2026-0007', created_at: '', updated_at: '', created_by: null, client_id: 'c1', cancel_reason: '',
  title: 'Sejur Antalya', supplier_name: 'Tour-operator Test', departure_date: '2027-06-01', return_date: '2027-06-08',
  price_total: 2000, deposit_amount: 600, ...over,
});
const client = (over = {}) => ({ id: 'c1', first_name: 'Ana', last_name: 'Pop', phone: '+40712345678', email: '', address: 'Str. Test 1, București',
  birth_date: null, notes: '', created_at: '', updated_at: '', ...over });
const traveler = (pos, over = {}) => ({ id: 't' + pos, booking_id: 'b1', first_name: 'T' + pos, last_name: 'Pop', birth_date: '1990-01-01', is_holder: pos === 0, position: pos, ...over });
const snap = (over = {}) => buildContractSnapshot({
  booking: booking(over.booking), client: client(over.client), travelers: over.travelers ?? [traveler(1), traveler(0)],
  extras: [{ kind: 'asigurare', description: 'Storno', price: 40 }], payments: [{ direction: 'client', amount: 600 }],
  agency: over.agency ?? agency, pkg: null, now: NOW,
});
const allText = s => JSON.stringify([...contractSections(s), ...infoFormSections(s)]);

test('textul fixat: sume, turiști în ordine, versiune', () => {
  const s = snap();
  assert.equal(s.version, CONTRACT_TEMPLATE_VERSION);
  assert.match(s.version, /^provizoriu-/);
  assert.equal(s.booking.clientTotal, 2040);
  assert.equal(s.booking.paidByClient, 600);
  assert.deepEqual(s.travelers.map(t => t.name), ['T0 Pop', 'T1 Pop']);
  assert.equal(s.booking.extras[0].label, 'Asigurare — Storno');
  assert.equal(s.generatedAt, NOW.toISOString());
});

test('datele firmei nu sunt inventate: lipsesc și apar „de completat”', () => {
  for (const [k, v] of Object.entries(agency)) assert.equal(v, null, `agency.${k} trebuie să rămână necompletat până confirmă proprietarul`);
  const s = snap();
  assert.ok(allText(s).includes(MISSING));
  assert.ok(contractGaps(s).some(g => g.startsWith('datele firmei VOYA')));
});

test('goluri: adresă, contact, date, turiști fără dată de naștere', () => {
  const s = snap({ client: { address: '', phone: '' }, booking: { departure_date: null }, travelers: [traveler(0, { birth_date: null })] });
  const g = contractGaps(s);
  for (const want of ['adresa titularului', 'telefonul sau e-mailul titularului', 'datele călătoriei', 'data nașterii pentru toți turiștii']) assert.ok(g.includes(want), want);
  const full = snap({ agency: { legalName: 'X SRL', cui: '1', regCom: 'J1', address: 'a', license: 'L', insurer: 'I', insurancePolicy: 'P', phone: null, email: null } });
  assert.deepEqual(contractGaps(full), []);
});

test('contractul are secțiunile obligatorii și formularul de informare', () => {
  const t = allText(snap());
  for (const word of ['Prețul', 'insolvenț', 'ANPC', 'cesiona', 'reziliere', 'date personale']) assert.match(t, new RegExp(word, 'i'), word);
  assert.ok(infoFormSections(snap()).length >= 1);
  assert.ok(!/\b\d{13}\b/.test(t), 'fără CNP în contract');
});

test('starea linkului și adresa publică', () => {
  const base = { accepted_at: null, revoked_at: null, expires_at: '2026-12-30T00:00:00Z' };
  assert.equal(contractLinkState(base, NOW), 'in-asteptare');
  assert.equal(contractLinkState({ ...base, expires_at: '2026-12-01T00:00:00Z' }, NOW), 'expirat');
  assert.equal(contractLinkState({ ...base, revoked_at: '2026-12-10' }, NOW), 'anulat');
  assert.equal(contractLinkState({ ...base, revoked_at: '2026-12-10', accepted_at: '2026-12-09' }, NOW), 'acceptat');
  // Linkul unic stă după „#”: browserul nu îl trimite serverului și nici în Referer.
  assert.equal(contractUrl('https://x.test', 'ab'.repeat(32)), `https://x.test/contract/#t=${'ab'.repeat(32)}`);
});

test('numele fișierelor sunt sigure pentru stocare', () => {
  assert.equal(safeFileName('Voucher Hotel Ăla Șțî.PDF'), 'voucher-hotel-ala-sti.pdf');
  assert.ok(!safeFileName('../../etc/passwd').includes('/'));
  assert.equal(safeFileName('.pdf'), 'pdf');
  assert.match(safeFileName('x'.repeat(300) + '.jpeg'), /^x{80}\.jpeg$/);
  for (const n of ['a b.png', 'ăîâșț.jpg', '!!!.pdf']) assert.match(safeFileName(n), /^[A-Za-z0-9._-]{1,200}$/);
});

test('mesajul pentru client', () => {
  const m = clientMessage({ clientName: 'Ana Pop', bookingNumber: 'VOYA-2026-0007', title: 'Sejur', contractUrl: 'https://x/contract/#t=1',
    documents: [{ label: 'Bilet', url: 'https://x/b' }], validDays: 7 });
  assert.match(m, /^Bună ziua, Ana,/);
  assert.match(m, /VOYA-2026-0007/);
  assert.match(m, /• Bilet: https:\/\/x\/b/);
  assert.match(m, /valabile 7 zile/);
  assert.match(clientMessage({ clientName: '', bookingNumber: 'N', title: 'T', contractUrl: null, documents: [], validDays: 7 }), /^Bună ziua,\n/);
});

test('SQL 0004: spațiu privat, RLS, publicul doar prin cele două funcții', () => {
  const code = sql.replace(/--[^\n]*/g, '');
  assert.match(code, /values \('dosare', 'dosare', false/);
  for (const t of ['booking_documents', 'booking_contracts']) {
    assert.match(code, new RegExp(`alter table public\\.${t} enable row level security`));
    assert.match(code, new RegExp(`revoke all on public\\.${t} from anon, authenticated`));
  }
  assert.ok(!/grant [^;]* to anon/.test(code.replace(/grant execute on function public\.contract_(get|accept)\([^)]*\) to anon, authenticated;/g, '')),
    'anon primește doar execute pe contract_get și contract_accept');
  assert.match(code, /grant update \(revoked_at\) on public\.booking_contracts to authenticated/);
  assert.ok(!/grant update[^;]*(snapshot|accepted_|content_hash)/.test(code), 'textul și acceptarea nu se modifică din panou');
  assert.match(code, /char_length\(p_token\) = 64/);
  for (const k of ['snapshot', 'token', 'accepted_name', 'accepted_ip', 'accepted_user_agent', 'storage_path']) assert.match(code, new RegExp(`'${k}'`));
});
