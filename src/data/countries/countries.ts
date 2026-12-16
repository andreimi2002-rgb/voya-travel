/**
 * Paginile de destinație (0.2.5): conținut editorial VOYA, câte o pagină pentru fiecare țară din catalog.
 *
 * - Textele sunt scrise de VOYA, nu copiate. Faptele verificabile (obiective, statut UNESCO) au surse în `sources`.
 * - „Când e cel mai bine să mergi” se sprijină pe mediile lunare din `climate.generated.json` (afișate pe pagină)
 *   și pe tiparele generale de aglomerație (vacanțele școlare și sezonul de vârf).
 * - Nu sunt date demo: conținutul poate rămâne și în producție. Ofertele afișate vin din catalog.
 * - `name` trebuie să fie identic cu `country` din destinațiile catalogului (legătura cu ofertele).
 */
import type { Bounds } from './map.ts';

export type HolidayType = 'plaja' | 'circuit' | 'city-break' | 'munte' | 'balnear' | 'exotic';

export const holidayTypeLabels: Record<HolidayType, string> = {
  plaja: 'Plajă', circuit: 'Circuit', 'city-break': 'City break', munte: 'Munte', balnear: 'Balnear', exotic: 'Exotic',
};

export type Highlight = { name: string; text: string; lat: number; lon: number };

export type Country = {
  slug: string;
  name: string;
  /** O frază scurtă, pentru carduri. */
  tagline: string;
  description: string[];
  types: HolidayType[];
  highlights: Highlight[];
  /** Id-ul punctului de vreme din climate-stations.ts (unul pe țară; decizia proprietarului, 16.12.2026). */
  climate: string[];
  bestTime: {
    summary: string;
    /** Lunile recomandate (1–12) și cele bune, pentru calendarul vizual. */
    best: number[];
    good: number[];
    advice: { type: HolidayType; when: string; text: string }[];
    crowds: string;
  };
  map: { code: string; bounds: Bounds };
  sources: { label: string; url: string }[];
};

const unesco = { label: 'UNESCO – Lista patrimoniului mondial', url: 'https://whc.unesco.org/en/list/' };

