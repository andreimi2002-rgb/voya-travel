/**
 * Catalogul demonstrativ 0.2.2 — oferte REALE observate pe 15.12.2026 la agenții și platforme din România
 * (research de piață; decizia proprietarului din 15.12.2026). Câte o plecare pe pachet.
 *
 * - Nu sunt oferte VOYA: VOYA nu are încă contracte cu tour-operatorii. Interfața le prezintă ca „observate la …”,
 *   cu link către sursă, iar „Rezervă” se oprește la un ecran informativ, fără date personale.
 * - Preluăm numai faptele ofertei (hotel, dată, masă, preț, servicii incluse), fără texte sau fotografii ale agențiilor.
 * - Datele sunt de tip 'demo': nu ajung niciodată în producție.
 * - Unde pagina sursei nu precizează un detaliu (stele, regim de masă), câmpul rămâne gol / „conform ofertei”.
 * - Pachetele pentru care nu am găsit o ofertă reală datată au fost scoase din catalog (decizia proprietarului).
 */
import type { CategoryId } from '../../src/data/categories.ts';
import type { Currency, ProductMealPlan, ProductTransport } from '../../src/catalog/model.ts';

export const OBSERVED_AT = '2026-12-15T12:00:00Z';
/** Ofertele înlocuite pentru că expiraseră (cerința proprietarului din 16.12.2026). */
export const OBSERVED_AT_RENEWAL = '2026-12-16T12:00:00Z';

/** Agențiile și platformele la care au fost observate ofertele. */
export const sellers = {
  'piata-coral-travel': 'Coral Travel',
  'piata-eximtur': 'Eximtur',
  'piata-montana-travel': 'Montana Travel',
  'piata-ecovoyage': 'Ecovoyage Tour (anunț pe Infoturism)',
  'piata-europa-travel': 'Europa Travel',
  'piata-ocazii-turistice': 'Ocazii Turistice',
  'piata-dolphin-travel': 'Dolphin Travel',
  'piata-travelminit': 'Travelminit',
  'piata-avraam-travel': 'Avraam Travel',
} as const;
export type SellerId = keyof typeof sellers;

export type DemoGroup = 'charter' | 'circuit' | 'city-break' | 'cazare';
export type DemoHotel = { name: string; stars?: number; area?: string };

export type DemoPackage = {
  id: string;
  seller: SellerId;
  url: string;
  group: DemoGroup;
  productType: CategoryId;
  title: string;
  destinationIds: string[];
  nights: number;
  transport: ProductTransport;
  mealPlan: ProductMealPlan;
  hotel?: DemoHotel;
  /** Pentru circuite: categoria cazării pe traseu, așa cum o descrie sursa. */
  accommodation?: string;
  departureDate: string;
  departureCity: string | null;
  price: number;
  currency: Currency;
  /** per-person = de persoană în cameră dublă; total = pentru 2 adulți (cameră / sejur). */
  basis: 'per-person' | 'total';
  fromPrice: boolean;
  inclusions: string[];
  exclusions: string[];
  notes: string[];
  /** Data observației, dacă diferă de OBSERVED_AT (oferte înlocuite ulterior). */
  observedAt?: string;
};

// ── Servicii comune, așa cum le descriu sursele ─────────────────────────────
const coralIn = ['Zbor charter dus-întors din București', 'Transfer aeroport – hotel – aeroport', 'Cazare 7 nopți', 'Masă conform regimului'];
const eximturIn = ['Zbor charter dus-întors din București', 'Cazare 7 nopți'];
const dolphinIn = ['Zbor dus-întors', 'Bagaj de mână (40×30×20 cm)', 'Cazare cu mic dejun', 'Asistență turistică înainte de plecare'];
const dolphinEx = ['Bagaj de cală', 'Transferuri aeroport – hotel', 'Intrări la obiective și transport local', 'Taxa de oraș, plătibilă la hotel', 'Asigurare de călătorie'];
const travelminitIn = ['Cazare 1 noapte pentru 2 oaspeți', 'Mic dejun'];
const coachTourIn = (nights: number, hotels: string) => ['Transport cu autocarul din București', `${nights} nopți cu mic dejun (${hotels})`, 'Ghid însoțitor vorbitor de limba română'];

