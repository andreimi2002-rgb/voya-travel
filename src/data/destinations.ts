/**
 * Destinații de inspirație. Nu sunt oferte și nu indică disponibilitate, prețuri sau parteneriate.
 */
export type Destination = {
  country: string;
  description: string;
  highlights: readonly string[];
  tone: 'aegean' | 'terracotta' | 'sand' | 'olive' | 'sea' | 'dusk';
};

export const destinations: readonly Destination[] = [
  { country: 'Grecia', description: 'Insule, sate albe și ape limpezi.', highlights: ['Sejur', 'Circuit'], tone: 'aegean' },
  { country: 'Turcia', description: 'Riviera, bazarurile Istanbulului și Capadocia.', highlights: ['Sejur', 'City break'], tone: 'terracotta' },
  { country: 'Egipt', description: 'Marea Roșie și istoria de pe malurile Nilului.', highlights: ['Sejur', 'Croazieră'], tone: 'sand' },
  { country: 'Italia', description: 'Artă, gastronomie și coaste spectaculoase.', highlights: ['City break', 'Circuit'], tone: 'olive' },
  { country: 'Spania', description: 'Insule însorite și orașe pline de viață.', highlights: ['Sejur', 'City break'], tone: 'sea' },
  { country: 'Emiratele Arabe Unite', description: 'Între deșert, mare și arhitectură modernă.', highlights: ['Exotic', 'City break'], tone: 'dusk' },
];
