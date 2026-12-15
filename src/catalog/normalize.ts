/**
 * Normalizarea valorilor primite de la furnizori (coduri, formate de dată și de număr diferite)
 * către valorile modelului universal. Returnează null când valoarea nu poate fi interpretată sigur.
 */
import type { Currency, ProductMealPlan, ProductTransport } from './model.ts';
import { parseIsoDate } from '../lib/dates.ts';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const mealPlanSynonyms: Record<string, ProductMealPlan> = {
  'ro': 'fara-masa', 'room only': 'fara-masa', 'fara masa': 'fara-masa', 'doar cazare': 'fara-masa', 'cazare': 'fara-masa',
  'bb': 'mic-dejun', 'mic dejun': 'mic-dejun', 'bed and breakfast': 'mic-dejun', 'bed breakfast': 'mic-dejun', 'breakfast': 'mic-dejun',
  'hb': 'demipensiune', 'demipensiune': 'demipensiune', 'half board': 'demipensiune',
  'fb': 'pensiune-completa', 'pensiune completa': 'pensiune-completa', 'full board': 'pensiune-completa',
  'ai': 'all-inclusive', 'all inclusive': 'all-inclusive', 'allinclusive': 'all-inclusive',
  'uai': 'ultra-all-inclusive', 'ultra all inclusive': 'ultra-all-inclusive', 'ultra ai': 'ultra-all-inclusive',
};

export function normalizeMealPlan(raw: string): ProductMealPlan | null {
  return mealPlanSynonyms[fold(raw)] ?? null;
}

const transportSynonyms: Record<string, ProductTransport> = {
  'avion': 'avion', 'zbor': 'avion', 'flight': 'avion', 'air': 'avion', 'plane': 'avion', 'charter': 'avion',
  'autocar': 'autocar', 'bus': 'autocar', 'coach': 'autocar', 'autocarul': 'autocar',
  'autoturism': 'autoturism', 'individual': 'autoturism', 'masina proprie': 'autoturism', 'own car': 'autoturism', 'car': 'autoturism',
  'tren': 'tren', 'train': 'tren',
  'fara transport': 'fara-transport', 'fara': 'fara-transport', 'none': 'fara-transport', 'no transport': 'fara-transport',
};

export function normalizeTransport(raw: string): ProductTransport | null {
  return transportSynonyms[fold(raw)] ?? null;
}

export function normalizeCurrency(raw: string): Currency | null {
  const v = fold(raw);
  if (v === 'ron' || v === 'lei' || v === 'leu') return 'RON';
  if (v === 'eur' || v === 'euro' || raw.trim() === '€') return 'EUR';
  return null;
}

/** Acceptă „1.234,50”, „1234.50”, „1 234,5”, „1234”. */
export function parseDecimal(raw: string): number | null {
  let s = raw.trim().replace(/[\s ]/g, '');
  if (!s || !/^-?[\d.,]+$/.test(s)) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else if (lastDot > lastComma && lastComma !== -1) s = s.replace(/,/g, '');
  else if (lastComma === -1 && (s.match(/\./g) ?? []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Acceptă AAAA-LL-ZZ, ZZ.LL.AAAA și ZZ/LL/AAAA; returnează AAAA-LL-ZZ sau null. */
export function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  let iso = s;
  const eu = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s);
  if (eu) iso = `${eu[3]}-${eu[2].padStart(2, '0')}-${eu[1].padStart(2, '0')}`;
  return parseIsoDate(iso) === null ? null : iso;
}

/** Identificator stabil, lizibil: „Hotel Mare & Soare” → „hotel-mare-soare”. */
export function slugify(raw: string): string {
  return fold(raw).replace(/\s+/g, '-');
}

/** Identificator global al unei înregistrări de furnizor. */
export const sourceKey = (supplierId: string, externalId: string) => `${supplierId}:${externalId}`;