const charter = (id: string, seller: SellerId, url: string, dest: string, place: string, hotel: DemoHotel, departureDate: string,
  mealPlan: ProductMealPlan, price: number, basis: DemoPackage['basis'], fromPrice: boolean, notes: string[]): DemoPackage => ({
  id, seller, url, group: 'charter', productType: 'sejur', title: `Sejur charter în ${place}`, destinationIds: [dest], nights: 7,
  transport: 'avion', mealPlan, hotel, departureDate, departureCity: 'București', price, currency: 'EUR', basis, fromPrice,
  inclusions: seller === 'piata-eximtur' ? eximturIn : coralIn, exclusions: [], notes,
});

const city = (id: string, url: string, dest: string, name: string, hotel: DemoHotel, departureDate: string, nights: number, departureCity: string,
  price: number, notes: string[], extraEx: string[] = []): DemoPackage => ({
  id, seller: 'piata-dolphin-travel', url, group: 'city-break', productType: 'city-break', title: `City break la ${name}`, destinationIds: [dest], nights,
  transport: 'avion', mealPlan: 'mic-dejun', hotel, departureDate, departureCity, price, currency: 'EUR', basis: 'per-person', fromPrice: false,
  inclusions: dolphinIn, exclusions: [...dolphinEx, ...extraEx], notes: ['Pachet pe cont propriu, fără ghid însoțitor.', ...notes],
});

const roomNight = (id: string, url: string, dest: string, place: string, hotel: DemoHotel, departureDate: string, price: number, notes: string[],
  extra: Partial<DemoPackage> = {}): DemoPackage => ({
  id, seller: 'piata-travelminit', url, group: 'cazare', productType: 'romania', title: `Cazare la ${place}`, destinationIds: [dest], nights: 1,
  transport: 'fara-transport', mealPlan: 'mic-dejun', hotel, departureDate, departureCity: null, price, currency: 'RON', basis: 'total', fromPrice: false,
  inclusions: travelminitIn, exclusions: ['Transport'], notes: ['Tarif afișat pe platforma de rezervări pentru o noapte, 2 oaspeți.', ...notes],
  ...extra,
});

