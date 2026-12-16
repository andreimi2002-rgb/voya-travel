/**
 * Dosarul de rezervare (0.3.2): tipuri, sume, avertizări și preluarea datelor dintr-o ofertă.
 * Cod pur, fără Supabase: îl folosesc panoul și testele. Regulile de acces sunt în supabase/migrations/0003_dosare.sql.
 */
import type { Currency, Offer, Supplier, TravelPackage } from '../catalog/model.ts';
import { addDays, daysBetween, todayIso } from './dates.ts';
import { normalizePhone } from './contact-request.ts';

export type BookingStatus = 'ofertat' | 'optiune' | 'confirmat' | 'avans-platit' | 'platit-integral' | 'documente-trimise' | 'incheiat' | 'anulat';

export const bookingStatusOrder: readonly BookingStatus[] = ['ofertat', 'optiune', 'confirmat', 'avans-platit', 'platit-integral', 'documente-trimise', 'incheiat', 'anulat'];
export const bookingStatusLabels: Record<BookingStatus, string> = {
  ofertat: 'Ofertat', optiune: 'Opțiune la TO', confirmat: 'Confirmat', 'avans-platit': 'Avans plătit',
  'platit-integral': 'Plătit integral', 'documente-trimise': 'Documente trimise', incheiat: 'Încheiat', anulat: 'Anulat',
};
/** Dosarele „deschise”: încă cer atenție. */
export const isOpenStatus = (s: BookingStatus) => s !== 'incheiat' && s !== 'anulat';

export type Client = {
  id: string; created_at: string; updated_at: string;
  first_name: string; last_name: string; phone: string; email: string; address: string; birth_date: string | null; notes: string;
};

export type Booking = {
  id: string; number: string; created_at: string; updated_at: string; created_by: string | null;
  status: BookingStatus; assigned_to: string | null; client_id: string; request_id: string | null;
  package_id: string; offer_id: string; supplier_id: string; supplier_name: string;
  title: string; destination: string; departure_date: string | null; return_date: string | null; departure_city: string;
  to_booking_code: string; option_expires_at: string | null;
  currency: Currency; price_total: number; commission_type: 'percent' | 'fixed'; commission_value: number;
  deposit_amount: number; deposit_due: string | null; balance_due: string | null; to_payment_due: string | null;
  notes: string; cancel_reason: string;
};

export type Traveler = { id: string; booking_id: string; position: number; first_name: string; last_name: string; birth_date: string | null; is_holder: boolean };

export const extraKinds = ['asigurare', 'transfer', 'viza', 'excursie', 'altele'] as const;
export type ExtraKind = (typeof extraKinds)[number];
export const extraKindLabels: Record<ExtraKind, string> = { asigurare: 'Asigurare', transfer: 'Transfer', viza: 'Viză', excursie: 'Excursie opțională', altele: 'Altele' };
export type Extra = { id: string; booking_id: string; kind: ExtraKind; description: string; supplier: string; price: number };

