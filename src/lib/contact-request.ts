/**
 * Cererea scrisă de vizitator în fereastra „Contact”.
 * Din 0.3.0 se salvează în baza de date (tabelul `requests`, vezi supabase/migrations/), iar echipa o vede în /admin/.
 * Când numărul de WhatsApp al agenției e configurat, vizitatorul o poate trimite și pe WhatsApp.
 * Limitele de aici sunt aceleași cu cele din baza de date.
 */
export const contactTimes = [
  { id: '', label: 'Oricând' },
  { id: 'dimineata', label: 'Dimineața (9–12)' },
  { id: 'dupa-amiaza', label: 'După-amiaza (12–17)' },
  { id: 'seara', label: 'Seara (17–20)' },
] as const;

/** Versiunea textului de acord afișat în formular; se salvează cu fiecare cerere. Se schimbă când se schimbă textul. */
export const CONSENT_VERSION = '2026-12-16-preview';

export type ContactRequest = { message: string; name?: string; phone?: string; when?: string; page?: string; consent?: boolean };

export const MESSAGE_MAX = 1000;

/** Telefonul în forma salvată: cifre, cu „+” opțional în față; numerele românești 07… devin +407…. */
export function normalizePhone(raw: string | undefined): string | null {
  let p = (raw ?? '').replace(/[\s().-]/g, '');
  if (/^07\d{8}$/.test(p)) p = '+4' + p;
  if (p.startsWith('00')) p = '+' + p.slice(2);
  return /^\+?\d{9,15}$/.test(p) ? p : null;
}

export type ContactErrors = Partial<Record<'message' | 'name' | 'phone' | 'consent', string>>;

/** Erorile pe câmpuri (gol = cererea e validă). `requirePhone`/`requireConsent` se aplică la salvarea în baza de date. */
export function validateContactRequest(r: ContactRequest, opts: { requirePhone?: boolean; requireConsent?: boolean } = {}): ContactErrors {
  const errors: ContactErrors = {};
  const text = r.message.trim();
  if (text.length < 10) errors.message = 'Scrie-ne câteva cuvinte despre vacanța pe care o vrei (cel puțin 10 caractere).';
  else if (text.length > MESSAGE_MAX) errors.message = `Mesajul poate avea cel mult ${MESSAGE_MAX} de caractere.`;
  if ((r.name ?? '').trim().length > 80) errors.name = 'Numele poate avea cel mult 80 de caractere.';
  if (opts.requirePhone && !normalizePhone(r.phone)) errors.phone = 'Scrie un număr de telefon valid, de exemplu 0712 345 678.';
  if (opts.requireConsent && !r.consent) errors.consent = 'Avem nevoie de acordul tău ca să te putem contacta.';
  return errors;
}

/** Rândul pentru tabelul `requests` (numai coloanele pe care vizitatorul are voie să le scrie). */
export function toRequestRow(r: ContactRequest) {
  return {
    message: r.message.trim(),
    name: (r.name ?? '').trim(),
    phone: normalizePhone(r.phone) ?? '',
    contact_time: r.when ?? '',
    source_page: (r.page ?? '').slice(0, 300),
    consent_version: CONSENT_VERSION,
  };
}

export function buildContactMessage(r: ContactRequest): string {
  const when = contactTimes.find(t => t.id === (r.when ?? ''))?.label ?? 'Oricând';
  const lines = ['Bună ziua! Aș vrea o ofertă de la VOYA Travel.', '', r.message.trim(), ''];
  if (r.name?.trim()) lines.push(`Nume: ${r.name.trim()}`);
  lines.push(`Mă puteți contacta: ${when.toLowerCase()}`);
  if (r.page) lines.push(`Trimis de pe: ${r.page}`);
  return lines.join('\n');
}

/** Numărul în format internațional, numai cifre (8–15), sau null dacă nu e valid. */
export function normalizeWhatsAppNumber(n: string | null | undefined): string | null {
  const digits = (n ?? '').replace(/[\s()+.-]/g, '');
  return /^\d{8,15}$/.test(digits) && !digits.startsWith('0') ? digits : null;
}

export function whatsappHref(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
