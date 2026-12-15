/**
 * Adaptor CSV pentru tarife (oferte). Furnizorii trimit des liste de plecări și prețuri în CSV/Excel,
 * cu denumiri de coloane, separatoare și formate proprii. O „mapare de coloane” per furnizor
 * traduce fișierul în ofertele modelului universal.
 */
import type { Availability, Offer } from '../model.ts';
import { normalizeCurrency, normalizeDate, parseDecimal, slugify } from '../normalize.ts';
import type { ImportContext, ImportIssue, ImportResult, SourceAdapter } from './types.ts';

/** Parser CSV conform RFC 4180 (ghilimele, ghilimele dublate, separator în câmp, rânduri noi în câmp). */
export function parseCsv(text: string, delimiter?: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = delimiter ?? (firstLine.split(';').length > firstLine.split(',').length ? ';' : ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === sep) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(f => f.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some(f => f.trim() !== '')) rows.push(row);
  return rows;
}

/** Numele coloanelor din fișierul furnizorului pentru fiecare câmp al ofertei. */
export type OfferColumnMap = {
  externalId: string;
  packageId: string;
  departureDate: string;
  returnDate: string;
  departureCity?: string;
  adults: string;
  childrenAges?: string;
  price: string;
  currency: string;
  priceBasis: string;
  availability: string;
  expiresAt: string;
};

export type CsvOfferOptions = {
  columns: OfferColumnMap;
  /** Prefix pentru id-urile pachetelor VOYA (ex. „demo-” sau codul furnizorului). */
  packageIdPrefix?: string;
  /** Traducerea valorilor de disponibilitate ale furnizorului (ex. „DA” → confirmed). */
  availabilityMap?: Record<string, Availability>;
  delimiter?: string;
  /** Prețurile includ taxele (implicit da). */
  taxesIncluded?: boolean;
};

const defaultAvailability: Record<string, Availability> = {
  'confirmed': 'confirmed', 'disponibil': 'confirmed', 'da': 'confirmed', 'available': 'confirmed', 'ok': 'confirmed',
  'on-request': 'on-request', 'la cerere': 'on-request', 'request': 'on-request', 'rq': 'on-request',
  'sold-out': 'sold-out', 'epuizat': 'sold-out', 'stop sales': 'sold-out', 'nu': 'sold-out',
  'unknown': 'unknown', 'necunoscut': 'unknown',
};

export function csvOfferAdapter(options: CsvOfferOptions): SourceAdapter<string> {
  return {
    channel: 'csv',
    parse(input: string, ctx: ImportContext): ImportResult {
      const issues: ImportIssue[] = [];
      const rows = parseCsv(input, options.delimiter);
      if (rows.length < 2) return { catalog: { offers: [] }, issues: [{ message: 'Fișierul nu conține date.' }] };
      const header = rows[0].map(h => h.trim());
      const col = (name: string | undefined) => (name ? header.indexOf(name) : -1);
      const missing = Object.entries(options.columns).filter(([, name]) => name && col(name) === -1).map(([, name]) => name);
      if (missing.length) return { catalog: { offers: [] }, issues: [{ message: `Coloane lipsă: ${missing.join(', ')}.` }] };

      const availMap = { ...defaultAvailability, ...options.availabilityMap };
      const offers: Offer[] = [];
      rows.slice(1).forEach((cells, i) => {
        const row = i + 2; // numerotare ca în Excel (antetul e rândul 1)
        const get = (name: string | undefined) => (col(name) >= 0 ? (cells[col(name)] ?? '').trim() : '');
        const fail = (field: string, message: string) => { issues.push({ row, field, message }); };

        const externalId = get(options.columns.externalId);
        const departureDate = normalizeDate(get(options.columns.departureDate));
        const returnDate = normalizeDate(get(options.columns.returnDate));
        const amount = parseDecimal(get(options.columns.price));
        const currency = normalizeCurrency(get(options.columns.currency));
        const adults = Number(get(options.columns.adults));
        const basisRaw = get(options.columns.priceBasis).toLowerCase();
        const basis = ['per-person', 'pp', 'per persoana', 'persoana'].includes(basisRaw) ? 'per-person'
          : ['total', 'camera', 'room'].includes(basisRaw) ? 'total' : null;
        const availRaw = get(options.columns.availability).toLowerCase();
        const availability: Availability | undefined = availMap[availRaw];
        const expiresRaw = get(options.columns.expiresAt);
        const expiresDate = normalizeDate(expiresRaw);
        const expiresAt = expiresDate ? `${expiresDate}T23:59:59Z` : (!Number.isNaN(Date.parse(expiresRaw)) ? new Date(expiresRaw).toISOString() : null);
        const agesRaw = get(options.columns.childrenAges);
        const childrenAges = agesRaw ? agesRaw.split(/[|/ ]+/).filter(Boolean).map(Number) : [];

        let ok = true;
        if (!externalId) { fail('externalId', 'Lipsește codul ofertei.'); ok = false; }
        if (!departureDate || !returnDate) { fail('dates', 'Date de plecare/întoarcere invalide.'); ok = false; }
        if (amount === null || amount <= 0) { fail('price', 'Preț invalid.'); ok = false; }
        if (!currency) { fail('currency', 'Monedă necunoscută.'); ok = false; }
        if (!Number.isInteger(adults) || adults < 1) { fail('adults', 'Număr de adulți invalid.'); ok = false; }
        if (!basis) { fail('priceBasis', 'Baza de preț trebuie să fie per persoană sau total.'); ok = false; }
        if (!availability) { fail('availability', `Disponibilitate necunoscută: „${availRaw}”.`); ok = false; }
        if (!expiresAt) { fail('expiresAt', 'Dată de expirare invalidă.'); ok = false; }
        if (childrenAges.some(a => !Number.isInteger(a))) { fail('childrenAges', 'Vârste ale copiilor invalide.'); ok = false; }
        if (!ok) return;

        offers.push({
          id: `${ctx.supplierId}-${slugify(externalId)}`,
          origin: ctx.origin,
          packageId: `${options.packageIdPrefix ?? ''}${get(options.columns.packageId)}`,
          source: { supplierId: ctx.supplierId, externalId, channel: 'csv', importedAt: ctx.importedAt },
          departureDate: departureDate!, returnDate: returnDate!,
          departureCity: get(options.columns.departureCity) || null,
          occupancy: { adults, childrenAges },
          price: { amount: amount!, currency: currency!, basis: basis!, taxesIncluded: options.taxesIncluded ?? true },
          availability: availability!,
          // Momentul importului este momentul verificării tarifului primit.
          verifiedAt: ctx.importedAt,
          expiresAt: expiresAt!,
        });
      });
      return { catalog: { offers }, issues };
    },
  };
}
