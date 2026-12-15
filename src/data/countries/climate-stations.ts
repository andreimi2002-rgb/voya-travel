/**
 * Punctele de referință pentru vremea pe luni (0.2.5). Una sau două pe țară, acolo unde avem oferte.
 * `sea` = un punct pe mare din apropiere, pentru temperatura apei (lipsește la destinațiile fără mare).
 * Datele se calculează o singură dată cu `scripts/content/fetch-climate.ts` și se salvează în `climate.generated.json`.
 */
export type ClimateStation = {
  id: string;
  country: string;
  name: string;
  lat: number;
  lon: number;
  sea?: { lat: number; lon: number };
};

export const climateStations: readonly ClimateStation[] = [
  { id: 'creta', country: 'grecia', name: 'Chania, Creta', lat: 35.51, lon: 24.02, sea: { lat: 35.62, lon: 24.05 } },
  { id: 'atena', country: 'grecia', name: 'Atena', lat: 37.98, lon: 23.73 },
  { id: 'antalya', country: 'turcia', name: 'Antalya', lat: 36.89, lon: 30.71, sea: { lat: 36.78, lon: 30.75 } },
  { id: 'istanbul', country: 'turcia', name: 'Istanbul', lat: 41.01, lon: 28.98 },
  { id: 'hurghada', country: 'egipt', name: 'Hurghada', lat: 27.26, lon: 33.81, sea: { lat: 27.2, lon: 33.95 } },
  { id: 'mallorca', country: 'spania', name: 'Palma de Mallorca', lat: 39.57, lon: 2.65, sea: { lat: 39.45, lon: 2.65 } },
  { id: 'tenerife', country: 'spania', name: 'Sudul insulei Tenerife', lat: 28.06, lon: -16.73, sea: { lat: 28.0, lon: -16.8 } },
  { id: 'roma', country: 'italia', name: 'Roma', lat: 41.9, lon: 12.5 },
  { id: 'lisabona', country: 'portugalia', name: 'Lisabona', lat: 38.72, lon: -9.14, sea: { lat: 38.65, lon: -9.45 } },
  { id: 'marrakech', country: 'maroc', name: 'Marrakech', lat: 31.63, lon: -8.01 },
  { id: 'kotor', country: 'muntenegru', name: 'Golful Kotor', lat: 42.42, lon: 18.77, sea: { lat: 42.2, lon: 18.7 } },
  { id: 'petra', country: 'iordania', name: 'Petra', lat: 30.33, lon: 35.44 },
  { id: 'paris', country: 'franta', name: 'Paris', lat: 48.86, lon: 2.35 },
  { id: 'praga', country: 'cehia', name: 'Praga', lat: 50.08, lon: 14.44 },
  { id: 'londra', country: 'regatul-unit', name: 'Londra', lat: 51.51, lon: -0.13 },
  { id: 'mamaia', country: 'romania', name: 'Mamaia', lat: 44.25, lon: 28.62, sea: { lat: 44.25, lon: 28.8 } },
  { id: 'sinaia', country: 'romania', name: 'Sinaia', lat: 45.35, lon: 25.55 },
  { id: 'nisipurile-de-aur', country: 'bulgaria', name: 'Nisipurile de Aur', lat: 43.28, lon: 28.04, sea: { lat: 43.28, lon: 28.2 } },
];
