/**
 * Cererea scrisă de vizitator în fereastra „Contact”, transformată în mesaj WhatsApp (link „click to chat”).
 * Fără server și fără stocare: mesajul se deschide în aplicația vizitatorului, care decide dacă îl trimite.
 */
export const contactTimes = [
  { id: '', label: 'Oricând' },
  { id: 'dimineata', label: 'Dimineața (9–12)' },
  { id: 'dupa-amiaza', label: 'După-amiaza (12–17)' },
  { id: 'seara', label: 'Seara (17–20)' },
] as const;

export type ContactRequest = { message: string; name?: string; when?: string; page?: string };

export const MESSAGE_MAX = 1000;

/** Eroarea de afișat sau null dacă cererea e validă. */
export function validateContactRequest(r: ContactRequest): string | null {
  const text = r.message.trim();
  if (text.length < 10) return 'Scrie-ne câteva cuvinte despre vacanța pe care o vrei (cel puțin 10 caractere).';
  if (text.length > MESSAGE_MAX) return `Mesajul poate avea cel mult ${MESSAGE_MAX} de caractere.`;
  if ((r.name ?? '').trim().length > 80) return 'Numele poate avea cel mult 80 de caractere.';
  return null;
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
