/**
 * Modelul criteriilor de vacanță (configuratorul) și regulile de validare.
 *
 * Logica este pură și nu depinde de React, pentru a putea fi refolosită ulterior
 * de catalogul de pachete, de Offer Studio și de integrarea cu tour-operatorii.
 * În 0.1.0 criteriile rămân exclusiv în browser: nu se transmit și nu se salvează.
 */
import { categories, categoryIds } from '../data/categories.ts';
import type { CategoryId } from '../data/categories.ts';
import {
  departureCities, flexibilityOptions, hotelCategoryOptions, labelOf, limits, mealPlanOptions, transportOptions,
} from '../data/planner-options.ts';
import type { DateFlexibility, HotelCategory, MealPlan, Transport } from '../data/planner-options.ts';
import { addDays, daysBetween, formatDateRo, parseIsoDate } from '../lib/dates.ts';
import { formatLei, plural } from '../lib/format.ts';

export type VacationType = CategoryId | 'oricare';

export type TripRequest = {
  vacationType: VacationType;
  country: string;
  destination: string;
  departureCity: string;
  startDate: string;
  endDate: string;
  flexibility: DateFlexibility;
  adults: number;
  /** Vârsta fiecărui copil la data întoarcerii; null = neselectată. */
  childrenAges: (number | null)[];
  nights: number;
  /** Buget total în lei; null = necompletat. */
  budget: number | null;
  transport: Transport;
  mealPlan: MealPlan;
  hotelCategory: HotelCategory;
};

export type TripField =
  | 'vacationType' | 'country' | 'destination' | 'departureCity' | 'startDate' | 'endDate' | 'flexibility'
  | 'adults' | 'children' | 'nights' | 'budget' | 'transport' | 'mealPlan' | 'hotelCategory';

export type TripErrors = Partial<Record<TripField, string>>;

export const initialTripRequest: TripRequest = {
  vacationType: 'oricare',
  country: '',
  destination: '',
  departureCity: 'București',
  startDate: '',
  endDate: '',
  flexibility: 'flexibil',
  adults: 2,
  childrenAges: [],
  nights: 7,
  budget: null,
  transport: 'indiferent',
  mealPlan: 'indiferent',
  hotelCategory: 'indiferent',
};

/** Ordinea câmpurilor în formular — folosită pentru sumarul erorilor și focus. */
export const fieldOrder: readonly TripField[] = [
  'vacationType', 'country', 'destination', 'startDate', 'endDate', 'flexibility', 'nights',
  'adults', 'children', 'departureCity', 'transport', 'mealPlan', 'hotelCategory', 'budget',
];

const flexMargin: Record<DateFlexibility, number> = { exacte: 0, 'plus-minus-3': 3, 'plus-minus-7': 7, flexibil: 0 };

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);
const isIntInRange = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
// Caractere de control (U+0000–U+001F, U+007F) nu sunt acceptate în câmpurile text.
const hasControlChars = (s: string) => [...s].some(ch => { const c = ch.charCodeAt(0); return c < 32 || c === 127; });

/**
 * Validează criteriile. `today` este data curentă (ISO), primită ca parametru pentru teste deterministe.
 * Returnează un obiect gol când cererea este validă.
 */
