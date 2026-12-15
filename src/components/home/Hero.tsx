import { Icon } from '../brand/Icon.tsx';

/** Ilustrație originală (SVG): orizont mediteranean văzut printr-o arcadă. Fără fotografii cu drepturi nedocumentate. */
function HeroArt() {
  return (
    <figure className="hero-art">
      <svg viewBox="0 0 480 600" role="img" aria-labelledby="hero-art-title">
        <title id="hero-art-title">Ilustrație: marea și soarele văzute printr-o arcadă mediteraneană</title>
        <defs>
          <clipPath id="arch"><path d="M40 600V250a200 200 0 0 1 400 0v350Z" /></clipPath>
        </defs>
        <rect className="hero-art__bg" width="480" height="600" />
        <g clipPath="url(#arch)">
          <rect width="480" height="600" fill="#ecdcc0" />
          <circle className="hero-art__sun" cx="300" cy="300" r="62" fill="#e0a54b" />
          <path d="M40 352c60-18 98-40 138-38 34 2 54 22 86 38Z" fill="#9b6a4f" />
          <path d="M110 352c30-10 52-22 76-20 20 2 32 12 48 20Z" fill="#7f523d" />
          <rect y="352" width="480" height="248" fill="#1f4f6e" />
          <rect y="352" width="480" height="22" fill="#2e6f8e" />
          <g className="hero-art__waves" stroke="#f3e9d8" strokeWidth="2" strokeLinecap="round" opacity=".55">
            <path d="M90 402h46M250 396h70M330 420h40M150 444h80M60 476h52M290 470h96M180 512h60M80 548h90M320 536h52" />
          </g>
          <g className="hero-art__boat">
            <path d="M332 344h34l-6 8h-23Z" fill="#f3e9d8" />
            <path d="M348 342v-34l14 32Z" fill="#f3e9d8" />
          </g>
          <rect y="560" width="480" height="40" fill="#e7d6b8" />
          <rect y="556" width="480" height="4" fill="#cdb58e" />
        </g>
        <path d="M40 600V250a200 200 0 0 1 400 0v350" className="hero-art__frame" fill="none" strokeWidth="1.5" />
        <path d="M24 600V250a216 216 0 0 1 432 0v350" className="hero-art__frame" fill="none" strokeWidth=".75" opacity=".35" />
      </svg>
      <figcaption><span>Fig. 01</span> Orizont mediteranean</figcaption>
    </figure>
  );
}

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero__inner">
        <div className="hero__copy">
          <p className="eyebrow">Agenție de turism · în pregătire</p>
          <h1 id="hero-title" className="hero__title">
            Lumea te <em>așteaptă</em><span className="accent-dot">.</span>
          </h1>
          <p className="hero__lead">
            Pregătim o agenție de turism pentru călătorii alese cu grijă: pachete de la tour-operatori, prezentate clar,
            și consultanță atunci când ai nevoie de ea.
          </p>
          <div className="hero__actions">
            <a className="button" href="#configurator">Configurează vacanța <Icon name="arrow" size={18} /></a>
            <a className="link-arrow" href="#vacante">Descoperă tipurile de vacanțe <Icon name="arrow-down" size={16} /></a>
          </div>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}
