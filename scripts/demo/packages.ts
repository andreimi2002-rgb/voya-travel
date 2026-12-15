/**
 * Definițiile celor 40 de pachete demonstrative (0.2.1):
 * 10 sejururi charter · 10 circuite · 10 city break-uri · 10 cazări individuale (RO, BG, GR).
 *
 * Destinațiile și hotelurile sunt reale (informații publice: nume, localitate, categorie, facilități generale).
 * Prețurile, plecările și disponibilitatea sunt DATE DE TEST, nu oferte ale hotelurilor sau ale tour-operatorilor.
 * Prețurile de bază sunt calibrate pe ofertele publice ale agențiilor din România (docs/MARKET_RESEARCH.md, 15.12.2026).
 * Catalogul se șterge când intră pachetele reale de la furnizorii cu contract.
 */
import type { CategoryId } from '../../src/data/categories.ts';
import type { Currency, ProductMealPlan, ProductTransport } from '../../src/catalog/model.ts';

export type DemoGroup = 'charter' | 'circuit' | 'city-break' | 'cazare';

export type DemoHotel = { name: string; stars: number; area?: string; facilities: string[] };

export type DemoPackage = {
  id: string;
  supplier: 'demo-to-a' | 'demo-to-b';
  group: DemoGroup;
  productType: CategoryId;
  title: string;
  destinationIds: string[];
  nights: number;
  transport: ProductTransport;
  mealPlan: ProductMealPlan;
  hotel?: DemoHotel;
  departureCities: string[];
  /** Preț de bază de test, per persoană în cameră dublă. */
  basePrice: number;
  currency: Currency;
  /** Prima plecare (AAAA-LL-ZZ) și intervalul dintre plecări, în zile. */
  firstDeparture: string;
  everyDays: number;
  inclusions: string[];
  exclusions: string[];
};

const charterIn = (n: number) => ['Zbor charter dus-întors', 'Transfer aeroport – hotel – aeroport', `Cazare ${n} nopți`, 'Masă conform regimului', 'Taxe de aeroport'];
const charterEx = ['Asigurare de călătorie', 'Taxa locală de stațiune (dacă se aplică)', 'Excursii opționale'];
const circuitIn = (n: number) => ['Zbor dus-întors', `Cazare ${n} nopți în hoteluri de 3–4★`, 'Transport pe traseu', 'Ghid însoțitor vorbitor de limba română', 'Masă conform regimului'];
const circuitEx = ['Intrări la obiectivele turistice', 'Asigurare de călătorie', 'Excursii opționale', 'Bacșișuri'];
const cityIn = (n: number) => ['Zbor dus-întors', `Cazare ${n} nopți`, 'Masă conform regimului'];
const cityEx = ['Transfer aeroport – hotel', 'Taxa de oraș, plătibilă la hotel', 'Asigurare de călătorie'];
const stayIn = (n: number) => [`Cazare ${n} nopți`, 'Masă conform regimului'];
const stayEx = ['Transport', 'Taxa de stațiune, plătibilă la recepție', 'Asigurare de călătorie'];

const charter = (id: string, dest: string, title: string, hotel: DemoHotel, meal: ProductMealPlan, base: number, cities: string[], first: string): DemoPackage => ({
  id, supplier: 'demo-to-a', group: 'charter', productType: 'sejur', title, destinationIds: [dest], nights: 7, transport: 'avion', mealPlan: meal,
  hotel, departureCities: cities, basePrice: base, currency: 'EUR', firstDeparture: first, everyDays: 14, inclusions: charterIn(7), exclusions: charterEx,
});

const circuit = (id: string, dests: string[], title: string, nights: number, transport: ProductTransport, meal: ProductMealPlan, base: number, first: string): DemoPackage => ({
  id, supplier: 'demo-to-a', group: 'circuit', productType: 'circuit', title, destinationIds: dests, nights, transport, mealPlan: meal,
  departureCities: ['București'], basePrice: base, currency: 'EUR', firstDeparture: first, everyDays: 28,
  inclusions: transport === 'autocar' ? ['Transport cu autocarul din România', ...circuitIn(nights).slice(1)] : circuitIn(nights), exclusions: circuitEx,
});

