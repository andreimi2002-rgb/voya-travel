/**
 * Adaptor JSON pentru formatul universal VOYA (fișierele din catalog-data/ și exporturile
 * furnizorilor care acceptă acest format). Impune originea și furnizorul din context,
 * ca un fișier demo să nu poată fi marcat accidental drept comercial.
 */
import { catalogEntities, emptyCatalog } from '../model.ts';
import type { Catalog } from '../model.ts';
import type { ImportContext, ImportIssue, ImportResult, SourceAdapter } from './types.ts';

export const jsonAdapter: SourceAdapter<string> = {
  channel: 'json',
  parse(input: string, ctx: ImportContext): ImportResult {
    const issues: ImportIssue[] = [];
    let data: unknown;
    try {
      data = JSON.parse(input);
    } catch (e) {
      return { catalog: {}, issues: [{ message: `JSON invalid: ${(e as Error).message}` }] };
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { catalog: {}, issues: [{ message: 'Fișierul trebuie să conțină un obiect cu listele catalogului.' }] };
    }
    const raw = data as Record<string, unknown>;
    const catalog: Catalog = emptyCatalog();
    for (const key of Object.keys(raw)) {
      if (key !== '$schema' && key !== 'meta' && !(catalogEntities as readonly string[]).includes(key)) {
        issues.push({ field: key, message: `Cheie necunoscută „${key}” — ignorată.` });
      }
    }
    for (const entity of catalogEntities) {
      const list = raw[entity];
      if (list === undefined) continue;
      if (!Array.isArray(list)) { issues.push({ field: entity, message: `„${entity}” trebuie să fie o listă.` }); continue; }
      list.forEach((item, row) => {
        if (!item || typeof item !== 'object') { issues.push({ row, field: entity, message: 'Element invalid — ignorat.' }); return; }
        const record: Record<string, unknown> = { ...(item as Record<string, unknown>), origin: ctx.origin };
        if (entity === 'packages' || entity === 'offers' || entity === 'hotels') {
          const source = (record.source ?? {}) as Record<string, unknown>;
          record.source = {
            supplierId: ctx.supplierId,
            externalId: String(source.externalId ?? record.id ?? ''),
            channel: 'json',
            importedAt: ctx.importedAt,
          };
        }
        (catalog[entity] as unknown[]).push(record);
      });
    }
    return { catalog, issues };
  },
};
