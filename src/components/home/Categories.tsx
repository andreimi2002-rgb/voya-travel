import { categories } from '../../data/categories.ts';
import type { CategoryId } from '../../data/categories.ts';
import { Icon } from '../brand/Icon.tsx';
import { SectionHeading } from './SectionHeading.tsx';

export function Categories({ onSelect }: { onSelect: (id: CategoryId) => void }) {
  return (
    <section className="section" id="vacante" aria-labelledby="vacante-title">
      <div className="shell">
        <SectionHeading id="vacante-title" eyebrow="Tipuri de vacanțe" title="Fiecare călătorie are stilul ei."
          lead="Alege un tip de vacanță pentru a-l preselecta în configurator. Ofertele vor fi disponibile după încheierea parteneriatelor cu tour-operatorii." />
        <ul className="category-grid" data-reveal>
          {categories.map((c, i) => (
            <li key={c.id}>
              <button type="button" className="category-card" onClick={() => onSelect(c.id)}
                aria-label={`${c.label}: ${c.description} Selectează în configurator.`}>
                <span className="category-card__top">
                  <span className="category-card__index">{String(i + 1).padStart(2, '0')}</span>
                  <Icon name={c.icon} size={26} className="category-card__icon" />
                </span>
                <span className="category-card__name">{c.label}</span>
                <span className="category-card__desc">{c.description}</span>
                <span className="category-card__cta" aria-hidden="true">Alege <Icon name="arrow" size={15} /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
