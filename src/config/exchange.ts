/**
 * Cursul de referință pentru comparațiile de buget (filtre). NU se folosește pentru prețuri afișate:
 * ofertele se arată în moneda lor. Se actualizează manual, din cursul oficial BNR.
 */
export const exchange = {
  /** Lei pentru 1 euro. */
  eurRon: 5.3452,
  date: '2026-12-15',
  source: 'Banca Națională a României (curs de referință, curs.bnr.ro/nbrfxrates.xml)',
} as const;
