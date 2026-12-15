import type { Ref } from 'react';
import type { SummaryItem } from '../../domain/trip-request.ts';
import { Icon } from '../brand/Icon.tsx';

type Props = { items: SummaryItem[]; onEdit: () => void; ref?: Ref<HTMLDivElement> };

/** Afișează local criteriile validate. Nu transmite date și nu generează pachete. */
export function TripSummary({ items, onEdit, ref }: Props) {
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
          Criteriile sunt afișate doar în browserul tău. Nu au fost transmise, nu am interogat tour-operatori și nu există
          o rezervare. Bugetul este o limită orientativă, nu un tarif verificat. Căutarea în catalogul partenerilor va fi
          disponibilă într-o versiune viitoare.
        </p>
        <button type="button" className="button button--ghost" onClick={onEdit}>Modifică criteriile</button>
      </div>
    </div>
  );
}