const city = (id: string, dest: string, title: string, hotel: DemoHotel, meal: ProductMealPlan, nights: number, base: number, cities: string[], first: string): DemoPackage => ({
  id, supplier: 'demo-to-b', group: 'city-break', productType: 'city-break', title, destinationIds: [dest], nights, transport: 'avion', mealPlan: meal,
  hotel, departureCities: cities, basePrice: base, currency: 'EUR', firstDeparture: first, everyDays: 21, inclusions: cityIn(nights), exclusions: cityEx,
});

const stay = (id: string, dest: string, type: CategoryId, title: string, hotel: DemoHotel, meal: ProductMealPlan, nights: number, base: number, currency: Currency, first: string): DemoPackage => ({
  id, supplier: 'demo-to-b', group: 'cazare', productType: type, title, destinationIds: [dest], nights, transport: 'fara-transport', mealPlan: meal,
  hotel, departureCities: [], basePrice: base, currency, firstDeparture: first, everyDays: 7, inclusions: stayIn(nights), exclusions: stayEx,
});

const h = (name: string, stars: number, ...facilities: string[]): DemoHotel => ({ name, stars, facilities });
/** Hotel cu zona / stațiunea precizată separat de facilități. */
const ha = (name: string, stars: number, area: string, ...facilities: string[]): DemoHotel => ({ name, stars, area, facilities });

