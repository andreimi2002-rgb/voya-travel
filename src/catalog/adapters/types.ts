/**
 * Contractul comun al surselor de date. Fiecare furnizor/canal (API, XML, JSON, CSV, manual)
 * are un adaptor care transformă datele brute în modelul universal; restul aplicației nu
 * cunoaște formatul furnizorului.
 *
 * Adaptoarele XML și API se scriu la primul furnizor real, pe baza documentației lui
 * (după contract și acces la mediul de test) — interfața de mai jos rămâne aceeași.
 */
import type { Catalog, DataOrigin, SourceChannel } from '../model.ts';

export type ImportContext = {
  supplierId: string;
  origin: DataOrigin;
  /** Momentul importului (ISO 8601). */
  importedAt: string;
};

export type ImportIssue = { row?: number; field?: string; message: string };

export type ImportResult = { catalog: Partial<Catalog>; issues: ImportIssue[] };

export interface SourceAdapter<Input> {
  readonly channel: SourceChannel;
  parse(input: Input, context: ImportContext): ImportResult;
}
