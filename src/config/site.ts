/**
 * Configurația brandului și a site-ului.
 * Numele „VOYA Travel” este provizoriu; datele firmei se adaugă numai după înregistrare.
 */
export const site = {
  name: 'VOYA Travel',
  slogan: 'Vezi lumea. Altfel.',
  version: '0.2.5',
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
