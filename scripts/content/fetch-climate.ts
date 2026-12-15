/**
 * Calculează O SINGURĂ DATĂ mediile lunare de vreme pentru paginile de destinație (0.2.5) și le salvează în
 * `src/data/countries/climate.generated.json`. Site-ul nu face niciun apel la vizită.
 *
 * Surse (gratuite, fără cheie API):
 * - aer: reanaliza ERA5-Land pentru temperaturi (~9 km, numai uscat) și ERA5 pentru precipitații (~25 km),
 *   Copernicus Climate Change Service, perioada de referință 1991–2020, prin API-ul de arhivă Open-Meteo;
 * - apă: temperatura la suprafața mării din API-ul marin Open-Meteo, media 2023–2025 (seria disponibilă e scurtă).
 * Datele Open-Meteo sunt sub licența CC BY 4.0, iar ERA5 sub licența Copernicus; ambele cer atribuire, afișată pe pagină.
 * API-ul gratuit Open-Meteo este pentru uz necomercial: rulăm scriptul numai în dezvoltare. Înainte de lansare,
 * condițiile se reconfirmă (vezi docs/DESTINATIONS.md).
 *
 * Rulare: node --experimental-strip-types scripts/content/fetch-climate.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { climateStations } from '../../src/data/countries/climate-stations.ts';

const OUT = new URL('../../src/data/countries/climate.generated.json', import.meta.url);
const AIR = { start: '1991-01-01', end: '2020-12-31' };
const SEA = { start: '2023-01-01', end: '2025-12-31' };

type Month = { tmax: number; tmin: number; precip: number; rainyDays: number; sea?: number };

const round1 = (n: number) => Math.round(n * 10) / 10;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function getJson(url: string): Promise<any> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    const body = await res.text();
    // Limita zilnică: ne oprim (rezultatele deja calculate rămân în cache).
    if (attempt >= 12 || /Daily/i.test(body)) throw new Error(`${res.status} ${body} — ${url}`);
    // Limitele pe minut și pe oră ale API-ului gratuit: așteptăm și reîncercăm.
    const wait = res.status !== 429 ? 5000 * attempt : /Hourly/i.test(body) ? 10 * 60_000 : 65_000;
    console.log(`Limită API (${res.status}); reîncerc peste ${Math.round(wait / 60_000) || 1} min.`);
    await sleep(wait);
  }
}

const base = (lat: number, lon: number, daily: string, model: string) =>
  `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${AIR.start}&end_date=${AIR.end}&daily=${daily}&models=${model}&timezone=UTC`;

async function air(lat: number, lon: number) {
  // Temperaturile: ERA5-Land (~9 km, numai uscat), mai fidel pe coastă decât ERA5.
  const temps = await getJson(base(lat, lon, 'temperature_2m_max,temperature_2m_min', 'era5_land'));
  await sleep(20_000);
  // Precipitațiile: ERA5 (~25 km); ERA5-Land nu le oferă în acest API.
  const rain = await getJson(base(lat, lon, 'precipitation_sum', 'era5'));
  const acc = Array.from({ length: 12 }, () => ({ tmax: 0, tmin: 0, n: 0, precip: 0, rainy: 0, pn: 0 }));
  temps.daily.time.forEach((t: string, i: number) => {
    const tmax = temps.daily.temperature_2m_max[i], tmin = temps.daily.temperature_2m_min[i];
    if (tmax == null || tmin == null) return;
    const m = acc[Number(t.slice(5, 7)) - 1];
    m.tmax += tmax; m.tmin += tmin; m.n++;
  });
  rain.daily.time.forEach((t: string, i: number) => {
    const p = rain.daily.precipitation_sum[i];
    if (p == null) return;
    const m = acc[Number(t.slice(5, 7)) - 1];
    m.precip += p; m.pn++; if (p >= 1) m.rainy++;
  });
  if (acc.some(m => m.n < 600 || m.pn < 600)) throw new Error(`Serie incompletă pentru ${lat},${lon}`);
  const years = Number(AIR.end.slice(0, 4)) - Number(AIR.start.slice(0, 4)) + 1;
  return {
    elevation: Math.round(temps.elevation),
    months: acc.map(m => ({ tmax: round1(m.tmax / m.n), tmin: round1(m.tmin / m.n), precip: Math.round(m.precip / years), rainyDays: Math.round(m.rainy / years) })),
  };
}
async function sea(lat: number, lon: number) {
  const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&start_date=${SEA.start}&end_date=${SEA.end}`
    + '&hourly=sea_surface_temperature&timezone=UTC';
  const { hourly } = await getJson(url);
  const acc = Array.from({ length: 12 }, () => ({ sum: 0, n: 0 }));
  hourly.time.forEach((t: string, i: number) => {
    const v = hourly.sea_surface_temperature[i];
    if (v == null) return;
    const m = acc[Number(t.slice(5, 7)) - 1];
    m.sum += v; m.n++;
  });
  if (acc.some(m => m.n === 0)) throw new Error(`Temperatura apei incompletă pentru ${lat},${lon}`);
  return acc.map(m => round1(m.sum / m.n));
}

const stations: Record<string, { elevation: number; months: Month[] }> = {};
// Rezultatele intermediare se păstrează în afara repository-ului, ca o rulare întreruptă să poată fi reluată.
const CACHE = join(tmpdir(), 'voya-climate-cache');
mkdirSync(CACHE, { recursive: true });
for (const s of climateStations) {
  const cached = join(CACHE, `${s.id}.json`);
  if (existsSync(cached)) { stations[s.id] = JSON.parse(readFileSync(cached, 'utf8')); continue; }
  const a = await air(s.lat, s.lon);
  const seaTemps = s.sea ? await sea(s.sea.lat, s.sea.lon) : undefined;
  stations[s.id] = { elevation: a.elevation, months: a.months.map((m, i) => (seaTemps ? { ...m, sea: seaTemps[i] } : m)) };
  writeFileSync(cached, JSON.stringify(stations[s.id]));
  console.log(`${s.id}: iulie ${a.months[6].tmax}°/${a.months[6].tmin}°${seaTemps ? `, apa ${seaTemps[6]}°` : ''}`);
  await sleep(20_000);
}

writeFileSync(OUT, JSON.stringify({
  meta: {
    generatedAt: new Date().toISOString().slice(0, 10),
    air: { source: 'ERA5-Land (temperaturi) și ERA5 (precipitații), Copernicus Climate Change Service (C3S), prin Open-Meteo', period: '1991–2020', license: 'CC BY 4.0 (Open-Meteo); licența Copernicus (ERA5, ERA5-Land)' },
    sea: { source: 'Open-Meteo Marine Weather API', period: '2023–2025', license: 'CC BY 4.0' },
    generator: 'scripts/content/fetch-climate.ts',
  },
  stations,
}, null, 2) + '\n');
console.log(`Salvat: ${Object.keys(stations).length} puncte.`);
