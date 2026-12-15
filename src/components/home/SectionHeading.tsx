type Props = { id: string; eyebrow: string; title: string; lead?: string; tone?: 'dark' | 'light' };

export function SectionHeading({ id, eyebrow, title, lead, tone = 'dark' }: Props) {
  return (
    <div className={`section-heading section-heading--${tone}`} data-reveal>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
      </div>
      {lead && <p className="section-heading__lead">{lead}</p>}
    </div>
  );
}
