import { Icon } from '../brand/Icon.tsx';

const principles = [
  {
    icon: 'compass',
    title: 'Pachete de la tour-operatori',
    text: 'Vom comercializa pachete turistice reale ale tour-operatorilor parteneri, pe baza contractelor de colaborare. Sursa fiecărui pachet va fi indicată clar.',
  },
  {
    icon: 'shield',
    title: 'Prețuri și condiții verificate',
    text: 'Prețul, disponibilitatea și condițiile se confirmă cu furnizorul înainte de orice rezervare. Fără tarife inventate și fără reduceri fictive.',
  },
  {
    icon: 'chat',
    title: 'Oameni, nu doar filtre',
    text: 'Pentru călătoriile care cer mai multă atenție, vom oferi consultanță personalizată, cu recomandări explicate pe înțelesul tău.',
  },
] as const;

export function Concept() {
  return (
    <section className="section concept" id="despre" aria-labelledby="despre-title">
      <div className="shell concept__inner">
        <div className="concept__intro" data-reveal>
          <p className="eyebrow">Conceptul VOYA</p>
          <h2 id="despre-title">O agenție construită pe <em>claritate</em>.</h2>
          <p>
            VOYA Travel este o agenție de turism revânzătoare în curs de înființare, gândită pentru piața din România.
            Vrem ca alegerea unei vacanțe să fie simplă, informată și plăcută — de la prima idee până la plecare.
          </p>
          <p className="concept__note">
            Datele firmei, licența de turism și lista partenerilor vor fi publicate după finalizarea formalităților.
          </p>
        </div>
        <ol className="principles" data-reveal>
          {principles.map((p, i) => (
            <li key={p.title} className="principle">
              <span className="principle__index">{String(i + 1).padStart(2, '0')}</span>
              <Icon name={p.icon} size={26} className="principle__icon" />
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
