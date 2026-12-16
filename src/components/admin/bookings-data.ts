/** Dosarele în panou (0.3.2): citiri și scrieri prin Supabase; regulile de acces sunt în 0003_dosare.sql. */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Booking, BookingDraft, Client, ClientInput, Extra, Payment, Traveler } from '../../lib/booking.ts';
import type { ClientRequest } from './data.ts';

async function all<T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const { data, error } = await p;
  if (error) throw error;
  return (data ?? []) as T[];
}

export const loadBookings = (db: SupabaseClient) => all<Booking>(db.from('bookings').select('*').order('created_at', { ascending: false }).limit(2000));
export const loadClients = (db: SupabaseClient) => all<Client>(db.from('clients').select('*').order('last_name').limit(5000));
export const loadAllPayments = (db: SupabaseClient) => all<Pick<Payment, 'booking_id' | 'direction' | 'amount'>>(db.from('booking_payments').select('booking_id,direction,amount').limit(20000));
export const loadAllExtras = (db: SupabaseClient) => all<Pick<Extra, 'booking_id' | 'price'>>(db.from('booking_extras').select('booking_id,price').limit(20000));

export type BookingBundle = { booking: Booking; client: Client | null; travelers: Traveler[]; extras: Extra[]; payments: Payment[]; request: ClientRequest | null };

export async function loadBookingBundle(db: SupabaseClient, id: string): Promise<BookingBundle | null> {
  const { data, error } = await db.from('bookings').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const booking = data as Booking;
  const [client, travelers, extras, payments, request] = await Promise.all([
    db.from('clients').select('*').eq('id', booking.client_id).maybeSingle().then(r => (r.data ?? null) as Client | null),
    all<Traveler>(db.from('booking_travelers').select('*').eq('booking_id', id).order('position')),
    all<Extra>(db.from('booking_extras').select('*').eq('booking_id', id).order('created_at')),
    all<Payment>(db.from('booking_payments').select('*').eq('booking_id', id).order('paid_on')),
    booking.request_id
      ? db.from('requests').select('*').eq('id', booking.request_id).maybeSingle().then(r => (r.data ?? null) as ClientRequest | null)
      : Promise.resolve(null),
  ]);
  return { booking, client, travelers, extras, payments, request };
}

export async function insertClient(db: SupabaseClient, c: ClientInput): Promise<Client> {
  const { data, error } = await db.from('clients').insert(c).select('*').single();
  if (error) throw error;
  return data as Client;
}

export async function updateClient(db: SupabaseClient, id: string, c: ClientInput): Promise<void> {
  const { error } = await db.from('clients').update(c).eq('id', id);
  if (error) throw error;
}

/** Deschide un dosar; titularul devine primul turist. Dacă dosarul pornește dintr-o cerere nouă, cererea trece „în lucru”. */
export async function createBooking(db: SupabaseClient, draft: BookingDraft, client: Client): Promise<Booking> {
  const { data, error } = await db.from('bookings').insert({ ...draft, client_id: client.id }).select('*').single();
  if (error) throw error;
  const booking = data as Booking;
  const t = await db.from('booking_travelers').insert({
    booking_id: booking.id, position: 0, first_name: client.first_name, last_name: client.last_name, birth_date: client.birth_date, is_holder: true,
  });
  if (t.error) throw t.error;
  if (draft.request_id) await db.from('requests').update({ status: 'in-lucru' }).eq('id', draft.request_id).eq('status', 'noua');
  return booking;
}

/** Câmpurile dosarului pe care echipa le poate modifica (aceleași ca în grant-ul din 0003). */
export type BookingPatch = Partial<Omit<Booking, 'id' | 'number' | 'created_at' | 'updated_at' | 'created_by' | 'request_id' | 'package_id' | 'offer_id'>>;