export const demoPackages: DemoPackage[] = [
  // ── Sejururi charter (9) ─────────────────────────────────────────────
  charter('demo-ch-creta', 'piata-coral-travel', 'https://www.coraltravel.ro/grecia/creta/', 'creta', 'Creta', { name: 'Mare Garden' },
    '2027-06-07', 'all-inclusive', 627.52, 'per-person', true,
    ['Preț „de la” pentru 2 adulți în cameră dublă; prețul și disponibilitatea se confirmă la rezervare.']),
  charter('demo-ch-rodos', 'piata-coral-travel', 'https://www.coraltravel.ro/hotels/greece/mitsis-rodos-maris-rhodes/', 'rodos', 'Rodos',
    { name: 'Mitsis Rodos Maris', stars: 5, area: 'Kiotari' }, '2027-06-17', 'ultra-all-inclusive', 2293.75, 'total', false,
    ['Preț total pentru 2 adulți, bungalow cu vedere la grădină.', 'Reducere Early Booking (de la 2.622,76 €), valabilă până la 31.12.2026.']),
  charter('demo-ch-corfu', 'piata-eximtur', 'https://www.eximtur.ro/plane-charters/Corfu-397-7701', 'corfu', 'Corfu', { name: 'Ipsos Beach', area: 'Ipsos' },
    '2027-06-15', 'conform-ofertei', 1056, 'total', false,
    ['Preț pe cameră pentru 2 adulți, ofertă specială (−14%, de la 1.222 €).', 'Regimul de masă nu este precizat în listare.']),
  charter('demo-ch-antalya', 'piata-coral-travel', 'https://www.coraltravel.ro/turcia/antalya/', 'antalya', 'Antalya', { name: 'Xanadu Resort', area: 'Belek' },
    '2027-04-07', 'ultra-all-inclusive', 759.46, 'per-person', true,
    ['Preț „de la”; categoria hotelului nu este afișată pe cardul ofertei.']),
  charter('demo-ch-bodrum', 'piata-coral-travel', 'https://www.coraltravel.ro/turcia/bodrum/', 'bodrum', 'Bodrum', { name: 'Bodrum Holiday Resort & Spa', area: 'Icmeler' },
    '2027-06-06', 'ultra-all-inclusive', 679.04, 'per-person', true,
    ['Pagina descrie zborul charter TAROM direct București – Bodrum din vara 2027; orașul de plecare nu apare pe cardul ofertei.']),
  charter('demo-ch-hurghada', 'piata-coral-travel', 'https://www.coraltravel.ro/oferte-hurghada-5-100-reducere-extra-coral-travel/', 'hurghada', 'Hurghada',
    { name: 'Xanadu Makadi Bay', stars: 5, area: 'Makadi Bay' }, '2027-01-16', 'ultra-all-inclusive', 718.05, 'per-person', true,
    ['Cardul afișează și „1.922,56 € / pachet”, valoare care nu se potrivește cu prețul de persoană.', 'Cod promoțional de −100 € pentru rezervări până la 31.12.2026.']),
  charter('demo-ch-sharm', 'piata-coral-travel', 'https://www.coraltravel.ro/egipt/sharmelsheikh/', 'sharm-el-sheikh', 'Sharm el-Sheikh',
    { name: 'Steigenberger Alcazar', stars: 5, area: 'Nabq Bay' }, '2027-04-10', 'all-inclusive', 1151.88, 'per-person', true,
    ['Preț „de la”; prețul și disponibilitatea se confirmă la momentul rezervării.']),
  charter('demo-ch-mallorca', 'piata-eximtur', 'https://www.eximtur.ro/plane-charters/Mallorca-424-7701', 'mallorca', 'Mallorca',
    { name: 'Petit Garden Hotel by Flacalco', area: 'Cala Ratjada' }, '2027-06-13', 'conform-ofertei', 1154, 'total', false,
    ['Preț pe cameră pentru 2 adulți, ofertă specială (−33%, de la 1.727 €).', 'Regimul de masă nu este precizat în listare.']),
  charter('demo-ch-tenerife', 'piata-eximtur', 'https://www.eximtur.ro/plane-charters/Tenerife-399-7701', 'tenerife', 'Tenerife',
    { name: 'Alexandre Gala', area: 'Playa de las Américas' }, '2027-06-16', 'conform-ofertei', 1971, 'total', false,
    ['Preț pe cameră pentru 2 adulți, ofertă specială (−18%, de la 2.390 €).', 'Regimul de masă nu este precizat în listare.']),

  // ── Circuite (10) ────────────────────────────────────────────────────
  {
    id: 'demo-ci-italia', seller: 'piata-montana-travel', url: 'https://montanatravel.ro/oferte/circuit-bellaitalia/', group: 'circuit', productType: 'circuit',
    title: 'Circuit Bella Italia: de la Milano la Roma și Veneția', destinationIds: ['roma', 'florenta', 'venetia'], nights: 7, transport: 'avion', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3★ pe traseu', departureDate: '2027-04-23', departureCity: 'București', price: 849, currency: 'EUR', basis: 'per-person', fromPrice: true,
    inclusions: ['Zbor București – Milano – București, taxe de aeroport', 'Bagaj de cală și bagaj de mână', '7 nopți cu mic dejun', 'Transport cu autocarul pe traseu', 'Asistență în limba română'],
    exclusions: ['Intrări la obiective și ghizi locali', 'Taxe de oraș', 'Cine (demipensiune opțională: 159 €)', 'Supliment de cameră single', 'Excursii opționale'],
    notes: ['Traseu: Milano, Pisa, Florența, Napoli/Pompei, Roma, Verona, Veneția.', 'Grup minim 40 de persoane; locurile se ocupă în ordinea plății avansului.'],
  },
  {
    id: 'demo-ci-andaluzia', seller: 'piata-ecovoyage', url: 'https://www.infoturism.ro/circuite/spania/25-03-circuit-spania-andaluzia-avion-7-nopti_182865.html',
    group: 'circuit', productType: 'circuit', title: 'Circuit Spania: Andaluzia', destinationIds: ['granada'], nights: 7, transport: 'avion', mealPlan: 'mic-dejun',
    accommodation: 'Hotel de 4★ pe Costa del Sol', departureDate: '2027-03-25', departureCity: 'București', price: 994, currency: 'EUR', basis: 'per-person', fromPrice: true,
    inclusions: ['Zbor direct București – Málaga, cu bagaje și taxe de aeroport', 'Transferuri aeroport – hotel', '7 nopți cu mic dejun', 'Excursii incluse: Costa del Sol, Granada și Alhambra', 'Însoțitor de grup vorbitor de limba română'],
    exclusions: ['Pachet de excursii opționale — Ronda, Gibraltar, Córdoba, Sevilla (390 €)', 'Cine (pachet opțional, 99 €)', 'Asigurare de călătorie', 'Bacșișuri recomandate (25 €)'],
    notes: ['Sevilla face parte din pachetul opțional de excursii.', 'Grup minim 25 de persoane.'],
  },
  {
    id: 'demo-ci-grecia', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/autocar/paste-la-atena-si-peloponez-cu-autocarul-6-zile-meteora-si-delphi',
    group: 'circuit', productType: 'circuit', title: 'Paște la Atena și în Peloponez: Meteora și Delphi', destinationIds: ['atena', 'meteora'], nights: 5, transport: 'autocar', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3★ în Salonic și Atena', departureDate: '2027-04-28', departureCity: 'București', price: 519, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: coachTourIn(5, 'hoteluri de 3★'),
    exclusions: ['Intrări la obiective (de ex. Acropole 30 €, Delphi 10 €)', 'Taxe de oraș', 'Asigurare de călătorie', 'Excursii opționale'],
    notes: ['Plecare de Paște.', 'Grup minim 35 de persoane.'],
  },
  {
    id: 'demo-ci-turcia', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/autocar/circuit-anatolia-si-cappadocia-cu-autocarul-8-zile-istanbul-si-cappadocia',
    group: 'circuit', productType: 'circuit', title: 'Circuit Anatolia și Cappadocia', destinationIds: ['istanbul', 'capadocia'], nights: 7, transport: 'autocar', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3–5★ pe traseu', departureDate: '2027-05-08', departureCity: 'București', price: 679, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: coachTourIn(7, 'hoteluri de 3–5★'),
    exclusions: ['Intrări la obiective', 'Ghizi locali (10 €/zi)', 'Taxe de oraș', 'Asigurare de călătorie', 'Excursii opționale (zbor cu balonul ~280–330 €)'],
    notes: ['Traseu: Edirne, Troia, Pergam, Efes, Pamukkale, Konya, Cappadocia, Ankara, Istanbul.', 'Grup minim 35 de persoane.'],
  },
  {
    id: 'demo-ci-portugalia', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/avion/circuit-minunile-portugaliei-cu-avionul',
    group: 'circuit', productType: 'circuit', title: 'Circuit Minunile Portugaliei', destinationIds: ['lisabona', 'porto'], nights: 7, transport: 'avion', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3–4★ pe traseu', departureDate: '2027-10-08', departureCity: 'București', price: 1399, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: ['Zbor LOT din București, taxe de aeroport', 'Transferuri aeroport – hotel', '7 nopți cu mic dejun', 'Transport cu autocarul pe traseu', 'Degustare de vin de Porto', 'Ghid vorbitor de limba română'],
    exclusions: ['Asigurare de călătorie', 'Intrări la obiective', 'Excursii opționale (Sintra 65 €, Braga 69 €)'],
    notes: ['Pagina sursei afișează date diferite în antet și în tabelul de prețuri; 08.10.2027 apare în ambele.', 'Grup minim 35 de persoane.'],
  },
  {
    id: 'demo-ci-maroc', seller: 'piata-ocazii-turistice', url: 'https://www.ocaziituristice.ro/circuite/maroc-2027-turul-oraselor-imperiale-si-desertul-sahara-plecare-din-bucuresti--292701.html',
    group: 'circuit', productType: 'circuit', title: 'Maroc: orașele imperiale și deșertul Sahara', destinationIds: ['marrakech', 'fes'], nights: 9, transport: 'avion', mealPlan: 'demipensiune',
    accommodation: 'Hoteluri de 4★', departureDate: '2027-02-15', departureCity: 'București', price: 1440, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: ['Zbor direct București – Marrakech, taxe de aeroport', 'Transferuri și transport cu autocarul', '9 nopți cu mic dejun și 8 cine', 'Vizite ghidate și intrări la obiectivele din program', 'Ghid local și însoțitor român'],
    exclusions: ['Asigurare de călătorie', 'Bacșișuri (~50 €)', 'Băuturi', 'Excursii opționale'],
    notes: ['Preț afișat redus de la 1.520 €.', 'O parte din detalii a fost citită incomplet de pe pagina sursei — de reconfirmat.'],
  },
  {
    id: 'demo-ci-balcani', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/autocar/circuit-muntenegru-cu-autocarul-7-zile-budva-kotor-si-dubrovnik',
    group: 'circuit', productType: 'circuit', title: 'Circuit Muntenegru: Budva, Kotor și Dubrovnik', destinationIds: ['kotor'], nights: 6, transport: 'autocar', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3★ (Niș, Budva, Belgrad)', departureDate: '2027-05-30', departureCity: 'București', price: 539, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: coachTourIn(6, 'hoteluri de 3★'),
    exclusions: ['Excursii opționale: Kotor – Perast (20 €) și Dubrovnik (40 €)', 'Intrări, taxe de oraș, ghizi locali', 'Asigurare de călătorie'],
    notes: ['Kotor și Dubrovnik sunt excursii opționale.', 'Antetul paginii afișează 569 €, tabelul de prețuri 539 € pentru această dată.', 'Grup minim 35 de persoane.'],
  },
  {
    id: 'demo-ci-franta', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/autocar/circuit-franta-cu-autocarul-9-zile-paris-reims-si-strasbourg',
    group: 'circuit', productType: 'circuit', title: 'Circuit Franța: Paris, Reims și Strasbourg', destinationIds: ['paris'], nights: 8, transport: 'autocar', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3–4★ pe traseu', departureDate: '2027-06-19', departureCity: 'București', price: 1009, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: coachTourIn(8, 'hoteluri de 3–4★'),
    exclusions: ['Excursie opțională la castelele de pe Valea Loarei (59 €)', 'Intrări și transport local', 'Taxe de oraș', 'Asigurare de călătorie'],
    notes: ['Traseu: Budapesta, Viena, Nürnberg, Heidelberg, Reims, Paris (Versailles), Strasbourg, München, Salzburg.', 'Grup minim 35 de persoane.'],
  },
  {
    id: 'demo-ci-iordania', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/avion/circuit-iordania-comorile-din-desertul-arabiei-cu-avionul',
    group: 'circuit', productType: 'circuit', title: 'Circuit Iordania: Comorile din Deșertul Arabiei', destinationIds: ['petra', 'wadi-rum'], nights: 7, transport: 'avion', mealPlan: 'demipensiune',
    accommodation: 'Hoteluri de 3–4★ și o noapte în tabăra din Wadi Rum', departureDate: '2027-03-23', departureCity: 'București', price: 1399, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: ['Zbor TAROM București – Amman, cu bagaje', 'Transferuri și transport pe traseu', '7 nopți cu mic dejun și cină', 'Intrare la Petra', 'Tur cu jeep-ul în Wadi Rum', 'Ghid vorbitor de limba română'],
    exclusions: ['Bacșișuri (5 €/zi)', 'Excursii opționale', 'Asigurare de călătorie'],
    notes: ['Același itinerar apare la o altă agenție (România Turistică) la 1.149 €.', 'Grup minim 25 de persoane.'],
  },
  {
    id: 'demo-ci-sicilia', seller: 'piata-europa-travel', url: 'https://europatravel.ro/circuite/avion/circuit-sicilia-sardinia-corsica-cu-avionul',
    group: 'circuit', productType: 'circuit', title: 'Circuit Sicilia, Sardinia și Corsica', destinationIds: ['taormina', 'palermo'], nights: 10, transport: 'avion', mealPlan: 'mic-dejun',
    accommodation: 'Hoteluri de 3★ pe traseu', departureDate: '2027-05-21', departureCity: 'București', price: 1999, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: ['Zboruri Lufthansa dus-întors, cu bagaje și taxe de aeroport', '10 nopți cu mic dejun', 'Feriboturi Palermo – Cagliari, Santa Teresa – Bonifacio, Bonifacio – Genova', 'Transport cu autocarul și transferuri', 'Ghid vorbitor de limba română'],
    exclusions: ['Taxe de oraș (~3 €/zi)', 'Excursii opționale (Etna 99 €, Siracusa și Noto 95 €)', 'Intrări la obiective', 'Bacșișuri'],
    notes: ['Nu am găsit un circuit doar în Sicilia; acesta continuă în Sardinia și Corsica.'],
  },

  // ── City break (6) ───────────────────────────────────────────────────
  city('demo-cb-paris', 'https://www.dolphin-travel.com/city-break-paris-avion-1/', 'paris', 'Paris',
    { name: 'Tribe Paris La Défense Esplanade', stars: 4, area: 'La Défense' }, '2027-05-28', 3, 'București', 575,
    ['Zbor TAROM.', 'Antetul paginii afișează alte date (2026) decât programul (28–31 mai 2027).']),
  city('demo-cb-roma', 'https://www.dolphin-travel.com/citybreak-roma-avion-3/', 'roma', 'Roma',
    { name: 'Abitart', stars: 4 }, '2027-11-03', 4, 'București', 340, ['Zbor Ryanair (Ciampino).']),
  city('demo-cb-praga', 'https://www.dolphin-travel.com/city-break-praga-avion/', 'praga', 'Praga',
    { name: 'Comfort Hotel Prague City East' }, '2027-07-14', 5, 'București', 450,
    ['Zbor Wizz Air.', 'Listarea afișează 419 €, pagina ofertei 450 €; categoria hotelului apare diferit (3★/4★).']),
  city('demo-cb-lisabona', 'https://www.dolphin-travel.com/city-break-lisabona-avion-1/', 'lisabona', 'Lisabona',
    { name: 'A.S. Lisboa', stars: 3 }, '2027-04-26', 4, 'București', 490, ['Zbor Wizz Air.']),
  city('demo-cb-istanbul', 'https://www.dolphin-travel.com/citybreak-istanbul-avion-1/', 'istanbul', 'Istanbul',
    { name: 'Cihangir Hotel Bosphorus' }, '2027-03-10', 4, 'Constanța', 419,
    ['Zbor Turkish Airlines din Constanța.', 'Categoria hotelului apare diferit pe pagină (3★/4★).']),
  city('demo-cb-londra', 'https://www.dolphin-travel.com/city-break-londra-constanta/', 'londra', 'Londra',
    { name: 'Hub by Premier Inn London Tower Bridge' }, '2027-09-17', 3, 'Constanța', 499,
    ['Zbor Wizz Air din Constanța (Luton), întoarcere la București.', 'Ofertă de grup: minim 10 persoane înscrise.'],
    ['Autorizația electronică de călătorie ETA UK (16 GBP)']),

  // ── Cazări (5) ───────────────────────────────────────────────────────
  // Reînnoită pe 16.12.2026: oferta inițială (Hotel Splendid, 16.12.2026) a expirat.
  roomNight('demo-cz-mamaia', 'https://travelminit.ro/mamaia', 'mamaia', 'Mamaia',
    { name: 'Hotel Sulina Internațional Mamaia', stars: 4 }, '2027-01-02', 374, ['Cameră dublă standard cu balcon.'], { observedAt: OBSERVED_AT_RENEWAL }),
  roomNight('demo-cz-poiana', 'https://travelminit.ro/poiana-brasov', 'poiana-brasov', 'Poiana Brașov',
    { name: 'Teleferic Grand Hotel' }, '2027-03-07', 930, []),
  // Reînnoită pe 16.12.2026: oferta inițială (Hotel Sinaia, 20.12.2026) expira în câteva zile.
  roomNight('demo-cz-sinaia', 'https://travelminit.ro/sinaia', 'sinaia', 'Sinaia',
    { name: 'Pensiunea Argesu Sinaia' }, '2027-03-01', 786, [], {
      nights: 2, mealPlan: 'fara-masa', observedAt: OBSERVED_AT_RENEWAL,
      inclusions: ['Cazare 2 nopți pentru 2 oaspeți'],
      notes: ['Tarif afișat pe platforma de rezervări pentru 2 nopți, 2 oaspeți, fără masă.', 'Cameră dublă standard la etaj.'],
    }),
  roomNight('demo-cz-felix', 'https://travelminit.ro/hotel-poienita-baile-felix', 'baile-felix', 'Băile Felix',
    { name: 'Hotel Poienița' }, '2027-01-10', 326, ['Tarif redus de la 651 lei (−50%).']),
  {
    id: 'demo-cz-nisipuri', seller: 'piata-avraam-travel', url: 'https://avraamtravel.ro/early-booking-5-zile-nisipurile-de-aur-2027-all-inclusive/',
    group: 'cazare', productType: 'sejur', title: 'Sejur la Nisipurile de Aur cu autocarul', destinationIds: ['nisipurile-de-aur'], nights: 4, transport: 'autocar',
    mealPlan: 'all-inclusive', hotel: { name: 'Hotel Shipka', stars: 4 }, departureDate: '2027-07-04', departureCity: 'București',
    price: 295, currency: 'EUR', basis: 'per-person', fromPrice: false,
    inclusions: ['Transport cu autocarul din București', '4 nopți cu all inclusive', 'Însoțitor de grup', 'Taxe de drum, pod și parcare'],
    exclusions: ['Cheltuieli personale', 'Intrări la obiective'],
    notes: ['Cameră dublă cu vedere la parc; supliment de cameră single 110 €.', 'Tariful early booking era anunțat ca valabil până la 30.11.2026 — de reconfirmat.'],
  },
];