export const countries: readonly Country[] = [
  {
    slug: 'grecia', name: 'Grecia', tagline: 'Insule, sit-uri antice și ape limpezi.',
    description: [
      'Grecia îmbină două tipuri de vacanță: sejurul la mare, pe insule sau pe coasta continentală, și călătoria prin istoria Antichității.',
      'Insulele mari (Creta, Rodos, Corfu) au zboruri charter din România vara, iar Atena, Meteora și Delphi apar des în circuitele cu autocarul sau cu avionul.',
    ],
    types: ['plaja', 'circuit', 'city-break'],
    highlights: [
      { name: 'Acropola, Atena', text: 'Templele din secolul al V-lea î.Hr., cu Partenonul, deasupra orașului; Muzeul Acropolei este la poalele dealului.', lat: 37.9715, lon: 23.7257 },
      { name: 'Meteora', text: 'Mănăstiri ortodoxe construite pe vârfuri de stâncă, în Tesalia; patrimoniu UNESCO.', lat: 39.7217, lon: 21.6306 },
      { name: 'Delphi', text: 'Sanctuarul lui Apollo și locul oracolului antic, pe versantul muntelui Parnas; patrimoniu UNESCO.', lat: 38.4824, lon: 22.501 },
      { name: 'Chania, Creta', text: 'Portul venețian și străduțele orașului vechi; în vestul insulei, plajele Balos și Elafonisi.', lat: 35.517, lon: 24.018 },
      { name: 'Lindos, Rodos', text: 'Sat alb sub o acropolă antică, deasupra golfului; orașul medieval Rodos este patrimoniu UNESCO.', lat: 36.0917, lon: 28.0883 },
      { name: 'Corfu', text: 'Orașul vechi cu influențe venețiene, patrimoniu UNESCO, și golfuri verzi precum Paleokastritsa.', lat: 39.6243, lon: 19.9217 },
    ],
    climate: ['creta'],
    bestTime: {
      summary: 'Pentru plajă, iunie și septembrie: marea e caldă, iar căldura și aglomerația sunt mai mici decât în iulie–august. Pentru circuite, aprilie–mai și octombrie.',
      best: [6, 9], good: [5, 7, 8, 10],
      advice: [
        { type: 'plaja', when: 'iunie – septembrie', text: 'Marea depășește 22–23 °C din iunie și rămâne caldă până în octombrie. Iulie și august sunt cele mai calde și mai aglomerate luni.' },
        { type: 'circuit', when: 'aprilie – mai, octombrie', text: 'Temperaturi plăcute pentru vizitarea sit-urilor antice, unde vara umbra e puțină.' },
        { type: 'city-break', when: 'martie – iunie, septembrie – noiembrie', text: 'Atena este foarte caldă în iulie și august; primăvara și toamna se vizitează mai ușor.' },
      ],
      crowds: 'Vârful sezonului este în iulie și august, inclusiv în jurul sărbătorii de 15 august. Iarna multe hoteluri de pe insule sunt închise.',
    },
    map: { code: 'GRC', bounds: [19.2, 34.6, 28.4, 41.9] },
    sources: [{ label: 'Visit Greece (oficiul național de turism)', url: 'https://www.visitgreece.gr/' }, unesco],
  },
  {
    slug: 'turcia', name: 'Turcia', tagline: 'Riviera, Istanbulul și peisajele Capadociei.',
    description: [
      'Turcia acoperă aproape orice tip de vacanță: sejururi all inclusive pe Riviera Turcească și pe coasta Mării Egee, city break la Istanbul și circuite prin Anatolia.',
      'Antalya și Bodrum sunt principalele destinații charter din România; Capadocia, Efes și Pamukkale apar în majoritatea circuitelor.',
    ],
    types: ['plaja', 'circuit', 'city-break'],
    highlights: [
      { name: 'Istanbul', text: 'Hagia Sofia, Moscheea Albastră, Palatul Topkapı și Marele Bazar; o croazieră pe Bosfor între Europa și Asia.', lat: 41.0086, lon: 28.9802 },
      { name: 'Capadocia', text: 'Formațiuni de tuf vulcanic, biserici săpate în stâncă și zboruri cu balonul la răsărit, în jurul satului Göreme.', lat: 38.6431, lon: 34.8289 },
      { name: 'Efes', text: 'Oraș antic greco-roman, cu Biblioteca lui Celsus și marele teatru; patrimoniu UNESCO.', lat: 37.9395, lon: 27.3417 },
      { name: 'Pamukkale', text: 'Terase albe de travertin cu ape termale, lângă ruinele orașului antic Hierapolis.', lat: 37.9204, lon: 29.1212 },
      { name: 'Antalya', text: 'Centrul vechi Kaleiçi, cu portul roman și Poarta lui Hadrian; stațiunile Belek, Side și Kemer sunt aproape.', lat: 36.8841, lon: 30.7056 },
      { name: 'Bodrum', text: 'Castelul Sfântul Petru, cu Muzeul de Arheologie Subacvatică, și golfurile peninsulei.', lat: 37.0344, lon: 27.4305 },
    ],
    climate: ['antalya'],
    bestTime: {
      summary: 'Pe Riviera Turcească, din mai până în octombrie; iunie și septembrie îmbină marea caldă cu o căldură mai suportabilă. Istanbulul și Capadocia se vizitează cel mai bine primăvara și toamna.',
      best: [6, 9, 10], good: [5, 7, 8],
      advice: [
        { type: 'plaja', when: 'mai – octombrie', text: 'Marea din zona Antalya este printre cele mai calde din Mediterana (29–31 °C în iulie–august); media maximelor zilnice ajunge atunci la 34 °C.' },
        { type: 'city-break', when: 'aprilie – mai, septembrie – octombrie', text: 'Istanbulul are veri calde și umede și ierni răcoroase, cu ploi.' },
        { type: 'circuit', when: 'aprilie – iunie, septembrie – octombrie', text: 'Capadocia, în centrul țării, are diferențe mari între zi și noapte; iarna poate ninge.' },
      ],
      crowds: 'Iulie și august sunt lunile cele mai aglomerate și mai scumpe pe coastă, mai ales în vacanțele școlare europene.',
    },
    map: { code: 'TUR', bounds: [25.5, 35.7, 45.0, 42.3] },
    sources: [{ label: 'Go Türkiye (portalul oficial de turism)', url: 'https://www.goturkiye.com/' }, unesco],
  },
  {
    slug: 'egipt', name: 'Egipt', tagline: 'Marea Roșie, piramidele și Valea Nilului.',
    description: [
      'Egiptul este o destinație de iarnă pentru turiștii din România: stațiunile de la Marea Roșie au soare aproape tot anul și recife de corali chiar lângă țărm.',
      'Din Hurghada și Sharm el-Sheikh se pot face excursii la Cairo și Luxor, sau se poate combina sejurul cu o croazieră pe Nil.',
    ],
    types: ['plaja', 'exotic', 'circuit'],
    highlights: [
      { name: 'Piramidele din Giza', text: 'Marea Piramidă a lui Keops și Sfinxul, la marginea Cairoului.', lat: 29.9792, lon: 31.1342 },
      { name: 'Luxor', text: 'Templele Karnak și Luxor; pe malul de vest al Nilului, Valea Regilor.', lat: 25.7188, lon: 32.6573 },
      { name: 'Hurghada', text: 'Stațiune la Marea Roșie, cu excursii cu barca la recifele de corali și pe insula Giftun.', lat: 27.2579, lon: 33.8116 },
      { name: 'Ras Mohammed', text: 'Parc național lângă Sharm el-Sheikh, cunoscut pentru snorkeling și scufundări.', lat: 27.7333, lon: 34.25 },
      { name: 'Muntele Sinai', text: 'Mănăstirea Sfânta Ecaterina, la poalele muntelui; urcarea se face de obicei noaptea, pentru răsărit.', lat: 28.5392, lon: 33.975 },
      { name: 'Abu Simbel', text: 'Templele lui Ramses al II-lea, mutate în anii ’60 pentru a fi salvate de apele lacului Nasser.', lat: 22.3372, lon: 31.6258 },
    ],
    climate: ['hurghada'],
    bestTime: {
      summary: 'Martie–mai și octombrie–noiembrie: cald, dar fără arșița verii. Iarna e plăcută pentru excursii, dar apa e mai răcoroasă și serile sunt reci.',
      best: [3, 4, 5, 10, 11], good: [1, 2, 6, 9, 12],
      advice: [
        { type: 'plaja', when: 'aprilie – noiembrie', text: 'Marea Roșie are peste 24 °C cea mai mare parte a anului; în ianuarie–februarie scade spre 22 °C, iar vântul se simte.' },
        { type: 'circuit', when: 'octombrie – aprilie', text: 'La Luxor și Cairo, vara temperaturile trec de 40 °C; excursiile se fac mai ușor în sezonul rece.' },
        { type: 'exotic', when: 'decembrie – februarie', text: 'O vacanță la soare când în România e iarnă; ziua sunt în jur de 20–22 °C, iar nopțile sunt răcoroase.' },
      ],
      crowds: 'Sărbătorile de iarnă și vacanțele școlare sunt perioadele cele mai cerute din România.',
    },
    map: { code: 'EGY', bounds: [24.5, 21.8, 37.0, 31.8] },
    sources: [{ label: 'Experience Egypt (portalul oficial de turism)', url: 'https://www.experienceegypt.eg/' }, unesco],
  },
  {
    slug: 'spania', name: 'Spania', tagline: 'Insule însorite, Andaluzia și orașe pline de viață.',
    description: [
      'Spania are atât insule pentru sejur — Mallorca în Mediterana, Tenerife în Atlantic —, cât și orașe pentru city break și circuite: Madrid, Barcelona, Sevilla, Granada.',
      'Insulele Canare au climă blândă tot anul și sunt o alternativă de iarnă la destinațiile exotice.',
    ],
    types: ['plaja', 'city-break', 'circuit'],
    highlights: [
      { name: 'Alhambra, Granada', text: 'Palatele nasride și grădinile Generalife; biletele se rezervă din timp.', lat: 37.1761, lon: -3.5881 },
      { name: 'Sevilla', text: 'Catedrala cu turnul Giralda, palatul Alcázar și cartierul Santa Cruz.', lat: 37.3891, lon: -5.9845 },
      { name: 'Barcelona', text: 'Sagrada Família și clădirile lui Gaudí, Cartierul Gotic și plaja din oraș.', lat: 41.4036, lon: 2.1744 },
      { name: 'Madrid', text: 'Muzeele Prado și Reina Sofía, Palatul Regal și parcul Retiro.', lat: 40.4138, lon: -3.6921 },
      { name: 'Mallorca', text: 'Catedrala din Palma, munții Tramuntana și golfuri mici (cala) cu apă turcoaz.', lat: 39.5696, lon: 2.6502 },
      { name: 'Teide, Tenerife', text: 'Parcul național cu cel mai înalt vârf al Spaniei (3.715 m), accesibil parțial cu telecabina.', lat: 28.2724, lon: -16.6425 },
    ],
    climate: ['mallorca'],
    bestTime: {
      summary: 'Pentru Mallorca, iunie și septembrie; pentru Tenerife, oricând, inclusiv iarna. Andaluzia și orașele mari se vizitează cel mai bine primăvara și toamna.',
      best: [5, 6, 9, 10], good: [4, 7, 8, 11],
      advice: [
        { type: 'plaja', when: 'iunie – septembrie (Mallorca), tot anul (Tenerife)', text: 'În Mallorca marea e caldă din iunie până în octombrie. În sudul insulei Tenerife aerul rămâne în jur de 20 °C și iarna, dar oceanul e mai rece decât Mediterana.' },
        { type: 'circuit', when: 'martie – mai, octombrie', text: 'Andaluzia (Sevilla, Córdoba, Granada) este foarte fierbinte în iulie și august.' },
        { type: 'city-break', when: 'aprilie – iunie, septembrie – octombrie', text: 'Madrid și Barcelona au veri calde; Barcelona este agitată în plin sezon.' },
      ],
      crowds: 'Insulele Baleare sunt pline în iulie și august. Canarele au sezon de vârf iarna, când vin turiștii din nordul Europei.',
    },
    map: { code: 'ESP', bounds: [-18.5, 27.4, 4.6, 44.0] },
    sources: [{ label: 'Spain.info (portalul oficial de turism)', url: 'https://www.spain.info/' }, unesco],
  },
  {
    slug: 'italia', name: 'Italia', tagline: 'Artă, gastronomie și orașe-muzeu.',
    description: [
      'Italia este una dintre cele mai cerute destinații de circuit și city break: Roma, Florența și Veneția pot fi combinate într-o singură călătorie.',
      'Sudul — Napoli, Pompei, Coasta Amalfi și Sicilia — adaugă mare, vulcani și situri antice.',
    ],
    types: ['city-break', 'circuit', 'plaja'],
    highlights: [
      { name: 'Roma', text: 'Colosseumul, Forumul Roman, Fontana di Trevi; în Vatican, Bazilica Sfântul Petru și Capela Sixtină.', lat: 41.8902, lon: 12.4922 },
      { name: 'Florența', text: 'Domul Santa Maria del Fiore, Galeriile Uffizi și Ponte Vecchio.', lat: 43.7731, lon: 11.256 },
      { name: 'Veneția', text: 'Piața San Marco, Palatul Dogilor și canalele străbătute cu vaporetto sau cu gondola.', lat: 45.434, lon: 12.3388 },
      { name: 'Pompei', text: 'Orașul roman acoperit de erupția Vezuviului din anul 79; patrimoniu UNESCO.', lat: 40.749, lon: 14.4848 },
      { name: 'Coasta Amalfi', text: 'Positano, Amalfi și Ravello, sate pe faleză legate de un drum panoramic.', lat: 40.634, lon: 14.6027 },
      { name: 'Taormina, Sicilia', text: 'Teatrul antic cu vedere spre mare și spre vulcanul Etna.', lat: 37.8526, lon: 15.288 },
    ],
    climate: ['roma'],
    bestTime: {
      summary: 'Aprilie–iunie și septembrie–octombrie: temperaturi bune pentru mers pe jos și cozi mai scurte decât vara.',
      best: [4, 5, 9, 10], good: [3, 6, 11],
      advice: [
        { type: 'city-break', when: 'martie – iunie, septembrie – noiembrie', text: 'Roma și Florența sunt foarte calde și aglomerate în iulie și august. Iarna e blândă, cu mai multe zile ploioase.' },
        { type: 'circuit', when: 'aprilie – mai, septembrie – octombrie', text: 'Zilele sunt lungi, iar căldura nu îngreunează vizitele în aer liber, ca la Pompei.' },
        { type: 'plaja', when: 'iunie – septembrie', text: 'Pentru Sicilia și Coasta Amalfi; în august multe locuri sunt pline, inclusiv cu turiști italieni.' },
      ],
      crowds: 'Paștele, vara și sfârșitul de săptămână aduc cozi lungi la Vatican, Colosseum și Uffizi; biletele se rezervă din timp.',
    },
    map: { code: 'ITA', bounds: [6.4, 36.4, 18.8, 47.2] },
    sources: [{ label: 'Italia.it (portalul oficial de turism)', url: 'https://www.italia.it/' }, unesco],
  },
  {
    slug: 'portugalia', name: 'Portugalia', tagline: 'Orașe pe coline, ocean și vin de Porto.',
    description: [
      'Portugalia se potrivește pentru city break la Lisabona sau Porto și pentru circuite care leagă cele două orașe prin Coimbra, Sintra și Valea Douro.',
      'În sud, regiunea Algarve are faleze și plaje la Oceanul Atlantic.',
    ],
    types: ['city-break', 'circuit', 'plaja'],
    highlights: [
      { name: 'Lisabona', text: 'Cartierul Alfama, tramvaiul 28, Mănăstirea Jerónimos și Turnul Belém.', lat: 38.7139, lon: -9.1335 },
      { name: 'Sintra', text: 'Palatul Pena și grădinile din munții Sintrei; patrimoniu UNESCO.', lat: 38.7876, lon: -9.3906 },
      { name: 'Porto', text: 'Cartierul Ribeira, podul Dom Luís I și cramele de vin Porto din Vila Nova de Gaia.', lat: 41.1407, lon: -8.611 },
      { name: 'Valea Douro', text: 'Podgorii în terase pe malurile râului, cu croaziere și degustări.', lat: 41.1621, lon: -7.7871 },
      { name: 'Coimbra', text: 'Universitate veche, cu Biblioteca Joanina, pe un deal deasupra râului Mondego.', lat: 40.2073, lon: -8.426 },
      { name: 'Algarve', text: 'Faleze aurii, grote marine și plaje în sudul țării, în jurul orașului Lagos.', lat: 37.089, lon: -8.668 },
    ],
    climate: ['lisabona'],
    bestTime: {
      summary: 'Din aprilie până în octombrie; mai, iunie și septembrie sunt cele mai echilibrate luni. Iarna e blândă, dar ploioasă.',
      best: [5, 6, 9], good: [4, 7, 8, 10],
      advice: [
        { type: 'city-break', when: 'martie – iunie, septembrie – octombrie', text: 'Lisabona are veri însorite, dar mai puțin toride decât sudul Spaniei; ploile se concentrează între noiembrie și martie.' },
        { type: 'circuit', when: 'aprilie – iunie, septembrie – octombrie', text: 'Culesul viei în Valea Douro are loc de obicei în septembrie.' },
        { type: 'plaja', when: 'iunie – septembrie', text: 'Oceanul Atlantic rămâne răcoros chiar și vara; apa e mai caldă în Algarve decât în zona Lisabonei.' },
      ],
      crowds: 'Iulie și august sunt cele mai aglomerate luni, mai ales în Algarve și în centrul Lisabonei.',
    },
    map: { code: 'PRT', bounds: [-9.9, 36.8, -6.0, 42.3] },
    sources: [{ label: 'Visit Portugal (portalul oficial de turism)', url: 'https://www.visitportugal.com/' }, unesco],
  },
  {
    slug: 'maroc', name: 'Maroc', tagline: 'Orașe imperiale, medine și deșertul Sahara.',
    description: [
      'Marocul se descoperă cel mai bine într-un circuit: orașele imperiale Marrakech, Fes, Meknes și Rabat, munții Atlas și dunele Saharei.',
      'Medinele, piețele și riadurile tradiționale fac din fiecare oraș o experiență diferită.',
    ],
    types: ['circuit', 'exotic', 'city-break'],
    highlights: [
      { name: 'Marrakech', text: 'Piața Jemaa el-Fna, souk-urile din medina, moscheea Koutoubia și Grădina Majorelle.', lat: 31.6258, lon: -7.9892 },
      { name: 'Fes', text: 'Medina Fes el-Bali, cu tăbăcăriile tradiționale și madrasele; patrimoniu UNESCO.', lat: 34.065, lon: -4.973 },
      { name: 'Merzouga și dunele Erg Chebbi', text: 'Dune înalte la marginea Saharei, cu nopți în tabere de corturi.', lat: 31.099, lon: -4.012 },
      { name: 'Chefchaouen', text: 'Orășel în munții Rif, cu case vopsite în albastru.', lat: 35.1688, lon: -5.2636 },
      { name: 'Aït Ben Haddou', text: 'Ksar fortificat din lut pe vechiul drum al caravanelor, lângă Ouarzazate; patrimoniu UNESCO.', lat: 31.047, lon: -7.129 },
      { name: 'Casablanca', text: 'Moscheea Hassan al II-lea, construită pe malul oceanului.', lat: 33.6084, lon: -7.6325 },
    ],
    climate: ['marrakech'],
    bestTime: {
      summary: 'Martie–mai și septembrie–noiembrie: zile calde, dar nu toride. Vara, Marrakech și deșertul sunt foarte fierbinți; iarna nopțile sunt reci.',
      best: [3, 4, 5, 10, 11], good: [2, 9, 12],
      advice: [
        { type: 'circuit', when: 'martie – mai, octombrie – noiembrie', text: 'Diferențele mari dintre zi și noapte cer haine pentru ambele; în deșert nopțile sunt reci aproape tot anul.' },
        { type: 'city-break', when: 'octombrie – aprilie', text: 'Marrakech are ierni însorite, cu 18–20 °C ziua și nopți reci; vara, media maximelor trece de 35 °C.' },
      ],
      crowds: 'Sărbătorile de iarnă și Paștele aduc cei mai mulți turiști europeni. În luna Ramadanului, programul unor restaurante și obiective se schimbă.',
    },
    map: { code: 'MAR', bounds: [-13.5, 27.5, -0.9, 36.0] },
    sources: [{ label: 'Visit Morocco (oficiul național de turism)', url: 'https://www.visitmorocco.com/' }, unesco],
  },
  {
    slug: 'muntenegru', name: 'Muntenegru', tagline: 'Golfuri adânci, orașe vechi și munți aproape de mare.',
    description: [
      'Muntenegru este o țară mică, în care marea și munții sunt la o oră distanță: golful Kotor, Riviera Budva și Parcul Național Durmitor.',
      'Apare des în circuitele cu autocarul prin Balcani, combinat cu Dubrovnik, în Croația.',
    ],
    types: ['plaja', 'circuit', 'munte'],
    highlights: [
      { name: 'Kotor', text: 'Orașul vechi fortificat de la capătul golfului; urcarea pe zidurile cetății oferă vederea de ansamblu. Patrimoniu UNESCO.', lat: 42.4247, lon: 18.7712 },
      { name: 'Perast', text: 'Sat baroc pe malul golfului, cu insulița Gospa od Škrpjela.', lat: 42.4867, lon: 18.6989 },
      { name: 'Budva', text: 'Oraș vechi pe o peninsulă și plajele Rivierei Budva.', lat: 42.2778, lon: 18.838 },
      { name: 'Sveti Stefan', text: 'Insuliță-sat legată de țărm printr-o fâșie de nisip.', lat: 42.2556, lon: 18.8917 },
      { name: 'Durmitor', text: 'Parc național cu munți, Lacul Negru și canionul râului Tara; patrimoniu UNESCO.', lat: 43.15, lon: 19.0833 },
      { name: 'Lacul Skadar', text: 'Cel mai mare lac din Balcani, parc național, cu sate de pescari și multe specii de păsări.', lat: 42.2333, lon: 19.15 },
    ],
    climate: ['kotor'],
    bestTime: {
      summary: 'Iunie și septembrie pentru mare; mai și octombrie pentru circuite. Iarna, zona golfului Kotor este printre cele mai ploioase din Europa.',
      best: [6, 9], good: [5, 7, 8, 10],
      advice: [
        { type: 'plaja', when: 'iunie – septembrie', text: 'Marea Adriatică este caldă din iunie până la sfârșitul lui septembrie.' },
        { type: 'circuit', when: 'mai – iunie, septembrie – octombrie', text: 'Vizitele în orașele vechi sunt mai plăcute fără căldura și mulțimea din plin sezon.' },
        { type: 'munte', when: 'iunie – septembrie', text: 'Durmitor are drumeții vara; iarna se schiază la Žabljak.' },
      ],
      crowds: 'Iulie și august sunt foarte aglomerate pe Riviera Budva; navele de croazieră aglomerează Kotorul în zilele cu escale.',
    },
    map: { code: 'MNE', bounds: [18.3, 41.8, 20.4, 43.6] },
    sources: [{ label: 'Montenegro.travel (oficiul național de turism)', url: 'https://montenegro.travel/' }, unesco],
  },
  {
    slug: 'iordania', name: 'Iordania', tagline: 'Petra, deșertul Wadi Rum și Marea Moartă.',
    description: [
      'Iordania se vizitează de obicei într-un circuit de o săptămână: Amman, Jerash, Petra, Wadi Rum și Marea Moartă.',
      'Petra, orașul sculptat în stâncă, este motivul principal al călătoriei; merită cel puțin o zi întreagă.',
    ],
    types: ['circuit', 'exotic'],
    highlights: [
      { name: 'Petra', text: 'Orașul nabateean sculptat în stâncă: defileul Siq, Al-Khazneh și Mănăstirea (Ad Deir). Patrimoniu UNESCO.', lat: 30.3285, lon: 35.4444 },
      { name: 'Wadi Rum', text: 'Deșert cu stânci de gresie și nisip roșu; ture cu jeep-ul și nopți în tabere.', lat: 29.5759, lon: 35.4208 },
      { name: 'Marea Moartă', text: 'Cel mai jos punct de pe uscat; apa foarte sărată te ține la suprafață.', lat: 31.559, lon: 35.4732 },
      { name: 'Jerash', text: 'Unul dintre cele mai bine păstrate orașe romane din Orientul Mijlociu.', lat: 32.2808, lon: 35.8912 },
      { name: 'Amman', text: 'Citadela de pe dealul Jabal al-Qal’a și teatrul roman din centru.', lat: 31.9539, lon: 35.9349 },
      { name: 'Aqaba', text: 'Port la Marea Roșie, cu recife bune pentru snorkeling.', lat: 29.5321, lon: 35.0063 },
    ],
    climate: ['petra'],
    bestTime: {
      summary: 'Martie–mai și septembrie–noiembrie. Vara, Petra și Wadi Rum sunt foarte calde; iarna poate fi frig la Petra și Amman.',
      best: [3, 4, 5, 10, 11], good: [9],
      advice: [
        { type: 'circuit', when: 'martie – mai, octombrie – noiembrie', text: 'La Petra se merge mult pe jos, adesea la soare; temperaturile moderate contează.' },
        { type: 'exotic', when: 'octombrie – aprilie', text: 'Pentru Marea Moartă și Aqaba, unde vara aerul trece frecvent de 35–40 °C.' },
      ],
      crowds: 'Primăvara și toamna sunt sezonul principal, cu mai mulți vizitatori la Petra.',
    },
    map: { code: 'JOR', bounds: [34.6, 29.0, 39.4, 33.4] },
    sources: [{ label: 'Visit Jordan (oficiul național de turism)', url: 'https://international.visitjordan.com/' }, unesco],
  },
  {
    slug: 'franta', name: 'Franța', tagline: 'Paris, castele și coasta de azur.',
    description: [
      'Parisul este cea mai cerută destinație de city break din Franța, dar țara se potrivește și pentru circuite: castelele de pe Valea Loarei, Normandia, Alsacia.',
      'În sud, Coasta de Azur combină plaja cu orașe precum Nisa, Cannes și, alături, Monaco.',
    ],
    types: ['city-break', 'circuit', 'plaja'],
    highlights: [
      { name: 'Paris', text: 'Turnul Eiffel, Luvrul, Notre-Dame și malurile Senei.', lat: 48.8584, lon: 2.2945 },
      { name: 'Versailles', text: 'Palatul regal și grădinile lui, la sud-vest de Paris; patrimoniu UNESCO.', lat: 48.8049, lon: 2.1204 },
      { name: 'Valea Loarei', text: 'Castele renascentiste, precum Chambord și Chenonceau.', lat: 47.3249, lon: 1.0703 },
      { name: 'Mont-Saint-Michel', text: 'Abație pe o insulă de stâncă, înconjurată de maree.', lat: 48.6361, lon: -1.5115 },
      { name: 'Strasbourg', text: 'Catedrala gotică și cartierul Petite France, în Alsacia.', lat: 48.5818, lon: 7.751 },
      { name: 'Nisa', text: 'Promenade des Anglais și orașul vechi; Cannes și Monaco sunt aproape.', lat: 43.695, lon: 7.265 },
    ],
    climate: ['paris'],
    bestTime: {
      summary: 'Aprilie–iunie și septembrie–octombrie pentru Paris și circuite. Decembrie are târgurile de Crăciun, în special în Alsacia.',
      best: [5, 6, 9], good: [4, 7, 8, 10, 12],
      advice: [
        { type: 'city-break', when: 'aprilie – iunie, septembrie – octombrie', text: 'Parisul are veri calde, uneori cu valuri de căldură, și ierni reci și umede.' },
        { type: 'circuit', when: 'mai – septembrie', text: 'Grădinile castelelor de pe Valea Loarei sunt cele mai frumoase vara.' },
        { type: 'plaja', when: 'iunie – septembrie', text: 'Pentru Coasta de Azur; în august este foarte aglomerat.' },
      ],
      crowds: 'Vara și vacanțele școlare aduc cozi lungi la Luvru, Turnul Eiffel și Versailles.',
    },
    map: { code: 'FRA', bounds: [-5.2, 41.3, 9.6, 51.2] },
    sources: [{ label: 'France.fr (portalul oficial de turism)', url: 'https://www.france.fr/' }, unesco],
  },
  {
    slug: 'cehia', name: 'Cehia', tagline: 'Praga, castele și stațiuni balneare.',
    description: [
      'Praga este una dintre cele mai frumoase capitale ale Europei pentru un city break de 3–4 zile, cu centrul istoric aproape intact.',
      'În afara capitalei: orașul medieval Český Krumlov, stațiunea balneară Karlovy Vary și Kutná Hora.',
    ],
    types: ['city-break', 'circuit', 'balnear'],
    highlights: [
      { name: 'Praga', text: 'Podul Carol, Castelul Praga și Orașul Vechi cu ceasul astronomic; centrul istoric este patrimoniu UNESCO.', lat: 50.0865, lon: 14.4114 },
      { name: 'Český Krumlov', text: 'Oraș medieval într-o buclă a râului Vltava, cu un castel mare; patrimoniu UNESCO.', lat: 48.8127, lon: 14.3175 },
      { name: 'Karlovy Vary', text: 'Stațiune balneară cu colonade și izvoare termale.', lat: 50.2319, lon: 12.872 },
      { name: 'Kutná Hora', text: 'Catedrala Sfânta Barbara și osuarul din Sedlec; patrimoniu UNESCO.', lat: 49.9484, lon: 15.2682 },
      { name: 'Brno', text: 'Al doilea oraș al țării, cu Vila Tugendhat, patrimoniu UNESCO.', lat: 49.1951, lon: 16.6068 },
      { name: 'Elveția Boemiei', text: 'Parc național cu formațiuni de gresie și arcada naturală Pravčická brána.', lat: 50.882, lon: 14.281 },
    ],
    climate: ['praga'],
    bestTime: {
      summary: 'Mai–iunie și septembrie: vreme plăcută pentru plimbări. Decembrie are târgurile de Crăciun, dar e frig.',
      best: [5, 6, 9], good: [4, 7, 8, 10, 12],
      advice: [
        { type: 'city-break', when: 'aprilie – iunie, septembrie – octombrie, decembrie', text: 'Iernile sunt reci, cu temperaturi în jur de 0 °C; vara e caldă, cu averse.' },
        { type: 'balnear', when: 'tot anul', text: 'Stațiunile balneare funcționează în toate anotimpurile.' },
      ],
      crowds: 'Centrul Pragăi este foarte aglomerat vara, la sfârșit de săptămână și în perioada târgurilor de Crăciun.',
    },
    map: { code: 'CZE', bounds: [12.0, 48.4, 18.9, 51.2] },
    sources: [{ label: 'Visit Czechia (agenția națională de turism)', url: 'https://www.visitczechia.com/' }, unesco],
  },
  {
    slug: 'regatul-unit', name: 'Regatul Unit', tagline: 'Londra, orașe universitare și Scoția.',
    description: [
      'Londra este destinația principală de city break, cu muzee mari cu intrare gratuită, parcuri și cartiere foarte diferite între ele.',
      'Pentru o călătorie mai lungă: Oxford, Bath, Stonehenge sau Edinburgh. Pentru intrare, cetățenii UE au nevoie de autorizația electronică ETA.',
    ],
    types: ['city-break', 'circuit'],
    highlights: [
      { name: 'Londra', text: 'Turnul Londrei, Tower Bridge, British Museum și parcurile regale.', lat: 51.5055, lon: -0.0754 },
      { name: 'Oxford', text: 'Colegiile universității și Biblioteca Bodleiană.', lat: 51.752, lon: -1.2577 },
      { name: 'Stonehenge', text: 'Monument megalitic preistoric în câmpia Salisbury; patrimoniu UNESCO.', lat: 51.1789, lon: -1.8262 },
      { name: 'Bath', text: 'Băile romane și arhitectura georgiană; patrimoniu UNESCO.', lat: 51.3811, lon: -2.359 },
      { name: 'Edinburgh', text: 'Castelul de pe stâncă și Royal Mile, în capitala Scoției.', lat: 55.9486, lon: -3.1999 },
      { name: 'Lake District', text: 'Lacuri și munți în nord-vestul Angliei; parc național și patrimoniu UNESCO.', lat: 54.4609, lon: -3.0886 },
    ],
    climate: ['londra'],
    bestTime: {
      summary: 'Mai–septembrie, cu zile lungi și temperaturi plăcute; ploaia poate apărea în orice lună. Decembrie e potrivit pentru atmosfera de sărbători.',
      best: [5, 6, 7, 8, 9], good: [4, 10, 12],
      advice: [
        { type: 'city-break', when: 'aprilie – octombrie, decembrie', text: 'Londra are ierni blânde și umede și veri moderate; o umbrelă este utilă tot anul.' },
        { type: 'circuit', when: 'mai – septembrie', text: 'În Scoția și Lake District, vremea este mai rece și mai schimbătoare decât în sud.' },
      ],
      crowds: 'Iulie, august și sărbătorile de iarnă sunt cele mai aglomerate perioade în Londra și Edinburgh (unde în august are loc festivalul).',
    },
    map: { code: 'GBR', bounds: [-8.7, 49.8, 2.0, 59.0] },
    sources: [{ label: 'VisitBritain (agenția națională de turism)', url: 'https://www.visitbritain.com/' }, unesco],
  },
  {
    slug: 'romania', name: 'România', tagline: 'Marea Neagră, Carpații și stațiunile balneare.',
    description: [
      'În România se poate alege între litoral, munte și stațiuni balneare, cu cazare și transport propriu sau cu pachete complete.',
      'Valea Prahovei și Poiana Brașov au sezon atât iarna, pentru schi, cât și vara, pentru drumeții; Băile Felix funcționează tot anul.',
    ],
    types: ['plaja', 'munte', 'balnear', 'circuit'],
    highlights: [
      { name: 'Castelul Peleș, Sinaia', text: 'Fostă reședință regală, la poalele Munților Bucegi.', lat: 45.36, lon: 25.5426 },
      { name: 'Brașov și Poiana Brașov', text: 'Centrul vechi cu Biserica Neagră; la 12 km, stațiunea Poiana Brașov, pentru schi.', lat: 45.6427, lon: 25.5887 },
      { name: 'Delta Dunării', text: 'Rezervație a biosferei, cu canale, lacuri și sute de specii de păsări; patrimoniu UNESCO.', lat: 45.08, lon: 29.25 },
      { name: 'Sighișoara', text: 'Cetate medievală locuită și astăzi; patrimoniu UNESCO.', lat: 46.2197, lon: 24.7964 },
      { name: 'Mănăstirile din Bucovina', text: 'Biserici cu fresce exterioare, precum Voroneț și Sucevița; patrimoniu UNESCO.', lat: 47.517, lon: 25.864 },
      { name: 'Mamaia', text: 'Stațiune între Marea Neagră și lacul Siutghiol, lângă Constanța.', lat: 44.247, lon: 28.62 },
      { name: 'Băile Felix', text: 'Stațiune balneară cu ape termale, lângă Oradea.', lat: 46.9989, lon: 21.985 },
    ],
    climate: ['mamaia'],
    bestTime: {
      summary: 'Pentru litoral, iulie și august (iunie și septembrie sunt mai liniștite). Pentru munte, ianuarie–februarie pentru schi și iunie–septembrie pentru drumeții.',
      best: [7, 8], good: [1, 2, 6, 9],
      advice: [
        { type: 'plaja', when: 'iunie – septembrie', text: 'Marea Neagră se încălzește peste 20 °C abia de la sfârșitul lui iunie; în iulie și august ajunge la 24–25 °C.' },
        { type: 'munte', when: 'decembrie – martie (schi), iunie – septembrie (drumeții)', text: 'Pe Valea Prahovei zăpada depinde de an; la altitudine mare sezonul de schi ține mai mult.' },
        { type: 'balnear', when: 'tot anul', text: 'Tratamentele cu ape termale de la Băile Felix funcționează în toate anotimpurile.' },
      ],
      crowds: 'Litoralul e plin în iulie–august și la 1 Mai; Valea Prahovei, de Crăciun, de Revelion și în weekendurile de iarnă.',
    },
    map: { code: 'ROU', bounds: [20.1, 43.5, 29.9, 48.4] },
    sources: [{ label: 'Romania.travel (portalul oficial de turism)', url: 'https://romania.travel/' }, unesco],
  },
  {
    slug: 'bulgaria', name: 'Bulgaria', tagline: 'Litoral aproape de casă, mănăstiri și munți.',
    description: [
      'Bulgaria este destinația de litoral cea mai apropiată de România, ușor de ajuns cu autocarul sau cu mașina: Nisipurile de Aur, Albena, Nesebăr.',
      'În interior: Mănăstirea Rila, Plovdiv și stațiunile de schi Bansko și Borovets.',
    ],
    types: ['plaja', 'munte', 'circuit'],
    highlights: [
      { name: 'Nisipurile de Aur', text: 'Stațiune cu plajă lată de nisip, la nord de Varna, lângă un parc natural cu același nume.', lat: 43.2847, lon: 28.0419 },
      { name: 'Varna', text: 'Catedrala Adormirea Maicii Domnului, Muzeul de Arheologie și grădina de pe malul mării.', lat: 43.2047, lon: 27.9105 },
      { name: 'Nesebăr', text: 'Oraș vechi pe o peninsulă, cu biserici medievale; patrimoniu UNESCO.', lat: 42.659, lon: 27.736 },
      { name: 'Mănăstirea Rila', text: 'Cea mai mare mănăstire din Bulgaria, în munții Rila; patrimoniu UNESCO.', lat: 42.1336, lon: 23.3403 },
      { name: 'Plovdiv', text: 'Teatrul roman și casele din orașul vechi.', lat: 42.1466, lon: 24.751 },
      { name: 'Veliko Tărnovo', text: 'Fostă capitală medievală, cu cetatea Țarevets.', lat: 43.0757, lon: 25.6172 },
      { name: 'Bansko', text: 'Stațiune de schi la poalele munților Pirin.', lat: 41.8383, lon: 23.4885 },
    ],
    climate: ['nisipurile-de-aur'],
    bestTime: {
      summary: 'Pentru litoral, iulie și august, cu iunie și septembrie ca variante mai liniștite și adesea mai ieftine. Pentru schi, ianuarie–februarie.',
      best: [7, 8], good: [1, 2, 6, 9],
      advice: [
        { type: 'plaja', when: 'iunie – septembrie', text: 'Clima de pe litoralul bulgăresc e asemănătoare cu cea din Mamaia; apa e cea mai caldă în iulie și august.' },
        { type: 'munte', when: 'decembrie – martie', text: 'Bansko are cel mai lung sezon de schi din țară.' },
        { type: 'circuit', when: 'mai – iunie, septembrie – octombrie', text: 'Pentru Rila, Plovdiv și Veliko Tărnovo, fără căldura verii.' },
      ],
      crowds: 'Iulie și august sunt cele mai aglomerate luni pe litoral; în afara sezonului multe hoteluri sunt închise.',
    },
    map: { code: 'BGR', bounds: [22.2, 41.1, 28.8, 44.4] },
    sources: [{ label: 'Bulgariatravel.org (portalul oficial de turism)', url: 'https://bulgariatravel.org/' }, unesco],
  },
];

export const countryBySlug = (slug: string) => countries.find(c => c.slug === slug);
export const countryHref = (slug: string) => `/destinatii/${slug}/`;
