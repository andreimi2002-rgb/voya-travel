import { Icon } from '../brand/Icon.tsx';

const steps = [
  { title: 'Ne spui ce îți dorești', text: 'Pornești de la criteriile din configurator: destinație, perioadă, buget și preferințe.' },
  { title: 'Analizăm opțiunile', text: 'Un consultant VOYA compară pachetele disponibile la tour-operatorii parteneri.' },
  { title: 'Primești o propunere', text: 'O selecție personalizată, cu prețuri și condiții verificate înainte de rezervare.' },
] as const;

export function Consultancy() {
  return (
    <section className="consultancy" id="consultanta" aria-labelledby="consultanta-title">
      <div className="shell consultancy__inner">
        <div className="consultancy__intro" data-reveal>
          <p className="eyebrow eyebrow--light"><span className="badge">În curând</span> Consultanță personalizată</p>
          <h2 id="consultanta-title">O vacanță gândită <em>pentru tine</em>.</h2>
          <p>
            Pregătim un serviciu de consultanță pentru călătoriile care cer mai multă atenție: luna de miere, vacanțe cu
            familia, circuite complexe sau destinații îndepărtate.
          </p>
          <a className="button button--light" href="#configurator">Pornește de la configurator <Icon name="arrow" size={18} /></a>
          <p className="consultancy__note">Serviciul nu este încă activ. În această versiune nu colectăm date de contact.</p>
        </div>
        <ol className="steps" data-reveal>
          {steps.map((s, i) => (
            <li key={s.title} className="step">
              <span className="step__index">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
