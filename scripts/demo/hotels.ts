/**
 * Registrul de hoteluri VOYA pentru datele demo (0.2.4): fișele celor 20 de hoteluri reale din ofertele observate.
 *
 * Reguli:
 * - numai fapte publice, confirmate de cel puțin o sursă oficială (site-ul hotelului / lanțului, oficiul de turism)
 *   sau concordante în mai multe listări; unde sursele se contrazic (de ex. stele, piscină), câmpul rămâne gol;
 * - descrierile sunt scrise de VOYA, nu copiate; fără fotografii de hotel (nu avem drepturi documentate);
 * - `info.sourceUrl` este sursa principală a fișei, afișată pe pagina hotelului.
 *
 * Feed-urile (fișierele agențiilor) trimit doar numele, zona și stelele; consolidarea le leagă de aceste fișe.
 */
export const HOTELS_VERIFIED_AT = '2026-12-15';

export type DemoHotelRecord = {
  id: string;
  name: string;
  destinationId: string;
  stars?: number;
  area?: string;
  address?: string;
  website?: string;
  description: string;
  facilities: string[];
  aliases?: string[];
  sourceUrl: string;
  /** Data verificării, dacă diferă de HOTELS_VERIFIED_AT. */
  verifiedAt?: string;
};

export const demoHotelRegistry: DemoHotelRecord[] = [
  // ── Sejururi charter ──
  {
    id: 'hotel-mare-garden', name: 'Mare Garden', destinationId: 'creta', area: 'Georgioupolis',
    description: 'Hotel în Georgioupolis, pe coasta de nord-vest a Cretei, între Chania și Rethymno, la câteva minute de mers pe jos de plaja stațiunii.',
    facilities: ['piscina-exterioara', 'parcare'],
    sourceUrl: 'https://www.expedia.com/Apokoronas-Hotels-Mare-Garden.h100546222.Hotel-Information',
  },
  {
    id: 'hotel-mitsis-rodos-maris', name: 'Mitsis Rodos Maris', destinationId: 'rodos', stars: 5, area: 'Kiotari',
    aliases: ['Mitsis Rodos Maris Resort & Spa'],
    description: 'Resort all inclusive de 5 stele, direct pe plaja din Kiotari, pe coasta de sud-est a insulei Rodos.',
    facilities: ['langa-plaja'],
    sourceUrl: 'https://www.easyjet.com/en/holidays/greece/rhodes/kiotari/mitsis-rodos-maris',
  },
  {
    id: 'hotel-ipsos-beach', name: 'Ipsos Beach', destinationId: 'corfu', area: 'Ipsos', address: 'Ipsos, 49083 Corfu',
    aliases: ['Ipsos Beach Hotel'],
    description: 'Hotel în stațiunea Ipsos, pe coasta de nord-est a insulei Corfu, aproape de plaja Ipsos.',
    facilities: ['piscina-exterioara', 'wifi', 'parcare', 'langa-plaja'],
    sourceUrl: 'https://www.booking.com/hotel/gr/ipsos-beach.html',
  },
  {
    id: 'hotel-xanadu-resort', name: 'Xanadu Resort', destinationId: 'antalya', area: 'Belek',
    website: 'https://www.xanaduhotels.com.tr/en/xanadu-resort',
    aliases: ['Xanadu Resort Hotel'],
    description: 'Resort în zona turistică Belek, pe coasta mediteraneeană a provinciei Antalya, aproape de mai multe situri istorice.',
    facilities: [],
    sourceUrl: 'https://www.xanaduhotels.com.tr/en/xanadu-resort',
  },
  {
    id: 'hotel-bodrum-holiday-resort', name: 'Bodrum Holiday Resort & Spa', destinationId: 'bodrum', area: 'İçmeler',
    address: 'İçmeler Koyu, Kızılağaç Mevkii, Bodrum',
    description: 'Resort cu plajă proprie în golful İçmeler din peninsula Bodrum, pe coasta egeeană a Turciei.',
    facilities: ['plaja-proprie', 'piscina-exterioara', 'spa', 'baie-turceasca', 'bar'],
    sourceUrl: 'https://www.frommers.com/destinations/bodrum/hotels/bodrum-holiday-resort--spa',
  },
  {
    id: 'hotel-xanadu-makadi-bay', name: 'Xanadu Makadi Bay', destinationId: 'hurghada', stars: 5, area: 'Makadi Bay',
    description: 'Resort all inclusive de 5 stele pe malul Mării Roșii, în Makadi Bay, la aproximativ 40 de minute de aeroportul din Hurghada.',
    facilities: ['plaja-proprie', 'piscina-exterioara', 'parc-acvatic', 'spa', 'bar'],
    sourceUrl: 'https://www.easyjet.com/en/holidays/egypt/hurghada/makadi-bay/xanadu-makadi-bay',
  },
  {
    id: 'hotel-steigenberger-alcazar', name: 'Steigenberger Alcazar', destinationId: 'sharm-el-sheikh', stars: 5, area: 'Nabq Bay',
    website: 'https://hrewards.com/en/steigenberger-alcazar-el-sheikh',
    description: 'Resort de 5 stele al lanțului Steigenberger în Nabq Bay, la aproximativ 15 minute de aeroportul din Sharm el-Sheikh.',
    facilities: ['sali-conferinta'],
    sourceUrl: 'https://hrewards.com/en/steigenberger-alcazar-el-sheikh',
  },
  {
    id: 'hotel-petit-garden-flacalco', name: 'Petit Garden Hotel by Flacalco', destinationId: 'mallorca', stars: 3, area: 'Cala Ratjada',
    address: 'Carrer Bustamante 39, Cala Ratjada',
    description: 'Hotel de 3 stele în Cala Ratjada, în nord-estul insulei Mallorca, parte a complexului Flacalco, înconjurat de o grădină mediteraneană.',
    facilities: ['piscina-exterioara', 'loc-joaca', 'aer-conditionat', 'wifi', 'sali-conferinta', 'receptie-non-stop'],
    sourceUrl: 'https://www.thomascook.com/holidays/spain/balearic-islands/majorca/cala-ratjada/petit-garden-hotel-by-flacalco-5522721/',
  },
  {
    id: 'hotel-alexandre-gala', name: 'Alexandre Gala', destinationId: 'tenerife', stars: 4, area: 'Playa de las Américas',
    address: 'Av. del Arquitecto Gómez Cuesta 3, Playa de las Américas, Arona',
    aliases: ['Alexandre Hotel Gala', 'Hotel Gala Tenerife'],
    description: 'Hotel de 4 stele potrivit pentru familii, în Playa de las Américas, în sudul insulei Tenerife, la câteva minute de mers pe jos de plajă.',
    facilities: ['piscina-exterioara', 'club-copii', 'spa', 'wifi'],
    sourceUrl: 'https://www.jet2holidays.com/canary-islands/tenerife/playa-de-las-americas/alexandre-gala',
  },
  // ── City break ──
  {
    id: 'hotel-tribe-paris-la-defense', name: 'Tribe Paris La Défense Esplanade', destinationId: 'paris', stars: 4, area: 'La Défense',
    address: "11 rue de l'Abreuvoir, 92400 Courbevoie",
    website: 'https://all.accor.com/hotel/B879/index.en.shtml',
    description: 'Hotel de 4 stele al grupului Accor, deschis în 2022, la câteva minute de mers pe jos de Esplanade de la Défense.',
    facilities: ['restaurant', 'bar', 'terasa', 'coworking'],
    sourceUrl: 'https://all.accor.com/hotel/B879/index.en.shtml',
  },
  {
    id: 'hotel-abitart', name: 'Abitart', destinationId: 'roma', stars: 4, area: 'Ostiense',
    address: 'Via Pellegrino Matteucci 10/20, Roma',
    website: 'https://www.abitarthotel.com/',
    aliases: ['Abitart Hotel', 'Hotel Abitart'],
    description: 'Hotel-boutique de 4 stele cu tematică artistică, între cartierele Ostiense și Testaccio din Roma.',
    facilities: [],
    sourceUrl: 'https://www.turismoroma.it/en/hospitality/abitart-hotel-1',
  },
  {
    id: 'hotel-comfort-prague-city-east', name: 'Comfort Hotel Prague City East', destinationId: 'praga', stars: 3, area: 'Praga 10',
    address: 'Bečvářova 14, Praga 10',
    description: 'Hotel de 3 stele în estul Pragăi, lângă stația de tramvai Solidarita, cu legătură directă spre centrul orașului.',
    facilities: ['aer-conditionat', 'parcare'],
    sourceUrl: 'https://prague.eu/en/ubytovani/comfort-hotel-prague-city-east',
  },
  {
    id: 'hotel-as-lisboa', name: 'A.S. Lisboa', destinationId: 'lisabona', stars: 3, area: 'Almirante Reis',
    address: 'Av. Almirante Reis 188, 1000-055 Lisboa',
    aliases: ['Hotel A.S. Lisboa', 'Hotel AS Lisboa'],
    description: 'Hotel independent de 3 stele, cu 75 de camere, pe bulevardul Almirante Reis, cu acces direct spre centru, aeroport și Parque das Nações.',
    facilities: [],
    sourceUrl: 'https://visitlisboa.com/en/places/hotel-a-s-lisboa',
  },
  {
    id: 'hotel-cihangir-bosphorus', name: 'Cihangir Hotel Bosphorus', destinationId: 'istanbul', area: 'Cihangir, Beyoğlu',
    aliases: ['Cihangir Hotel'],
    description: 'Hotel în cartierul Cihangir din Beyoğlu, la aproximativ 300 m de stația de metrou Taksim, cu terasă cu vedere spre Bosfor.',
    facilities: ['terasa', 'restaurant', 'parcare'],
    sourceUrl: 'https://www.expedia.com/Istanbul-(and-vicinity)-hotels-Cihangir-Hotel-Bosphorus.h7813097.Hotel-information',
  },
  {
    id: 'hotel-hub-london-tower-bridge', name: 'Hub by Premier Inn London Tower Bridge', destinationId: 'londra', stars: 3, area: 'City of London',
    address: '28 Great Tower Street, Londra',
    website: 'https://www.premierinn.com/gb/en/hotels/england/greater-london/london/hub-london-tower-bridge.html',
    aliases: ['hub London Tower Bridge'],
    description: 'Hotel cu camere compacte și moderne, la aproximativ 10 minute de mers pe jos de Tower Bridge și Turnul Londrei. Nu are parcare proprie.',
    facilities: ['restaurant', 'wifi', 'lift'],
    sourceUrl: 'https://www.premierinn.com/gb/en/hotels/england/greater-london/london/hub-london-tower-bridge.html',
  },
  // ── Cazări în România și Bulgaria ──
  {
    // Înlocuiește Splendid (oferta din 16.12.2026 a expirat); observată pe 16.12.2026.
    id: 'hotel-sulina-international', name: 'Hotel Sulina Internațional', destinationId: 'mamaia', stars: 4,
    aliases: ['Hotel Sulina International', 'Hotel Sulina Internațional Mamaia'],
    description: 'Hotel de 4 stele în stațiunea Mamaia, aproape de parcul acvatic Aqua Magic. Listările publice dau distanțe diferite până la plajă, așa că nu o precizăm până la confirmare.',
    facilities: [],
    sourceUrl: 'https://www.kayak.com/Mamaia-Hotels-Hotel-Sulina-International.2309812.ksp', verifiedAt: '2026-12-16',
  },
  {
    id: 'hotel-teleferic-grand', name: 'Teleferic Grand Hotel', destinationId: 'poiana-brasov', stars: 4, area: 'Poiana Brașov',
    address: 'Str. Poiana Soarelui 243, Poiana Brașov',
    description: 'Hotel de 4 stele în Poiana Brașov, la baza pârtiei Subteleferic, la câteva zeci de metri de telecabină.',
    facilities: ['langa-partie', 'spa', 'piscina-interioara', 'restaurant'],
    sourceUrl: 'https://www.booking.com/hotel/ro/teleferic-grand.html',
  },
  {
    // Înlocuiește Hotel Sinaia (oferta din 20.12.2026 expira); observată pe 16.12.2026.
    id: 'pensiunea-argesu', name: 'Pensiunea Argeșu', destinationId: 'sinaia',
    aliases: ['Pensiunea Argesu Sinaia'],
    address: 'Calea Prahovei 17-19, Sinaia',
    description: 'Pensiune pe Calea Prahovei, în Sinaia, pe Valea Prahovei. Listările publice dau categorii diferite, așa că nu afișăm o clasificare până la confirmare.',
    facilities: [],
    sourceUrl: 'https://www.kayak.com/Sinaia-Hotels-Pensiunea-Argesu.519168.ksp', verifiedAt: '2026-12-16',
  },
  {
    id: 'hotel-poienita', name: 'Hotel Poienița', destinationId: 'baile-felix', address: 'Calea Beiușului 26, Băile Felix',
    description: 'Hotel în stațiunea balneară Băile Felix, la câțiva kilometri de Oradea. Listările publice se contrazic privind piscina și parcarea, așa că nu le afișăm până la confirmare.',
    facilities: [],
    sourceUrl: 'https://www.meetings-conventions.com/Meeting-Event-Venues/Baile-Felix-Romania/Convention-Hotel/Poenita-Hotel-p53819074',
  },
  {
    id: 'hotel-shipka', name: 'Hotel Shipka', destinationId: 'nisipurile-de-aur', area: 'Nisipurile de Aur',
    description: 'Hotel în stațiunea Nisipurile de Aur, lângă Varna, pe litoralul bulgăresc al Mării Negre.',
    facilities: [],
    sourceUrl: 'https://m.booking.com/hotel/bg/shipka-golden-sands.en-gb.html',
  },
];