export const paymentMethods = ['transfer', 'card', 'numerar', 'link', 'altele'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];
export const paymentMethodLabels: Record<PaymentMethod, string> = { transfer: 'Transfer bancar', card: 'Card', numerar: 'Numerar', link: 'Link de plată', altele: 'Altele' };
export type Payment = {
  id: string; booking_id: string; direction: 'client' | 'tour-operator'; amount: number; paid_on: string;
  method: PaymentMethod; reference: string; note: string; created_at: string; created_by: string | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Money = {
  /** Ce plătește clientul: prețul tour-operatorului + serviciile extra. */
  clientTotal: number;
  extrasTotal: number;
  commission: number;
  paidByClient: number;
  clientBalance: number;
  /** Cât mai are de plătit clientul din avans. */
  depositOutstanding: number;
  /** Ce datorează VOYA tour-operatorului: prețul minus comisionul. */
  dueToOperator: number;
  paidToOperator: number;
  operatorBalance: number;
};

export function bookingMoney(b: Pick<Booking, 'price_total' | 'commission_type' | 'commission_value' | 'deposit_amount'>, extras: readonly Pick<Extra, 'price'>[], payments: readonly Pick<Payment, 'direction' | 'amount'>[]): Money {
  const price = Number(b.price_total) || 0;
  const extrasTotal = round2(extras.reduce((s, e) => s + (Number(e.price) || 0), 0));
  const commission = round2(b.commission_type === 'percent' ? price * (Number(b.commission_value) || 0) / 100 : Number(b.commission_value) || 0);
  const sum = (d: Payment['direction']) => round2(payments.filter(p => p.direction === d).reduce((s, p) => s + Number(p.amount), 0));
  const paidByClient = sum('client');
  const paidToOperator = sum('tour-operator');
  const clientTotal = round2(price + extrasTotal);
  const dueToOperator = round2(price - commission);
  return {
    clientTotal, extrasTotal, commission, paidByClient,
    clientBalance: round2(clientTotal - paidByClient),
    depositOutstanding: round2(Math.max(0, (Number(b.deposit_amount) || 0) - paidByClient)),
    dueToOperator, paidToOperator, operatorBalance: round2(dueToOperator - paidToOperator),
  };
}

// ─── De urmărit ────────────────────────────────────────────────────────────────────────────────────────────
export type AlertKind = 'optiune' | 'avans' | 'rest' | 'plata-to' | 'plecare';
export const alertLabels: Record<AlertKind, string> = {
  optiune: 'Opțiunea la tour-operator expiră', avans: 'Avansul clientului', rest: 'Restul de plată al clientului',
  'plata-to': 'Plata către tour-operator', plecare: 'Plecare apropiată — documentele nu sunt trimise',
};
export type FollowUp = { bookingId: string; kind: AlertKind; date: string; overdue: boolean; amount?: number };

/** Ferestrele de avertizare, în zile. */
export const ALERT_DAYS = { optiune: 2, plata: 7, plecare: 14 } as const;

/** Ce trebuie făcut în curând într-un dosar (sau e deja întârziat). Dosarele încheiate / anulate nu generează avertizări. */
export function followUps(b: Booking, m: Money, now: Date): FollowUp[] {
  if (!isOpenStatus(b.status)) return [];
  const today = todayIso(now);
  const out: FollowUp[] = [];
  const within = (date: string | null, days: number) => date !== null && date <= addDays(today, days);
  const push = (kind: AlertKind, date: string, amount?: number) => out.push({ bookingId: b.id, kind, date, overdue: date < today, ...(amount !== undefined ? { amount } : {}) });

  if ((b.status === 'ofertat' || b.status === 'optiune') && b.option_expires_at) {
    const day = b.option_expires_at.slice(0, 10);
    if (within(day, ALERT_DAYS.optiune)) push('optiune', day);
  }
  if (m.depositOutstanding > 0 && within(b.deposit_due, ALERT_DAYS.plata)) push('avans', b.deposit_due!, m.depositOutstanding);
  else if (m.clientBalance > 0 && within(b.balance_due, ALERT_DAYS.plata)) push('rest', b.balance_due!, m.clientBalance);
  if (m.operatorBalance > 0 && within(b.to_payment_due, ALERT_DAYS.plata)) push('plata-to', b.to_payment_due!, m.operatorBalance);
  if (b.status !== 'documente-trimise' && within(b.departure_date, ALERT_DAYS.plecare)) push('plecare', b.departure_date!);
  return out;
}

// ─── Preluarea dintr-o ofertă din catalog ──────────────────────────────────────────────────────────────────
export type BookingDraft = Omit<Booking, 'id' | 'number' | 'created_at' | 'updated_at' | 'created_by' | 'client_id' | 'cancel_reason'>;

export const emptyBookingDraft = (): BookingDraft => ({
  status: 'ofertat', assigned_to: null, request_id: null, package_id: '', offer_id: '', supplier_id: '', supplier_name: '',
  title: '', destination: '', departure_date: null, return_date: null, departure_city: '', to_booking_code: '', option_expires_at: null,
  currency: 'EUR', price_total: 0, commission_type: 'percent', commission_value: 0, deposit_amount: 0,
  deposit_due: null, balance_due: null, to_payment_due: null, notes: '',
});

/** Dosarul pornit dintr-o plecare din catalog: prețul total = preț pe persoană × adulți, sau prețul total al ofertei. */
export function draftFromOffer(offer: Offer, pkg: TravelPackage, supplier: Supplier | undefined, destination: string): BookingDraft {
  const price = offer.price.basis === 'per-person' ? offer.price.amount * offer.occupancy.adults : offer.price.amount;
  const commission = supplier?.defaultCommission;
  return {
    ...emptyBookingDraft(),
    package_id: pkg.id, offer_id: offer.id, supplier_id: pkg.source.supplierId, supplier_name: supplier?.name ?? pkg.source.supplierId,
    title: pkg.title, destination, departure_date: offer.departureDate, return_date: offer.returnDate,
    departure_city: offer.departureCity ?? '', currency: offer.price.currency, price_total: round2(price),
    ...(commission ? { commission_type: commission.type, commission_value: commission.value } : {}),
  };
}

// ─── Validări (aceleași limite ca în baza de date) ─────────────────────────────────────────────────────────
export type ClientInput = Pick<Client, 'first_name' | 'last_name' | 'phone' | 'email' | 'address' | 'birth_date' | 'notes'>;

export function normalizeClient(c: ClientInput): ClientInput {
  const phone = c.phone.trim() ? normalizePhone(c.phone) ?? c.phone.trim() : '';
  return {
    first_name: c.first_name.trim(), last_name: c.last_name.trim(), phone, email: c.email.trim().toLowerCase(),
    address: c.address.trim(), birth_date: c.birth_date || null, notes: c.notes.trim(),
  };
}

export function validateClient(c: ClientInput): Partial<Record<keyof ClientInput, string>> {
  const e: Partial<Record<keyof ClientInput, string>> = {};
  if (!c.first_name || c.first_name.length > 60) e.first_name = 'Prenumele are între 1 și 60 de caractere.';
  if (!c.last_name || c.last_name.length > 60) e.last_name = 'Numele are între 1 și 60 de caractere.';
  if (c.phone && !/^\+?[0-9]{9,15}$/.test(c.phone)) e.phone = 'Telefon invalid (ex. 0722 123 456 sau +40722123456).';
  if (c.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) e.email = 'Adresă de e-mail invalidă.';
  if (!c.phone && !c.email) e.phone = 'Completează telefonul sau e-mailul.';
  if (c.address.length > 300) e.address = 'Adresa poate avea cel mult 300 de caractere.';
  if (c.birth_date && !(c.birth_date > '1900-01-01' && c.birth_date <= todayIso())) e.birth_date = 'Data nașterii nu este validă.';
  return e;
}

export function validateBooking(b: BookingDraft): string[] {
  const e: string[] = [];
  if (!b.title.trim()) e.push('Completează titlul (ce s-a vândut).');
  if (b.departure_date && b.return_date && b.return_date < b.departure_date) e.push('Întoarcerea nu poate fi înainte de plecare.');
  if (!(b.price_total >= 0)) e.push('Prețul nu este valid.');
  if (b.commission_type === 'percent' && b.commission_value > 100) e.push('Comisionul procentual nu poate depăși 100%.');
  if (b.commission_value < 0) e.push('Comisionul nu poate fi negativ.');
  if (b.deposit_amount < 0 || (b.price_total > 0 && b.deposit_amount > b.price_total)) e.push('Avansul trebuie să fie între 0 și prețul total.');
  return e;
}

/** Vârsta la data plecării (pentru copii: tarifele depind de ea). */
export function ageAt(birthDate: string | null, on: string | null): number | null {
  if (!birthDate || !on) return null;
  const days = daysBetween(birthDate, on);
  if (days === null || days < 0) return null;
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [y, m, d] = on.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

export const clientName = (c: Pick<Client, 'first_name' | 'last_name'>) => `${c.first_name} ${c.last_name}`.trim();

/** „Ion Popescu” → prenume „Ion”, nume „Popescu” (propunere; agentul o corectează). */
export function splitName(full: string): { first_name: string; last_name: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first_name: parts[0] ?? '', last_name: '' };
  return { first_name: parts[0], last_name: parts.slice(1).join(' ') };
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Caută un client după nume, telefon (oricum ar fi scris) sau e-mail. */
export function matchClients<T extends Pick<Client, 'first_name' | 'last_name' | 'phone' | 'email'>>(clients: readonly T[], needle: string): T[] {
  const q = fold(needle.trim());
  if (!q) return [...clients];
  const digits = needle.replace(/\D/g, '');
  const phoneKey = digits.length >= 6 ? digits.replace(/^(00)?40/, '').replace(/^0/, '') : '';
  return clients.filter(c =>
    fold(`${c.first_name} ${c.last_name}`).includes(q) || fold(`${c.last_name} ${c.first_name}`).includes(q)
    || (c.email && fold(c.email).includes(q))
    || (phoneKey !== '' && c.phone.replace(/\D/g, '').endsWith(phoneKey)));
}
