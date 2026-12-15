/**
 * Configurația brandului și a site-ului.
 * Numele „VOYA Travel” este provizoriu; datele firmei se adaugă numai după înregistrare.
 */
export const site = {
  name: 'VOYA Travel',
  slogan: 'Lumea te așteaptă.',
  version: '0.1.0',
  stage: 'Preview privat',
  locale: 'ro-RO',
  currency: 'RON',
} as const;

export type NavItem = { href: string; label: string };

export const primaryNav: readonly NavItem[] = [
  { href: '#vacante', label: 'Vacanțe' },
  { href: '#destinatii', label: 'Destinații' },
  { href: '#despre', label: 'Despre VOYA' },
  { href: '#consultanta', label: 'Consultanță' },
];
