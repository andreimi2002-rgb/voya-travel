/**
 * Destinațiile reale folosite de catalogul demonstrativ (0.2.1).
 * `query` = căutarea pe Wikimedia Commons; `file` = fișier ales manual după verificare vizuală
 * (are prioritate față de căutare). Descrierile sunt generale, fără afirmații comerciale.
 */
export type DemoDestination = {
  id: string;
  name: string;
  country: string;
  region?: string;
  description: string;
  query: string;
  /** Fișier Commons ales explicit (are prioritate). */
  file?: string;
  /** Articolul de pe Wikipedia (en) din ale cărui imagini se alege, fără motorul de căutare Commons. */
  wiki?: string;
};

export const demoDestinations: DemoDestination[] = [
  // Sejururi charter
  { id: 'creta', name: 'Creta', country: 'Grecia', region: 'Chania', description: 'Cea mai mare insulă a Greciei, cu plaje lungi, sate tradiționale și portul venețian din Chania.', query: 'Chania old harbour' },
  { id: 'rodos', name: 'Rodos', country: 'Grecia', region: 'Dodecanez', description: 'Insulă cu orașul medieval al cavalerilor și satul alb Lindos, deasupra mării.', query: 'Lindos Rhodes' },
  { id: 'corfu', name: 'Corfu', country: 'Grecia', region: 'Insulele Ionice', description: 'Insulă verde, cu golfuri adăpostite și un oraș vechi cu influențe venețiene.', query: 'Paleokastritsa Corfu' },
  { id: 'zakynthos', name: 'Zakynthos', country: 'Grecia', region: 'Insulele Ionice', description: 'Faleze calcaroase, ape turcoaz și plaje accesibile cu barca.', query: 'Zakynthos coast', wiki: 'Zakynthos' },
  { id: 'antalya', name: 'Antalya', country: 'Turcia', region: 'Riviera Turcească', description: 'Riviera turcească, cu centrul vechi Kaleiçi și plaje pe coasta Mediteranei.', query: 'Antalya Kaleici harbour', wiki: 'Antalya' },
  { id: 'bodrum', name: 'Bodrum', country: 'Turcia', region: 'Marea Egee', description: 'Stațiune pe coasta Egeei, cu castelul Sfântul Petru și golfuri liniștite.', query: 'Bodrum castle', wiki: 'Bodrum' },
  { id: 'hurghada', name: 'Hurghada', country: 'Egipt', region: 'Marea Roșie', description: 'Stațiune la Marea Roșie, cunoscută pentru recifele de corali.', query: 'Hurghada Red Sea beach', file: 'File:Hurghada beach 01.JPG' },
  { id: 'sharm-el-sheikh', name: 'Sharm el-Sheikh', country: 'Egipt', region: 'Sinai', description: 'Stațiune în sudul peninsulei Sinai, între deșert și recifele Mării Roșii.', query: 'Sharm el-Sheikh coast', wiki: 'Sharm El Sheikh' },
  { id: 'mallorca', name: 'Mallorca', country: 'Spania', region: 'Insulele Baleare', description: 'Cea mai mare insulă din Baleare, cu golfuri mici (cala) și orașul Palma.', query: 'Mallorca cala' },
  { id: 'tenerife', name: 'Tenerife', country: 'Spania', region: 'Insulele Canare', description: 'Insulă vulcanică dominată de vulcanul Teide, cu climă blândă tot anul.', query: 'Teide Tenerife', wiki: 'Tenerife' },

  // Circuite
  { id: 'roma', name: 'Roma', country: 'Italia', description: 'Capitala Italiei, cu Colosseumul, Forumul Roman și Vaticanul.', query: 'Colosseum Rome' },
  { id: 'florenta', name: 'Florența', country: 'Italia', region: 'Toscana', description: 'Orașul Renașterii, cu Domul Santa Maria del Fiore și Galeriile Uffizi.', query: 'Florence cathedral panorama' },
  { id: 'venetia', name: 'Veneția', country: 'Italia', description: 'Oraș construit pe lagună, cu Canal Grande și Piața San Marco.', query: 'Venice Grand Canal' },
  { id: 'sevilla', name: 'Sevilla', country: 'Spania', region: 'Andaluzia', description: 'Capitala Andaluziei, cu Catedrala, Giralda și Plaza de España.', query: 'Plaza de España Seville' },
  { id: 'granada', name: 'Granada', country: 'Spania', region: 'Andaluzia', description: 'Oraș dominat de palatul Alhambra, la poalele Sierrei Nevada.', query: 'Alhambra Granada' },
  { id: 'atena', name: 'Atena', country: 'Grecia', description: 'Capitala Greciei, cu Acropola și cartierul Plaka.', query: 'Acropolis Athens', wiki: 'Athens' },
  { id: 'meteora', name: 'Meteora', country: 'Grecia', region: 'Tesalia', description: 'Mănăstiri construite pe stânci înalte, patrimoniu UNESCO.', query: 'Meteora monasteries' },
  { id: 'istanbul', name: 'Istanbul', country: 'Turcia', description: 'Oraș între Europa și Asia, cu Hagia Sofia, Moscheea Albastră și Bosforul.', query: 'Hagia Sophia Istanbul', wiki: 'Istanbul' },
  { id: 'capadocia', name: 'Capadocia', country: 'Turcia', description: 'Regiune cu formațiuni stâncoase, orașe subterane și zboruri cu balonul.', query: 'Cappadocia Goreme', wiki: 'Cappadocia' },
  { id: 'lisabona', name: 'Lisabona', country: 'Portugalia', description: 'Capitala Portugaliei, construită pe coline, cu cartierul Alfama și tramvaiele galbene.', query: 'Lisbon Alfama view' },
  { id: 'porto', name: 'Porto', country: 'Portugalia', description: 'Oraș pe malul râului Douro, cu cartierul Ribeira și cramele de vin Porto.', query: 'Porto Ribeira Douro' },
  { id: 'marrakech', name: 'Marrakech', country: 'Maroc', description: 'Oraș imperial, cu piața Jemaa el-Fna și moscheea Koutoubia.', query: 'Koutoubia Marrakech', wiki: 'Marrakesh' },
  { id: 'fes', name: 'Fes', country: 'Maroc', description: 'Oraș imperial cu una dintre cele mai vechi medine din lume.', query: 'Fes medina', wiki: 'Fez, Morocco' },
  { id: 'dubrovnik', name: 'Dubrovnik', country: 'Croația', description: 'Oraș fortificat pe coasta dalmată, cu ziduri medievale deasupra Adriaticii.', query: 'Dubrovnik old town walls' },
  { id: 'kotor', name: 'Kotor', country: 'Muntenegru', description: 'Oraș vechi la capătul unui golf adânc, înconjurat de munți.', query: 'Bay of Kotor' },
  { id: 'valea-loarei', name: 'Valea Loarei', country: 'Franța', description: 'Regiune cu castele renascentiste, între care Chambord și Chenonceau.', query: 'Chateau de Chambord' },
  { id: 'petra', name: 'Petra', country: 'Iordania', description: 'Oraș nabateean sculptat în stâncă, patrimoniu UNESCO.', query: 'Petra Treasury', file: 'File:Al-Khazneh 2, Petra, Jordan.jpg' },
  { id: 'wadi-rum', name: 'Wadi Rum', country: 'Iordania', description: 'Deșert cu nisip roșu și formațiuni stâncoase spectaculoase.', query: 'Wadi Rum desert', wiki: 'Wadi Rum' },
  { id: 'taormina', name: 'Taormina', country: 'Italia', region: 'Sicilia', description: 'Oraș sicilian pe o terasă deasupra mării, cu un teatru antic și vedere spre Etna.', query: 'Taormina' },
  { id: 'palermo', name: 'Palermo', country: 'Italia', region: 'Sicilia', description: 'Capitala Siciliei, cu arhitectură arabo-normandă și piețe animate.', query: 'Palermo cathedral' },

  // City break
  { id: 'paris', name: 'Paris', country: 'Franța', description: 'Capitala Franței, cu Turnul Eiffel, Luvrul și malurile Senei.', query: 'Eiffel Tower Paris', wiki: 'Paris' },
  { id: 'barcelona', name: 'Barcelona', country: 'Spania', region: 'Catalonia', description: 'Oraș mediteranean cu arhitectura lui Gaudí și Cartierul Gotic.', query: 'Barcelona skyline panorama', wiki: 'Barcelona' },
  { id: 'viena', name: 'Viena', country: 'Austria', description: 'Capitala Austriei, cu palate imperiale, muzee și cafenele vieneze.', query: 'Schönbrunn Palace', wiki: 'Vienna' },
  { id: 'praga', name: 'Praga', country: 'Cehia', description: 'Oraș cu centru istoric medieval, Podul Carol și Castelul Praga.', query: 'Charles Bridge Prague' },
  { id: 'budapesta', name: 'Budapesta', country: 'Ungaria', description: 'Capitala Ungariei, pe malurile Dunării, cu Parlamentul și băile termale.', query: 'Hungarian Parliament Building Danube', wiki: 'Budapest' },
  { id: 'londra', name: 'Londra', country: 'Regatul Unit', description: 'Capitala Regatului Unit, cu Tower Bridge, muzee și parcuri mari.', query: 'Tower Bridge London' },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Țările de Jos', description: 'Oraș al canalelor, cu case înguste și muzee celebre.', query: 'Amsterdam canal houses' },

  // Cazări individuale (România, Bulgaria, Grecia)
  { id: 'mamaia', name: 'Mamaia', country: 'România', region: 'Litoralul Mării Negre', description: 'Stațiune pe o fâșie de nisip între Marea Neagră și lacul Siutghiol.', query: 'Mamaia beach' },
  { id: 'poiana-brasov', name: 'Poiana Brașov', country: 'România', region: 'Brașov', description: 'Stațiune montană lângă Brașov, pentru schi iarna și drumeții vara.', query: 'Poiana Brasov', wiki: 'Poiana Brașov' },
  { id: 'sinaia', name: 'Sinaia', country: 'România', region: 'Valea Prahovei', description: 'Stațiune pe Valea Prahovei, cu Castelul Peleș și acces în Munții Bucegi.', query: 'Peles Castle Sinaia', wiki: 'Sinaia' },
  { id: 'baile-felix', name: 'Băile Felix', country: 'România', region: 'Bihor', description: 'Stațiune balneară lângă Oradea, cu ape termale.', query: 'Baile Felix', wiki: 'Băile Felix' },
  { id: 'nisipurile-de-aur', name: 'Nisipurile de Aur', country: 'Bulgaria', region: 'Varna', description: 'Stațiune pe litoralul bulgăresc, la nord de Varna, cu plajă lată de nisip.', query: 'Golden Sands Bulgaria beach', wiki: 'Golden Sands' },
  { id: 'albena', name: 'Albena', country: 'Bulgaria', region: 'Dobrici', description: 'Stațiune liniștită pe litoralul bulgăresc, potrivită pentru familii.', query: 'Albena beach', wiki: 'Albena' },
  { id: 'bansko', name: 'Bansko', country: 'Bulgaria', region: 'Munții Pirin', description: 'Stațiune montană la poalele Munților Pirin, cu centru vechi și pârtii de schi.', query: 'Bansko Pirin', wiki: 'Bansko' },
  { id: 'thassos', name: 'Thassos', country: 'Grecia', region: 'Macedonia de Est', description: 'Insulă verde din nordul Mării Egee, aproape de coasta continentală.', query: 'Thassos beach' },
  { id: 'halkidiki', name: 'Halkidiki', country: 'Grecia', region: 'Macedonia Centrală', description: 'Peninsulă cu trei „degete” (Kassandra, Sithonia, Athos) și plaje cu pini.', query: 'Halkidiki Sithonia beach' },
  { id: 'paralia-katerini', name: 'Paralia Katerini', country: 'Grecia', region: 'Riviera Olimpului', description: 'Stațiune pe Riviera Olimpului, cu plajă lungă și vedere spre Muntele Olimp.', query: 'Paralia Katerinis', wiki: 'Paralia Katerinis' },
];
