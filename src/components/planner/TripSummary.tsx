import type { Ref } from 'react';
import type { SummaryItem } from '../../domain/trip-request.ts';
import { Icon } from '../brand/Icon.tsx';

type Props = { items: SummaryItem[]; href: string; onEdit: () => void; ref?: Ref<HTMLDivElement> };

/** Afișează local criteriile validate și linkul spre ofertele potrivite din catalog. Nu transmite date. */
export function TripSummary({ items, href, onEdit, ref }: Props) {
  return (
    <div ref={ref} className="trip-summary" tabIndex={-1} aria-labelledby="rezumat-title">
      <div className="trip-summary__head">
        <span className="trip-summary__check"><Icon name="check" size={20} /></span>
        <div>
          <p className="eyebrow">Criterii validate</p>
          <h3 id="rezumat-title">Vacanța ta, pe scurt</h3>
        </div>
      </div>
      <dl className="trip-summary__list">
        {items.map(item => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className="trip-summary__foot">
        <p>
          Criteriile rămân doar în browserul tău: nu au fost transmise și nu există o rezervare. Bugetul, dacă l-ai completat, este o limită
          orientativă, împărțită la numărul de călători; prețurile copiilor nu sunt încă incluse.
        </p>
        <div className="trip-summary__actions">
          <a className="button" href={href}>Vezi ofertele potrivite <Icon name="arrow" size={18} /></a>
          <button type="button" className="button button--ghost" onClick={onEdit}>Modifică criteriile</button>
        </div>
      </div>
    </div>
  );
}
