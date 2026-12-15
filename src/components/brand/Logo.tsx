type LogoProps = { tone?: 'dark' | 'light'; href?: string };

/** Logo textual minimalist: „VOYA” în serif, „Travel” discret, separate de un punct mediteranean. */
export function Logo({ tone = 'dark', href = '#acasa' }: LogoProps) {
  return (
    <a className={`logo logo--${tone}`} href={href} aria-label="VOYA Travel — începutul paginii">
      <span className="logo__word" aria-hidden="true">VOYA</span>
      <span className="logo__dot" aria-hidden="true" />
      <span className="logo__sub" aria-hidden="true">Travel</span>
    </a>
  );
}
