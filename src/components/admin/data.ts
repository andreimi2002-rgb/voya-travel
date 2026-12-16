/** Tipurile și apelurile panoului /admin/ (0.3.0). Accesul real e controlat de regulile RLS din baza de date. */
import type { SupabaseClient } from '@supabase/supabase-js';

export type StaffRole = 'admin' | 'agent';
export type Staff = { user_id: string; email: string; full_name: string; role: StaffRole; active: boolean; created_at: string };
export type Candidate = { user_id: string; email: string; created_at: string };

export type RequestStatus = 'noua' | 'in-lucru' | 'oferta-trimisa' | 'inchisa';
export type ClientRequest = {
  id: string; created_at: string; updated_at: string;
  message: string; name: string; phone: string; contact_time: string; source_page: string;
  consent_at: string; consent_version: string;
  status: RequestStatus; assigned_to: string | null; notes: string;
};
export type AuditEntry = { id: number; at: string; actor: string | null; action: 'INSERT' | 'UPDATE' | 'DELETE'; changes: Record<string, unknown> };

export const statusLabels: Record<RequestStatus, string> = {
  noua: 'Nouă', 'in-lucru': 'În lucru', 'oferta-trimisa': 'Ofertă trimisă', inchisa: 'Închisă',
};
export const statusOrder: RequestStatus[] = ['noua', 'in-lucru', 'oferta-trimisa', 'inchisa'];
export const contactTimeLabels: Record<string, string> = {
  '': 'Oricând', dimineata: 'Dimineața (9–12)', 'dupa-amiaza': 'După-amiaza (12–17)', seara: 'Seara (17–20)',
};
export const fieldLabels: Record<string, string> = {
  status: 'Status', assigned_to: 'Responsabil', notes: 'Notițe', role: 'Rol', active: 'Activ', full_name: 'Nume',
};

const dt = new Intl.DateTimeFormat('ro-RO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Bucharest' });
export const formatWhen = (iso: string) => dt.format(new Date(iso));

/** Mesajele de eroare ale Supabase, pe înțelesul echipei. */
export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(msg)) return 'E-mail sau parolă greșite.';
  if (/Email not confirmed/i.test(msg)) return 'Adresa de e-mail nu a fost confirmată încă.';
  if (/rate limit|too many/i.test(msg)) return 'Prea multe încercări. Așteaptă câteva minute.';
  if (/Password should be|weak/i.test(msg)) return 'Parola e prea slabă: folosește cel puțin 10 caractere, cu litere și cifre.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Nu există conexiune la baza de date. Verifică internetul și încearcă din nou.';
  if (/permission denied|row-level security/i.test(msg)) return 'Nu ai drepturi pentru această acțiune.';
  if (/violates foreign key constraint .*bookings_client_id/i.test(msg)) return 'Clientul are dosare: șterge mai întâi dosarele lui.';
  if (/violates check constraint/i.test(msg)) return 'Unele câmpuri nu respectă regulile (lungime, format sau valori permise). Verifică datele.';
  return 'A apărut o eroare: ' + msg;
}

export async function loadMe(db: SupabaseClient, userId: string): Promise<Staff | null> {
  const { data, error } = await db.from('staff').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as Staff | null;
}

export async function loadStaff(db: SupabaseClient): Promise<Staff[]> {
  const { data, error } = await db.from('staff').select('*').order('created_at');
  if (error) throw error;
  return data as Staff[];
}

export async function loadCandidates(db: SupabaseClient): Promise<Candidate[]> {
  const { data, error } = await db.rpc('staff_candidates');
  if (error) throw error;
  return data as Candidate[];
}

export async function loadRequests(db: SupabaseClient): Promise<ClientRequest[]> {
  const { data, error } = await db.from('requests').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  return data as ClientRequest[];
}

export async function loadHistory(db: SupabaseClient, table: string, rowId: string): Promise<AuditEntry[]> {
  const { data, error } = await db.from('audit_log').select('id, at, actor, action, changes')
    .eq('table_name', table).eq('row_id', rowId).order('at', { ascending: false });
  if (error) throw error;
  return data as AuditEntry[];
}

/** Link WhatsApp spre clientul care a lăsat telefonul (numai cifre, format internațional). */
export function clientWhatsApp(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 ? `https://wa.me/${digits}` : null;
}
