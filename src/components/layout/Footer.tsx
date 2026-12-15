import { primaryNav, site } from '../../config/site.ts';
import { categories } from '../../data/categories.ts';
import { Logo } from '../brand/Logo.tsx';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Logo tone="light" />
            <p className="site-footer__slogan">{site.slogan}</p>
            <p>Agenție de turism în curs de înființare. Vom comercializa pachete turistice ale tour-operatorilor parteneri, după semnarea contractelor de colaborare.</p>
          </div>
          <div className="site-footer__col">
            <h2>Vacanțe</h2>
            <ul>{categories.map(c => <li key={c.id}><a href="#vacante">{c.label}</a></li>)}</ul>
          </div>
          <div className="site-footer__col">
            <h2>VOYA</h2>
            <ul>
              <li><a href="#configurator">Configurator de vacanțe</a></li>
              {primaryNav.slice(1).map(i => <li key={i.href}><a href={i.href}>{i.label}</a></li>)}
            </ul>
          </div>
          <div className="site-footer__col">
            <h2>Informații legale</h2>
            <ul className="site-footer__pending">
              <li>Datele de identificare ale firmei</li>
              <li>Licența de turism</li>
              <li>Termeni și condiții</li>
              <li>Politica de confidențialitate</li>
            </ul>
            <p className="site-footer__note">Vor fi publicate după finalizarea formalităților de înființare.</p>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} {site.name} · nume de brand provizoriu</span>
          <span>Prototip v{site.version} · fără rezervări, plăți sau colectare de date personale</span>
          <a href="#acasa">Înapoi sus ↑</a>
        </div>
      </div>
    </footer>
  );
}
