import { destinations } from '../../data/destinations.ts';
import { Icon } from '../brand/Icon.tsx';
import { SectionHeading } from './SectionHeading.tsx';

export function Destinations({ onSelect }: { onSelect: (country: string) => void }) {
  return (
    <section className="section section--tinted" id="destinatii" aria-labelledby="destinatii-title">
      <div className="shell">
        <SectionHeading id="destinatii-title" eyebrow="Destinații populare" title="Unde te poartă gândul?"
          lead="Câteva dintre destinațiile pe care turiștii din România le aleg des. Sunt idei de inspirație — nu oferte și nu indică disponibilitate." />
        <ul className="destination-grid" data-reveal>
          {destinations.map((d, i) => (
            <li key={d.country}>
              <button type="button" className={`destination-card destination-card--${d.tone}`} onClick={() => onSelect(d.country)}
                aria-label={`${d.country}: ${d.description} Adaugă în configurator.`}>
                <span className="destination-card__art" aria-hidden="true"><span /></span>
                <span className="destination-card__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="destination-card__name">{d.country}</span>
                <span className="destination-card__desc">{d.description}</span>
                <span className="destination-card__tags" aria-hidden="true">{d.highlights.join(' · ')}</span>
                <span className="destination-card__cta" aria-hidden="true">Planifică <Icon name="arrow" size={15} /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
