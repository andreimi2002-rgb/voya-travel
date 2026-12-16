import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialTripRequest, validateTripRequest, summarizeTripRequest, normalizeTripRequest, hasErrors } from '../src/domain/trip-request.ts';
import { daysBetween, parseIsoDate, addDays, formatDateRo } from '../src/lib/dates.ts';
import { formatLei, plural } from '../src/lib/format.ts';
import { categories } from '../src/data/categories.ts';

const TODAY = '2026-12-15';
const valid = { ...initialTripRequest, budget: 8000 };
const check = overrides => validateTripRequest({ ...valid, ...overrides }, TODAY);

test('cererea implicită cu buget este validă', () => assert.deepEqual(check({}), {}));
test('bugetul este opțional', () => assert.equal(validateTripRequest(initialTripRequest, TODAY).budget, undefined));
test('destinația și perioada pot rămâne flexibile', () => assert.deepEqual(check({ country: '', destination: '', startDate: '', flexibility: 'flexibil' }), {}));

test('conține toate cele 8 categorii cerute', () => {
  assert.deepEqual(categories.map(c => c.label), ['Sejururi', 'Circuite', 'City break', 'Destinații exotice', 'Croaziere', 'Vacanțe în România', 'Early Booking', 'Last Minute']);
});

test('valori din afara listelor sunt respinse', () => {
  const e = check({ vacationType: 'spațiu', departureCity: 'Paris', transport: 'teleport', mealPlan: 'x', hotelCategory: '7', flexibility: 'poate' });
  assert.deepEqual(Object.keys(e).sort(), ['departureCity', 'flexibility', 'hotelCategory', 'mealPlan', 'transport', 'vacationType']);
});

test('data plecării este obligatorie dacă perioada nu e complet flexibilă', () => {
  assert.ok(check({ flexibility: 'exacte', startDate: '' }).startDate);
  assert.ok(check({ flexibility: 'plus-minus-3', startDate: '' }).startDate);
});

test('datele din trecut, inexistente sau prea îndepărtate sunt respinse', () => {
  assert.ok(check({ startDate: '2026-12-14' }).startDate);
  assert.ok(check({ startDate: '2027-02-30' }).startDate);
  assert.ok(check({ startDate: '2029-01-01' }).startDate);
  assert.equal(check({ startDate: TODAY }).startDate, undefined);
});

test('data întoarcerii trebuie să fie după plecare', () => {
  assert.ok(check({ startDate: '2027-07-10', endDate: '2027-07-10' }).endDate);
  assert.ok(check({ startDate: '', endDate: '2027-07-10' }).endDate);
});

test('datele exacte impun durata corespunzătoare perioadei', () => {
  assert.ok(check({ flexibility: 'exacte', startDate: '2027-07-10', endDate: '2027-07-17', nights: 5 }).nights);
  assert.deepEqual(check({ flexibility: 'exacte', startDate: '2027-07-10', endDate: '2027-07-17', nights: 7 }), {});
});

test('flexibilitatea permite o durată mai mare decât intervalul strict', () => {
  const base = { startDate: '2027-07-10', endDate: '2027-07-15' }; // 5 nopți
  assert.deepEqual(check({ ...base, flexibility: 'plus-minus-3', nights: 9 }), {});
  assert.ok(check({ ...base, flexibility: 'plus-minus-3', nights: 12 }).nights);
  assert.ok(check({ ...base, flexibility: 'flexibil', nights: 7 }).nights);
});

test('limite pentru călători, copii și durată', () => {
  assert.ok(check({ adults: 0 }).adults);
  assert.ok(check({ adults: 1.5 }).adults);
  assert.ok(check({ childrenAges: [5, null] }).children);
  assert.ok(check({ childrenAges: [18] }).children);
  assert.ok(check({ adults: 9, childrenAges: [3, 4] }).children, 'max. 10 călători');
  assert.deepEqual(check({ adults: 2, childrenAges: [0, 17] }), {});
  assert.ok(check({ nights: 0 }).nights);
  assert.ok(check({ nights: 46 }).nights);
});

test('bugetul trebuie să fie finit și în interval', () => {
  assert.ok(check({ budget: -1 }).budget);
  assert.ok(check({ budget: Infinity }).budget);
  assert.ok(check({ budget: 50 }).budget);
  assert.ok(check({ budget: 3_000_000 }).budget);
});

test('textele lungi sunt respinse', () => {
  assert.ok(check({ destination: 'a'.repeat(81) }).destination);
  assert.ok(check({ country: 'a'.repeat(61) }).country);
});

test('rezumatul conține criteriile, fără prețuri de furnizor', () => {
  const summary = summarizeTripRequest({
    ...valid, vacationType: 'sejur', country: ' Grecia ', destination: 'Creta', startDate: '2027-07-10', endDate: '2027-07-17',
    flexibility: 'exacte', adults: 2, childrenAges: [0, 6], budget: 12000, mealPlan: 'all-inclusive', hotelCategory: '4',
  });
  const map = Object.fromEntries(summary.map(i => [i.label, i.value]));
  assert.equal(map['Tipul vacanței'], 'Sejururi');
  assert.equal(map['Destinația'], 'Creta, Grecia');
  assert.equal(map['Călători'], '2 adulți, 2 copii (sub 1 an, 6 ani)');
  assert.equal(map['Regim de masă'], 'All inclusive');
  assert.equal(map['Categoria hotelului'], 'Minimum 4 stele');
  assert.match(map['Perioada'], /10 iulie 2027 – 17 iulie 2027/);
  assert.match(map['Buget total'], /3\.000/);
  assert.equal(summary.length, 10);
});

test('normalizarea curăță spațiile', () => {
  assert.equal(normalizeTripRequest({ ...valid, destination: '  Insula   Creta ' }).destination, 'Insula Creta');
  assert.equal(hasErrors({}), false);
});

test('utilitare de dată', () => {
  assert.equal(parseIsoDate('2027-02-29'), null);
  assert.notEqual(parseIsoDate('2028-02-29'), null);
  assert.equal(daysBetween('2027-03-28', '2027-04-04'), 7);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(formatDateRo('2027-08-01'), '1 august 2027');
});

test('formatare lei și plural românesc', () => {
  assert.match(formatLei(7000), /7\.000/);
  assert.match(formatLei(7000), /RON|lei/);
  assert.equal(plural(1, 'noapte', 'nopți'), '1 noapte');
  assert.equal(plural(7, 'noapte', 'nopți'), '7 nopți');
  assert.equal(plural(21, 'noapte', 'nopți'), '21 de nopți');
});