export function validateTripRequest(r: TripRequest, today: string): TripErrors {
  const e: TripErrors = {};

  if (r.vacationType !== 'oricare' && !isOneOf(categoryIds, r.vacationType)) e.vacationType = 'Alege un tip de vacanță din listă.';

  const country = r.country.trim();
  if (country.length > limits.textLength.country || hasControlChars(country)) e.country = `Țara poate avea cel mult ${limits.textLength.country} de caractere.`;
  const destination = r.destination.trim();
  if (destination.length > limits.textLength.destination || hasControlChars(destination)) e.destination = `Destinația poate avea cel mult ${limits.textLength.destination} de caractere.`;

  if (!isOneOf(departureCities, r.departureCity)) e.departureCity = 'Alege orașul de plecare.';
  if (!isOneOf(flexibilityOptions.map(o => o.value), r.flexibility)) e.flexibility = 'Alege flexibilitatea datelor.';
  if (!isOneOf(transportOptions.map(o => o.value), r.transport)) e.transport = 'Alege transportul preferat.';
  if (!isOneOf(mealPlanOptions.map(o => o.value), r.mealPlan)) e.mealPlan = 'Alege regimul de masă.';
  if (!isOneOf(hotelCategoryOptions.map(o => o.value), r.hotelCategory)) e.hotelCategory = 'Alege categoria hotelului.';

  // Durata
  const nightsOk = isIntInRange(r.nights, limits.nights.min, limits.nights.max);
  if (!nightsOk) e.nights = `Durata trebuie să fie între ${limits.nights.min} și ${limits.nights.max} de nopți.`;

  // Perioada
  const start = r.startDate ? parseIsoDate(r.startDate) : null;
  const latestStart = addDays(today, limits.maxDaysAhead);
  if (!r.startDate) {
    if (r.flexibility !== 'flexibil' && !e.flexibility) e.startDate = 'Alege data plecării sau marchează perioada ca fiind complet flexibilă.';
  } else if (start === null) {
    e.startDate = 'Data plecării nu este validă.';
  } else if (r.startDate < today) {
    e.startDate = 'Data plecării nu poate fi în trecut.';
  } else if (r.startDate > latestStart) {
    e.startDate = `Data plecării poate fi cel mult până la ${formatDateRo(latestStart)}.`;
  }

  if (r.endDate) {
    if (parseIsoDate(r.endDate) === null) e.endDate = 'Data întoarcerii nu este validă.';
    else if (!r.startDate) e.endDate = 'Alege mai întâi data plecării.';
    else if (start !== null && r.endDate <= r.startDate) e.endDate = 'Data întoarcerii trebuie să fie după data plecării.';
  }

  if (!e.startDate && !e.endDate && nightsOk && r.startDate && r.endDate) {
    const span = daysBetween(r.startDate, r.endDate) ?? 0;
    if (r.flexibility === 'exacte' && r.nights !== span) {
      e.nights = `Pentru date exacte, durata trebuie să corespundă perioadei alese: ${plural(span, 'noapte', 'nopți')}.`;
    } else if (r.nights > span + 2 * flexMargin[r.flexibility]) {
      e.nights = `Durata depășește perioada aleasă (${plural(span, 'noapte', 'nopți')}${flexMargin[r.flexibility] ? ', inclusiv flexibilitatea' : ''}).`;
    }
  }

  // Călători
  if (!isIntInRange(r.adults, limits.adults.min, limits.adults.max)) {
    e.adults = `Numărul de adulți trebuie să fie între ${limits.adults.min} și ${limits.adults.max}.`;
  }
  const children = r.childrenAges.length;
  if (children > limits.children.max) {
    e.children = `Poți adăuga cel mult ${limits.children.max} copii.`;
  } else if (r.childrenAges.some(age => age === null || !isIntInRange(age, limits.childAge.min, limits.childAge.max))) {
    e.children = 'Alege vârsta fiecărui copil.';
  }
  if (!e.adults && !e.children && r.adults + children > limits.travelers.max) {
    e.children = `Configuratorul acceptă cel mult ${limits.travelers.max} călători. Pentru grupuri mai mari, consultanța personalizată va fi disponibilă în curând.`;
  }

  // Buget
  if (r.budget === null) e.budget = 'Introdu bugetul total, în lei.';
  else if (!Number.isFinite(r.budget) || r.budget < limits.budget.min || r.budget > limits.budget.max) {
    e.budget = `Bugetul trebuie să fie între ${formatLei(limits.budget.min)} și ${formatLei(limits.budget.max)}.`;
  }

  return e;
}

export const hasErrors = (errors: TripErrors) => Object.keys(errors).length > 0;

/** Curăță valorile text înainte de afișare. */
export function normalizeTripRequest(r: TripRequest): TripRequest {
  const clean = (s: string) => s.trim().replace(/\s+/g, ' ');
  return { ...r, country: clean(r.country), destination: clean(r.destination), budget: r.budget === null ? null : Math.round(r.budget) };
}

export type SummaryItem = { label: string; value: string };

const vacationTypeLabel = (t: VacationType) => (t === 'oricare' ? 'Orice tip de vacanță' : categories.find(c => c.id === t)?.label ?? t);

function describePeriod(r: TripRequest): string {
  if (!r.startDate) return 'Perioadă complet flexibilă';
  const flex = r.flexibility === 'exacte' ? '' : ` (${labelOf(flexibilityOptions, r.flexibility).toLowerCase()})`;
  if (!r.endDate) return `Plecare: ${formatDateRo(r.startDate)}${flex}`;
  return `${formatDateRo(r.startDate)} – ${formatDateRo(r.endDate)}${flex}`;
}

function describeTravelers(r: TripRequest): string {
  const adults = plural(r.adults, 'adult', 'adulți');
  if (!r.childrenAges.length) return adults;
  const ages = r.childrenAges.map(a => (a === 0 ? 'sub 1 an' : plural(a ?? 0, 'an', 'ani'))).join(', ');
  return `${adults}, ${plural(r.childrenAges.length, 'copil', 'copii')} (${ages})`;
}

/** Rezumatul afișat local după validare. Nu conține prețuri sau disponibilitate. */
export function summarizeTripRequest(input: TripRequest): SummaryItem[] {
  const r = normalizeTripRequest(input);
  const travelers = r.adults + r.childrenAges.length;
  const place = [r.destination, r.country].filter(Boolean).join(', ') || 'Destinație flexibilă';
  const budget = r.budget ?? 0;
  return [
    { label: 'Tipul vacanței', value: vacationTypeLabel(r.vacationType) },
    { label: 'Destinația', value: place },
    { label: 'Plecare din', value: r.departureCity },
    { label: 'Perioada', value: describePeriod(r) },
    { label: 'Durata', value: plural(r.nights, 'noapte', 'nopți') },
    { label: 'Călători', value: describeTravelers(r) },
    { label: 'Buget total', value: `${formatLei(budget)} (aprox. ${formatLei(budget / travelers)} / persoană)` },
    { label: 'Transport', value: labelOf(transportOptions, r.transport) },
    { label: 'Regim de masă', value: labelOf(mealPlanOptions, r.mealPlan) },
    { label: 'Categoria hotelului', value: labelOf(hotelCategoryOptions, r.hotelCategory) },
  ];
}