export const demoPackages: DemoPackage[] = [
  // ── 10 sejururi charter ───────────────────────────────────────────────
  charter('demo-ch-creta', 'creta', 'Sejur charter în Creta', ha('Aldemar Knossos Royal', 5, 'Hersonissos', 'Pe plajă', 'Piscine', 'Spa', 'Club pentru copii'), 'all-inclusive', 999, ['București', 'Cluj-Napoca'], '2027-06-05'),
  charter('demo-ch-rodos', 'rodos', 'Sejur charter în Rodos', ha('Rodos Palace', 5, 'Ixia', 'Piscine', 'Spa', 'Aproape de plajă'), 'all-inclusive', 899, ['București', 'Iași'], '2027-06-12'),
  charter('demo-ch-corfu', 'corfu', 'Sejur charter în Corfu', ha('Ikos Dassia', 5, 'Dassia', 'Pe plajă', 'Piscine', 'Spa', 'Club pentru copii'), 'all-inclusive', 1890, ['București', 'Timișoara'], '2027-06-19'),
  charter('demo-ch-zakynthos', 'zakynthos', 'Sejur charter în Zakynthos', ha('Zante Park Resort & Spa', 5, 'Laganas', 'Piscină exterioară', 'Spa', 'Centru de fitness'), 'demipensiune', 699, ['București'], '2027-06-26'),
  charter('demo-ch-antalya', 'antalya', 'Sejur charter în Antalya', ha('Rixos Premium Belek', 5, 'Belek', 'Plajă privată', 'Aquapark', 'Spa și hammam', 'Miniclub'), 'ultra-all-inclusive', 1390, ['București', 'Cluj-Napoca', 'Iași'], '2027-05-29'),
  charter('demo-ch-bodrum', 'bodrum', 'Sejur charter în Bodrum', ha('Rixos Premium Bodrum', 5, 'Torba', 'Plajă proprie', 'Piscine', 'Spa'), 'ultra-all-inclusive', 1290, ['București'], '2027-06-05'),
  charter('demo-ch-hurghada', 'hurghada', 'Sejur charter în Hurghada', ha('Steigenberger Al Dau Beach Hotel', 5, 'Hurghada', 'Pe plajă', 'Piscine', 'Spa'), 'all-inclusive', 749, ['București', 'Cluj-Napoca'], '2027-03-20'),
  charter('demo-ch-sharm', 'sharm-el-sheikh', 'Sejur charter în Sharm el-Sheikh', ha('Savoy Sharm El Sheikh', 5, 'Soho Square', 'Plajă cu ponton', 'Piscine', 'Spa'), 'all-inclusive', 849, ['București'], '2027-04-03'),
  charter('demo-ch-mallorca', 'mallorca', 'Sejur charter în Mallorca', ha('Hipotels Mediterráneo', 4, 'Sa Coma', 'Doar adulți', 'Aproape de plajă', 'Piscină'), 'demipensiune', 879, ['București'], '2027-06-12'),
  charter('demo-ch-tenerife', 'tenerife', 'Sejur charter în Tenerife', ha('Hard Rock Hotel Tenerife', 5, 'Costa Adeje', 'Piscine', 'Vedere spre ocean', 'Spa'), 'mic-dejun', 1190, ['București'], '2027-02-13'),

  // ── 10 circuite ──────────────────────────────────────────────────────
  circuit('demo-ci-italia', ['roma', 'florenta', 'venetia'], 'Circuit Italia clasică: Roma, Florența, Veneția', 7, 'avion', 'mic-dejun', 849, '2027-04-10'),
  circuit('demo-ci-andaluzia', ['sevilla', 'granada'], 'Circuit Andaluzia: Sevilla și Granada', 7, 'avion', 'mic-dejun', 949, '2027-04-17'),
  circuit('demo-ci-grecia', ['atena', 'meteora'], 'Circuit Grecia antică: Atena și Meteora', 6, 'avion', 'demipensiune', 829, '2027-05-08'),
  circuit('demo-ci-turcia', ['istanbul', 'capadocia'], 'Circuit Turcia: Istanbul și Capadocia', 7, 'avion', 'demipensiune', 879, '2027-04-24'),
  circuit('demo-ci-portugalia', ['lisabona', 'porto'], 'Circuit Portugalia: Lisabona și Porto', 7, 'avion', 'mic-dejun', 989, '2027-05-15'),
  circuit('demo-ci-maroc', ['marrakech', 'fes'], 'Circuit Maroc: orașele imperiale', 8, 'avion', 'demipensiune', 1049, '2027-03-27'),
  circuit('demo-ci-balcani', ['dubrovnik', 'kotor'], 'Circuit Balcani: Dubrovnik și Golful Kotor', 8, 'autocar', 'demipensiune', 690, '2027-06-04'),
  circuit('demo-ci-loara', ['paris', 'valea-loarei'], 'Circuit Franța: Paris și castelele de pe Valea Loarei', 6, 'avion', 'mic-dejun', 1190, '2027-05-22'),
  circuit('demo-ci-iordania', ['petra', 'wadi-rum'], 'Circuit Iordania: Petra și deșertul Wadi Rum', 7, 'avion', 'demipensiune', 1190, '2027-03-13'),
  circuit('demo-ci-sicilia', ['palermo', 'taormina'], 'Circuit Sicilia: Palermo și Taormina', 7, 'avion', 'demipensiune', 1090, '2027-09-18'),

  // ── 10 city break-uri ────────────────────────────────────────────────
  city('demo-cb-paris', 'paris', 'City break la Paris', h('Novotel Paris Centre Tour Eiffel', 4, 'Lângă Sena', 'Aproape de metrou'), 'mic-dejun', 3, 619, ['București', 'Cluj-Napoca'], '2027-03-04'),
  city('demo-cb-roma', 'roma', 'City break la Roma', ha('Hotel Artemide', 4, 'Via Nazionale', 'Terasă pe acoperiș', 'Spa'), 'mic-dejun', 3, 549, ['București', 'Iași'], '2027-03-11'),
  city('demo-cb-barcelona', 'barcelona', 'City break la Barcelona', ha('Catalonia Plaça Catalunya', 4, 'Centru', 'Piscină exterioară', 'Grădină'), 'mic-dejun', 4, 589, ['București'], '2027-03-18'),
  city('demo-cb-viena', 'viena', 'City break la Viena', h('Hotel Kaiserhof Wien', 4, 'Aproape de Karlsplatz', 'Bar'), 'mic-dejun', 3, 449, ['București', 'Cluj-Napoca', 'Timișoara'], '2027-03-25'),
  city('demo-cb-praga', 'praga', 'City break la Praga', ha('Hotel Josef', 4, 'Orașul Vechi', 'Design'), 'mic-dejun', 3, 389, ['București'], '2027-04-01'),
  city('demo-cb-budapesta', 'budapesta', 'City break la Budapesta', h('Danubius Hotel Helia', 4, 'Pe malul Dunării', 'Spa termal'), 'mic-dejun', 2, 279, ['București', 'Cluj-Napoca'], '2027-04-08'),
  city('demo-cb-londra', 'londra', 'City break la Londra', h('Park Plaza Westminster Bridge London', 4, 'Lângă London Eye', 'Piscină interioară', 'Spa'), 'fara-masa', 3, 689, ['București', 'Iași'], '2027-04-15'),
  city('demo-cb-amsterdam', 'amsterdam', 'City break la Amsterdam', h('NH Amsterdam Centre', 4, 'Aproape de Leidseplein', 'Restaurant'), 'mic-dejun', 3, 629, ['București'], '2027-04-22'),
  city('demo-cb-lisabona', 'lisabona', 'City break la Lisabona', ha('Memmo Alfama', 4, 'Cartierul Alfama', 'Terasă cu vedere', 'Piscină'), 'mic-dejun', 4, 569, ['București'], '2027-04-29'),
  city('demo-cb-istanbul', 'istanbul', 'City break la Istanbul', ha('Hilton Istanbul Bosphorus', 5, 'Harbiye', 'Vedere spre Bosfor', 'Piscină', 'Spa'), 'mic-dejun', 3, 529, ['București', 'Cluj-Napoca'], '2027-05-06'),

  // ── 10 cazări individuale (România, Bulgaria, Grecia) ─────────────────
  stay('demo-cz-mamaia', 'mamaia', 'romania', 'Cazare la Mamaia', h('Hotel Iaki', 5, 'Pe plajă', 'Piscină', 'Spa'), 'mic-dejun', 5, 2490, 'RON', '2027-06-14'),
  stay('demo-cz-poiana', 'poiana-brasov', 'romania', 'Cazare la Poiana Brașov', h('Alpin Resort Hotel', 4, 'Aproape de pârtii', 'Spa', 'Piscină interioară'), 'demipensiune', 3, 1590, 'RON', '2027-01-15'),
  stay('demo-cz-sinaia', 'sinaia', 'romania', 'Cazare la Sinaia', h('Hotel International Sinaia', 4, 'Piscine interioare', 'Spa', 'Vedere spre munte'), 'mic-dejun', 3, 1090, 'RON', '2027-05-21'),
  stay('demo-cz-felix', 'baile-felix', 'romania', 'Cazare la Băile Felix', h('Hotel President', 4, 'Piscină exterioară', 'Tratamente balneare', 'Parcare'), 'pensiune-completa', 6, 2390, 'RON', '2027-04-11'),
  stay('demo-cz-nisipuri', 'nisipurile-de-aur', 'sejur', 'Cazare la Nisipurile de Aur', h('Admiral Hotel', 5, 'Pe plajă', 'Piscină', 'Spa'), 'all-inclusive', 5, 499, 'EUR', '2027-06-21'),
  stay('demo-cz-albena', 'albena', 'sejur', 'Cazare la Albena', h('Flamingo Grand Hotel & Spa', 5, 'Aproape de plajă', 'Piscine', 'Spa'), 'all-inclusive', 5, 489, 'EUR', '2027-06-28'),
  stay('demo-cz-bansko', 'bansko', 'sejur', 'Cazare la Bansko', h('Kempinski Hotel Grand Arena Bansko', 5, 'Lângă telegondolă', 'Spa', 'Piscină interioară'), 'demipensiune', 4, 649, 'EUR', '2027-01-22'),
  stay('demo-cz-thassos', 'thassos', 'sejur', 'Cazare în Thassos', ha('Royal Paradise Beach Resort & Spa', 5, 'Potos', 'Plajă privată', 'Spa'), 'demipensiune', 7, 789, 'EUR', '2027-06-12'),
  stay('demo-cz-halkidiki', 'halkidiki', 'sejur', 'Cazare în Halkidiki', ha('Porto Carras Meliton', 5, 'Neos Marmaras, Sithonia', 'Pe plajă', 'Piscină', 'Spa'), 'mic-dejun', 7, 869, 'EUR', '2027-06-19'),
  stay('demo-cz-paralia', 'paralia-katerini', 'sejur', 'Cazare în Paralia Katerini', h('Cosmopolitan Hotel', 4, 'La 200 m de plajă', 'Piscină exterioară', 'Restaurant'), 'mic-dejun', 7, 399, 'EUR', '2027-06-26'),
];
