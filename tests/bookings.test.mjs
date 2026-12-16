/** Dosarul de rezervare (0.3.2): sume, avertizări, preluarea din ofertă, clienți, regulile SQL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ageAt, bookingMoney, draftFromOffer, emptyBookingDraft, followUps, matchClients, normalizeClient, splitName, validateBooking, validateClient,
} from '../src/lib/booking.ts';

const sql = readFileSync(new URL('../supabase/migrations/0003_dosare.sql', import.meta.url), 'utf8');
const NOW = new Date('2026-12-16T12:00:00');
const booking = (over = {}) => ({
  ...emptyBookingDraft(), id: 'b1', number: 'VOYA-2026-0001', created_at: '', updated_at: '', created_by: null, client_id: 'c1', cancel_reason: '',
  price_total: 2000, commission_type: 'percent', commission_value: 10, deposit_amount: 600, ...over,
});

test('sume: total client, comision, rest către tour-operator', () => {
  const m = bookingMoney(booking(), [{ price: 40 }, { price: 25.5 }], [
    { direction: 'client', amount: 600 }, { direction: 'client', amount: 100 }, { direction: 'tour-operator', amount: 1000 },
  ]);
  assert.equal(m.extrasTotal, 65.5);
  assert.equal(m.clientTotal, 2065.5);
  assert.equal(m.paidByClient, 700);
  assert.equal(m.clientBalance, 1365.5);
  assert.equal(m.depositOutstanding, 0);
  assert.equal(m.commission, 200);
  assert.equal(m.dueToOperator, 1800);
  assert.equal(m.operatorBalance, 800);
  const fixed = bookingMoney(booking({ commission_type: 'fixed', commission_value: 150 }), [], [{ direction: 'client', amount: 200 }]);
  assert.equal(fixed.commission, 150);
  assert.equal(fixed.depositOutstanding, 400);
});

test('de urmărit: opțiune, avans, plata către TO, plecare; nimic pentru dosare anulate', () => {
  const b = booking({
    status: 'optiune', option_expires_at: '2026-12-17T10:00:00Z', deposit_due: '2026-12-15', to_payment_due: '2026-12-20',
    departure_date: '2026-12-28', balance_due: '2026-12-01',
  });
  const m = bookingMoney(b, [], []);
  const kinds = followUps(b, m, NOW).map(f => `${f.kind}${f.overdue ? '!' : ''}`);
  assert.deepEqual(kinds, ['optiune', 'avans!', 'plata-to', 'plecare']);
  assert.deepEqual(followUps({ ...b, status: 'anulat' }, m, NOW), []);
  // după avans: apare restul, cu suma corectă; documentele trimise opresc avertizarea de plecare
  const paid = bookingMoney(b, [], [{ direction: 'client', amount: 600 }]);
  const after = followUps({ ...b, status: 'documente-trimise', balance_due: '2026-12-20' }, paid, NOW);
  assert.deepEqual(after.map(f => f.kind), ['rest', 'plata-to']);
  assert.equal(after[0].amount, 1400);
  // termene îndepărtate: nicio avertizare
  assert.deepEqual(followUps(booking({ deposit_due: '2027-03-01', departure_date: '2027-06-01' }), bookingMoney(booking(), [], []), NOW), []);
});

test('dosar din ofertă: preț pe persoană × adulți, comisionul implicit al furnizorului', () => {
  const offer = {
    id: 'o1', packageId: 'p1', departureDate: '2027-06-15', returnDate: '2027-06-22', departureCity: 'București',
    occupancy: { adults: 2, childrenAges: [] }, price: { amount: 649.5, currency: 'EUR', basis: 'per-person', taxesIncluded: true },
  };
  const pkg = { id: 'p1', title: 'Sejur Antalya', source: { supplierId: 's1' } };
  const d = draftFromOffer(offer, pkg, { id: 's1', name: 'Tour-operator', defaultCommission: { type: 'percent', value: 8 } }, 'Antalya');
  assert.equal(d.price_total, 1299);
  assert.equal(d.commission_value, 8);
  assert.equal(d.supplier_name, 'Tour-operator');
  assert.equal(d.departure_city, 'București');
  assert.equal(draftFromOffer({ ...offer, price: { ...offer.price, basis: 'total' } }, pkg, undefined, '').price_total, 649.5);
  assert.deepEqual(validateBooking(d), []);
  assert.ok(validateBooking({ ...d, title: ' ', return_date: '2027-06-01', commission_value: 120 }).length === 3);
});

test('clienți: normalizare, validare, căutare, nume, vârstă', () => {
  const c = normalizeClient({ first_name: ' Ana ', last_name: 'Pop', phone: '0722 123 456', email: ' Ana@X.RO ', address: '', birth_date: '', notes: '' });
  assert.equal(c.phone, '+40722123456');
  assert.equal(c.email, 'ana@x.ro');
  assert.equal(c.birth_date, null);
  assert.deepEqual(validateClient(c), {});
  assert.ok(validateClient({ ...c, phone: '', email: '' }).phone);
  assert.ok(validateClient(normalizeClient({ ...c, phone: '12' })).phone);
  assert.deepEqual(splitName('Ion  Popescu Ionescu'), { first_name: 'Ion', last_name: 'Popescu Ionescu' });
  const list = [{ first_name: 'Ștefan', last_name: 'Ionescu', phone: '+40722123456', email: '' }, { first_name: 'Ana', last_name: 'Pop', phone: '', email: 'ana@x.ro' }];
  assert.equal(matchClients(list, 'stefan')[0].last_name, 'Ionescu');
  assert.equal(matchClients(list, '0722 123 456').length, 1);
  assert.equal(matchClients(list, 'ana@x').length, 1);
  assert.equal(ageAt('2015-06-16', '2027-06-15'), 11);
  assert.equal(ageAt('2015-06-15', '2027-06-15'), 12);
});

// ─── Regulile din baza de date ─────────────────────────────────────────────────────────────────────────────
const tables = ['clients', 'bookings', 'booking_travelers', 'booking_extras', 'booking_payments', 'booking_counters'];
const grantCols = (verb, table) => {
  const m = sql.match(new RegExp(`grant ${verb} \\(([^)]+)\\) on public\\.${table} to authenticated`));
  return m ? m[1].split(',').map(s => s.trim()) : [];
};

test('SQL 0003: RLS pe toate tabelele, nimic pentru vizitatori, fără CNP sau pașaport', () => {
  for (const t of tables) assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`), t);
  assert.doesNotMatch(sql, /to anon/);
  const code = sql.replace(/--.*$/gm, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(code, /\b(cnp|passport|pasaport|id_number|id_series)\b/i);
  assert.match(sql, /for delete to authenticated using \(public\.is_admin\(\)\)/);
  assert.equal(grantCols('update', 'booking_payments').length, 0, 'plățile nu se modifică');
  assert.ok(!grantCols('update', 'bookings').includes('number'), 'numărul dosarului nu se modifică');
});

test('panoul trimite numai coloanele permise de baza de date', () => {
  const insertBooking = grantCols('insert', 'bookings');
  const draftKeys = [...Object.keys(emptyBookingDraft()), 'client_id'];
  for (const k of draftKeys) assert.ok(insertBooking.includes(k), `insert bookings: ${k}`);
  // EditCard trimite schița fără request_id, package_id, offer_id, status
  const updateBooking = grantCols('update', 'bookings');
  for (const k of Object.keys(emptyBookingDraft()).filter(k => !['request_id', 'package_id', 'offer_id', 'status'].includes(k))) {
    assert.ok(updateBooking.includes(k), `update bookings: ${k}`);
  }
  assert.ok(updateBooking.includes('status') && updateBooking.includes('cancel_reason'));
  for (const k of ['first_name', 'last_name', 'phone', 'email', 'address', 'birth_date', 'notes']) {
    assert.ok(grantCols('insert', 'clients').includes(k) && grantCols('update', 'clients').includes(k), `clients: ${k}`);
  }
  for (const k of ['booking_id', 'position', 'first_name', 'last_name', 'birth_date', 'is_holder']) assert.ok(grantCols('insert', 'booking_travelers').includes(k), k);
  for (const k of ['booking_id', 'direction', 'amount', 'paid_on', 'method', 'reference', 'note']) assert.ok(grantCols('insert', 'booking_payments').includes(k), k);
  for (const k of ['booking_id', 'kind', 'description', 'supplier', 'price']) assert.ok(grantCols('insert', 'booking_extras').includes(k), k);
});
