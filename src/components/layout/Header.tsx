import { useEffect, useRef, useState } from 'react';
import { primaryNav, site } from '../../config/site.ts';
import { Logo } from '../brand/Logo.tsx';
import { Icon } from '../brand/Icon.tsx';

export function PreviewBanner() {
  return (
    <div className="preview-banner" role="note">
      <strong>{site.stage} · v{site.version}</strong>
      <span>Prototip în dezvoltare — fără oferte comerciale, rezervări sau plăți.</span>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); }
    };
    const onResize = () => { if (window.innerWidth > 900) setOpen(false); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => { document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); };
  }, [open]);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="shell site-header__inner">
        <Logo />
        <button ref={toggleRef} type="button" className="menu-toggle" aria-expanded={open} aria-controls="navigare-principala"
          onClick={() => setOpen(v => !v)}>
          <Icon name={open ? 'close' : 'menu'} />
          <span>{open ? 'Închide' : 'Meniu'}</span>
        </button>
        <nav id="navigare-principala" className="site-nav" aria-label="Navigare principală">
          <ul>
            {primaryNav.map(item => (
              <li key={item.href}><a href={item.href} onClick={() => setOpen(false)}>{item.label}</a></li>
            ))}
          </ul>
          <a className="button button--small" href="#configurator" onClick={() => setOpen(false)}>Configurează vacanța</a>
        </nav>
      </div>
    </header>
  );
}
