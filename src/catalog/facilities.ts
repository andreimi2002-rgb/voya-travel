/**
 * Dicționarul de facilități ale hotelurilor. Furnizorii trimit facilitățile ca text liber, în română sau engleză
 * („Outdoor pool”, „piscină exterioară”, „Free WiFi”); la import le aducem la coduri comune, cu etichete în română.
 * Un text necunoscut nu se afișează: se raportează la verificarea catalogului, ca să fie adăugat aici.
 */
import { foldText } from './normalize.ts';

export type FacilityGroup = 'plaja-piscine' | 'wellness' | 'masa' | 'familie' | 'camere' | 'servicii';

export const facilityGroups: readonly { id: FacilityGroup; label: string }[] = [
  { id: 'plaja-piscine', label: 'Plajă, piscine și pârtie' },
  { id: 'wellness', label: 'Spa și sport' },
  { id: 'masa', label: 'Restaurante și baruri' },
  { id: 'familie', label: 'Copii și familie' },
  { id: 'camere', label: 'Camere' },
  { id: 'servicii', label: 'Servicii' },
];

type FacilityDef = { label: string; group: FacilityGroup; synonyms: string[] };

export const facilities = {
  'plaja-proprie': { label: 'Plajă proprie', group: 'plaja-piscine', synonyms: ['private beach', 'plaja privata', 'plaja proprie', 'own beach'] },
  'langa-plaja': { label: 'Aproape de plajă', group: 'plaja-piscine', synonyms: ['beachfront', 'near the beach', 'near beach', 'on the beach', 'aproape de plaja', 'la plaja', 'pe plaja', 'prima linie'] },
  'piscina-exterioara': { label: 'Piscină exterioară', group: 'plaja-piscine', synonyms: ['outdoor pool', 'outdoor swimming pool', 'seasonal outdoor pool', 'piscina exterioara', 'piscina in aer liber'] },
  'piscina-interioara': { label: 'Piscină interioară', group: 'plaja-piscine', synonyms: ['indoor pool', 'indoor swimming pool', 'piscina interioara', 'piscina acoperita'] },
  'parc-acvatic': { label: 'Parc acvatic / tobogane', group: 'plaja-piscine', synonyms: ['water park', 'aquapark', 'aqua park', 'water slides', 'parc acvatic', 'tobogane'] },
  'langa-partie': { label: 'Aproape de pârtie', group: 'plaja-piscine', synonyms: ['near ski slopes', 'ski in ski out', 'ski slope', 'aproape de partie', 'langa partie', 'telecabina'] },
  spa: { label: 'Centru spa', group: 'wellness', synonyms: ['spa', 'spa centre', 'spa center', 'wellness', 'centru spa'] },
  sauna: { label: 'Saună', group: 'wellness', synonyms: ['sauna', 'steam room', 'baie de aburi'] },
  'baie-turceasca': { label: 'Baie turcească', group: 'wellness', synonyms: ['turkish bath', 'hammam', 'baie turceasca'] },
  jacuzzi: { label: 'Jacuzzi', group: 'wellness', synonyms: ['jacuzzi', 'hot tub', 'ciubar'] },
  masaj: { label: 'Masaj', group: 'wellness', synonyms: ['massage', 'masaj', 'masaje'] },
  fitness: { label: 'Sală de fitness', group: 'wellness', synonyms: ['fitness', 'gym', 'fitness centre', 'fitness center', 'sala de fitness'] },
  'tratamente-balneare': { label: 'Tratamente balneare', group: 'wellness', synonyms: ['balneo', 'tratament balnear', 'tratamente balneare', 'thermal water', 'apa termala'] },
  restaurant: { label: 'Restaurant', group: 'masa', synonyms: ['restaurant', 'restaurants', 'restaurante'] },
  bar: { label: 'Bar', group: 'masa', synonyms: ['bar', 'bars', 'cocktail bar', 'baruri', 'lobby bar'] },
  terasa: { label: 'Terasă', group: 'masa', synonyms: ['terrace', 'terasa', 'rooftop terrace'] },
  'club-copii': { label: 'Club pentru copii', group: 'familie', synonyms: ['kids club', 'mini club', 'miniclub', 'club copii', 'club pentru copii'] },
  'loc-joaca': { label: 'Loc de joacă', group: 'familie', synonyms: ['playground', 'children s playground', 'kids playground', 'loc de joaca'] },
  'adulti-exclusiv': { label: 'Numai pentru adulți', group: 'familie', synonyms: ['adults only', 'adult only', 'doar adulti', 'numai adulti', 'numai pentru adulti'] },
  'aer-conditionat': { label: 'Aer condiționat', group: 'camere', synonyms: ['air conditioning', 'air conditioned', 'aer conditionat', 'ac'] },
  wifi: { label: 'Wi-Fi', group: 'camere', synonyms: ['wifi', 'wi fi', 'free wifi', 'free wi fi', 'internet wireless', 'wireless'] },
  parcare: { label: 'Parcare', group: 'servicii', synonyms: ['parking', 'free parking', 'private parking', 'parcare', 'parcare gratuita'] },
  'receptie-non-stop': { label: 'Recepție non-stop', group: 'servicii', synonyms: ['24 hour front desk', '24 hour reception', 'receptie non stop', 'receptie 24 24'] },
  lift: { label: 'Lift', group: 'servicii', synonyms: ['lift', 'elevator'] },
  'sali-conferinta': { label: 'Săli de conferință', group: 'servicii', synonyms: ['meeting room', 'meeting rooms', 'conference room', 'conference rooms', 'sala de conferinta', 'sali de conferinta'] },
  coworking: { label: 'Spațiu de coworking', group: 'servicii', synonyms: ['coworking', 'co working', 'coworking space'] },
  'transfer-aeroport': { label: 'Transfer de la aeroport (la cerere)', group: 'servicii', synonyms: ['airport shuttle', 'airport transfer', 'transfer aeroport'] },
} satisfies Record<string, FacilityDef>;

export type FacilityCode = keyof typeof facilities;
const defs: Record<string, FacilityDef> = facilities;

const synonymIndex = new Map<string, FacilityCode>();
for (const [code, def] of Object.entries(defs) as [FacilityCode, FacilityDef][]) {
  synonymIndex.set(foldText(code), code);
  synonymIndex.set(foldText(def.label), code);
  def.synonyms.forEach(s => synonymIndex.set(foldText(s), code));
}

export const isFacilityCode = (s: string): s is FacilityCode => s in defs;

/** „Free WiFi” → „wifi”; null dacă textul nu e recunoscut. */
export function normalizeFacility(raw: string): FacilityCode | null {
  return synonymIndex.get(foldText(raw)) ?? null;
}

export const facilityLabel = (code: string) => defs[code]?.label ?? code;

/** Facilitățile grupate pentru afișare, în ordinea grupurilor și a dicționarului. */
export function groupFacilities(codes: readonly string[]): { id: FacilityGroup; label: string; items: string[] }[] {
  const known = Object.keys(defs).filter(c => codes.includes(c));
  return facilityGroups
    .map(g => ({ ...g, items: known.filter(c => defs[c].group === g.id).map(c => defs[c].label) }))
    .filter(g => g.items.length > 0);
}
