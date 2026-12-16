/**
 * Configurația brandului și a site-ului.
 * Numele „VOYA Travel” este provizoriu; datele firmei se adaugă numai după înregistrare.
 */
export const site = {
  name: 'VOYA Travel',
  slogan: 'Vezi lumea. Altfel.',
  version: '0.3.0',
  stage: 'Preview privat',
  locale: 'ro-RO',
  currency: 'RON',
} as const;

export type NavItem = { href: string; label: string };

export const primaryNav: readonly NavItem[] = [
  { href: '/pachete/', label: 'Pachete' },
  { href: '/destinatii/', label: 'Destinații' },
  { href: '/hoteluri/', label: 'Hoteluri' },
  { href: '/#vacante', label: 'Vacanțe' },
  { href: '/#despre', label: 'Despre VOYA' },
  { href: '/#consultanta', label: 'Consultanță' },
];

/**
 * Datele de contact ale agenției. Rămân `null` până când proprietarul le confirmă (nu se inventează).
 * - `whatsapp`: numărul în format internațional, numai cifre (ex. `40` + numărul fără 0). Cererile din fereastra
 *   „Contact” se deschid în WhatsApp-ul vizitatorului, către acest număr; site-ul nu salvează și nu trimite nimic.
 * - `phone`: așa cum se afișează (ex. „+40 7xx xxx xxx”); `email`: adresa publică.
 * Cât timp `whatsapp` este `null`, fereastra arată doar mesajul compus (previzualizare), fără să-l trimită.
 */
export const contact: { whatsapp: string | null; phone: string | null; email: string | null } = {
  whatsapp: null,
  phone: null,
  email: null,
};
