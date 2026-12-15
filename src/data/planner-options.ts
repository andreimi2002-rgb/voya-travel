/**
 * Opțiunile configuratorului de vacanțe. Valorile (id) sunt stabile și vor fi
 * folosite ulterior pentru maparea către catalog și datele tour-operatorilor.
 */
export type Option<T extends string> = { value: T; label: string };

export const departureCities = [
  'București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Sibiu', 'Craiova', 'Oradea', 'Bacău',
  'Suceava', 'Târgu Mureș', 'Constanța', 'Brașov', 'Satu Mare', 'Baia Mare', 'Alt oraș',
] as const;

export type DepartureCity = (typeof departureCities)[number];

export const flexibilityOptions = [
  { value: 'exacte', label: 'Date exacte' },
  { value: 'plus-minus-3', label: '± 3 zile' },
  { value: 'plus-minus-7', label: '± 7 zile' },
  { value: 'flexibil', label: 'Complet flexibil' },
] as const satisfies readonly Option<string>[];

export type DateFlexibility = (typeof flexibilityOptions)[number]['value'];

export const transportOptions = [
  { value: 'indiferent', label: 'Indiferent' },
  { value: 'avion', label: 'Avion' },
  { value: 'autocar', label: 'Autocar' },
  { value: 'autoturism', label: 'Mașina proprie' },
  { value: 'tren', label: 'Tren' },
] as const satisfies readonly Option<string>[];

export type Transport = (typeof transportOptions)[number]['value'];

export const mealPlanOptions = [
  { value: 'indiferent', label: 'Indiferent' },
  { value: 'fara-masa', label: 'Fără masă' },
  { value: 'mic-dejun', label: 'Mic dejun' },
  { value: 'demipensiune', label: 'Demipensiune' },
  { value: 'pensiune-completa', label: 'Pensiune completă' },
  { value: 'all-inclusive', label: 'All inclusive' },
  { value: 'ultra-all-inclusive', label: 'Ultra all inclusive' },
] as const satisfies readonly Option<string>[];

export type MealPlan = (typeof mealPlanOptions)[number]['value'];

export const hotelCategoryOptions = [
  { value: 'indiferent', label: 'Indiferent' },
  { value: '3', label: 'Minimum 3 stele' },
  { value: '4', label: 'Minimum 4 stele' },
  { value: '5', label: '5 stele' },
] as const satisfies readonly Option<string>[];

export type HotelCategory = (typeof hotelCategoryOptions)[number]['value'];

/** Sugestii pentru câmpul „Țara”. Câmpul acceptă și alte valori. */
export const countrySuggestions = [
  'România', 'Grecia', 'Turcia', 'Bulgaria', 'Egipt', 'Italia', 'Spania', 'Portugalia', 'Franța',
  'Croația', 'Cipru', 'Malta', 'Muntenegru', 'Albania', 'Tunisia', 'Maroc', 'Emiratele Arabe Unite',
  'Thailanda', 'Maldive', 'Republica Dominicană', 'Mexic', 'Zanzibar (Tanzania)', 'Mauritius', 'Sri Lanka', 'Vietnam',
] as const;

export const limits = {
  adults: { min: 1, max: 9 },
  children: { min: 0, max: 6 },
  travelers: { max: 10 },
  childAge: { min: 0, max: 17 },
  nights: { min: 1, max: 45 },
  budget: { min: 100, max: 2_000_000 },
  textLength: { country: 60, destination: 80 },
  /** Cât de departe în viitor poate fi data plecării, în zile. */
  maxDaysAhead: 730,
} as const;

export function labelOf<T extends string>(options: readonly Option<T>[], value: T): string {
  return options.find(o => o.value === value)?.label ?? value;
}