export async function updateBooking(db: SupabaseClient, id: string, patch: BookingPatch): Promise<void> {
  const { error } = await db.from('bookings').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteBooking(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('bookings').delete().eq('id', id);
  if (error) throw error;
}

/** Salvează lista de turiști: adaugă, actualizează și șterge față de ce e în baza de date. */
export async function saveTravelers(db: SupabaseClient, bookingId: string, before: readonly Traveler[], rows: readonly Omit<Traveler, 'booking_id'>[]): Promise<void> {
  const keep = new Set(rows.filter(r => r.id).map(r => r.id));
  const gone = before.filter(t => !keep.has(t.id)).map(t => t.id);
  if (gone.length) { const { error } = await db.from('booking_travelers').delete().in('id', gone); if (error) throw error; }
  for (const [position, r] of rows.entries()) {
    const fields = { position, first_name: r.first_name.trim(), last_name: r.last_name.trim(), birth_date: r.birth_date || null, is_holder: r.is_holder };
    const { error } = r.id
      ? await db.from('booking_travelers').update(fields).eq('id', r.id)
      : await db.from('booking_travelers').insert({ ...fields, booking_id: bookingId });
    if (error) throw error;
  }
}

export async function addExtra(db: SupabaseClient, e: Omit<Extra, 'id'>): Promise<void> {
  const { error } = await db.from('booking_extras').insert(e);
  if (error) throw error;
}
export async function removeExtra(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('booking_extras').delete().eq('id', id);
  if (error) throw error;
}
export async function addPayment(db: SupabaseClient, p: Omit<Payment, 'id' | 'created_at' | 'created_by'>): Promise<void> {
  const { error } = await db.from('booking_payments').insert(p);
  if (error) throw error;
}
export async function removePayment(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('booking_payments').delete().eq('id', id);
  if (error) throw error;
}

/** Cererile unui client, găsite după telefon (cererile de pe site nu au alt identificator). */
export async function requestsForPhone(db: SupabaseClient, phone: string): Promise<ClientRequest[]> {
  if (!phone) return [];
  return all<ClientRequest>(db.from('requests').select('*').eq('phone', phone).order('created_at', { ascending: false }));
}

// ─── Documente și contract (0.3.3) ─────────────────────────────────────────────────────────────────────────
export type BookingDocument = { id: string; booking_id: string; kind: 'bilet' | 'voucher' | 'informatii' | 'contract-semnat' | 'altele'; title: string;
  storage_path: string; file_name: string; size_bytes: number; content_type: string; created_at: string; created_by: string | null };
export const documentKindLabels: Record<BookingDocument['kind'], string> = {
  bilet: 'Bilet de avion / transport', voucher: 'Voucher cazare', informatii: 'Informații utile', 'contract-semnat': 'Contract semnat', altele: 'Alt document',
};
const BUCKET = 'dosare';

export const loadDocuments = (db: SupabaseClient, bookingId: string) =>
  all<BookingDocument>(db.from('booking_documents').select('*').eq('booking_id', bookingId).order('created_at'));

export async function uploadDocument(db: SupabaseClient, bookingId: string, file: File, kind: BookingDocument['kind'], title: string, safeName: string): Promise<void> {
  const path = `${bookingId}/${Date.now()}-${safeName}`;
  const up = await db.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  const { error } = await db.from('booking_documents').insert({
    booking_id: bookingId, kind, title: title.trim(), storage_path: path, file_name: file.name.slice(0, 200), size_bytes: file.size, content_type: file.type,
  });
  if (error) { await db.storage.from(BUCKET).remove([path]); throw error; }
}

export async function removeDocument(db: SupabaseClient, d: BookingDocument): Promise<void> {
  const { error } = await db.from('booking_documents').delete().eq('id', d.id);
  if (error) throw error;
  await db.storage.from(BUCKET).remove([d.storage_path]);
}

/** Link temporar către un fișier privat (pentru deschidere în panou sau trimitere clientului). */
export async function signedUrl(db: SupabaseClient, path: string, seconds: number): Promise<string> {
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, seconds);
  if (error || !data) throw error ?? new Error('Linkul nu a putut fi creat.');
  return data.signedUrl;
}

export const loadContracts = (db: SupabaseClient, bookingId: string) =>
  all<import('../../lib/contract.ts').ContractLinkRow>(db.from('booking_contracts').select('*').eq('booking_id', bookingId).order('created_at', { ascending: false }));

export async function createContractLink(db: SupabaseClient, bookingId: string, snapshot: import('../../lib/contract.ts').ContractSnapshot): Promise<void> {
  const { error } = await db.from('booking_contracts').insert({ booking_id: bookingId, template_version: snapshot.version, snapshot });
  if (error) throw error;
}

export async function revokeContractLink(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('booking_contracts').update({ revoked_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

/** Detaliile pachetului din catalog (transport, cazare, masă, ce include), pentru contract. */
export async function loadPackageInfo(db: SupabaseClient, packageId: string): Promise<import('../../lib/contract.ts').PackageInfo | null> {
  if (!packageId) return null;
  const { data } = await db.from('catalog_items').select('data').eq('entity', 'package').eq('id', packageId).maybeSingle();
  if (!data) return null;
  const p = data.data as import('../../catalog/model.ts').TravelPackage;
  const { transportLabel, mealPlanLabel } = await import('../../catalog/view.ts');
  let accommodation = p.accommodation ?? '';
  if (p.hotelIds.length) {
    const h = await db.from('catalog_items').select('data').eq('entity', 'hotel').in('id', p.hotelIds);
    const names = (h.data ?? []).map(r => { const x = r.data as { name: string; stars?: number }; return `${x.name}${x.stars ? ` ${x.stars}*` : ''}`; });
    if (names.length) accommodation = names.join(', ');
  }
  return { transport: transportLabel(p.transport), mealPlan: mealPlanLabel(p.mealPlan), accommodation, inclusions: p.inclusions, exclusions: p.exclusions, conditions: p.conditions ?? '' };
}
