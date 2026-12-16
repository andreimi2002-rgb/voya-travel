/** Contractul și formularul de informare, din snapshot (0.3.3). Același document în panou, pe /contract/ și la tipărire. */
import { Fragment } from 'react';
import type { Block, ContractSnapshot, Section } from '../../lib/contract.ts';
import { PROVISIONAL_NOTICE, contractSections, infoFormSections } from '../../lib/contract.ts';

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if ('p' in b) return <p key={i}>{b.p}</p>;
        if ('list' in b) return <ul key={i}>{b.list.map((x, k) => <li key={k}>{x}</li>)}</ul>;
        return (
          <table key={i} className="ctr-table"><tbody>
            {b.table.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
          </tbody></table>
        );
      })}
    </>
  );
}

const Sections = ({ list }: { list: Section[] }) => (
  <>{list.map(s => <Fragment key={s.title}><h2>{s.title}</h2><Blocks blocks={s.blocks} /></Fragment>)}</>
);

export function ContractDocument({ snapshot, hash, acceptance }: {
  snapshot: ContractSnapshot; hash?: string; acceptance?: { at: string; name: string } | null;
}) {
  const created = new Date(snapshot.generatedAt).toLocaleString('ro-RO', { dateStyle: 'long', timeStyle: 'short' });
  return (
    <article className="ctr-doc">
      <p className="ctr-provisional" role="note">{PROVISIONAL_NOTICE}</p>
      <header className="ctr-head">
        <p className="ctr-brand">VOYA Travel</p>
        <h1>Contract de comercializare a pachetului de servicii de călătorie</h1>
        <p className="ctr-meta">Nr. {snapshot.booking.number} · document generat la {created} · versiunea textului: {snapshot.version}</p>
      </header>
      <Sections list={contractSections(snapshot)} />
      <section className="ctr-annex">
        <p className="ctr-annex__label">Anexa 1</p>
        <Sections list={infoFormSections(snapshot)} />
      </section>
      <footer className="ctr-foot">
        {acceptance
          ? <p><strong>Acceptat online</strong> de {acceptance.name}, la {new Date(acceptance.at).toLocaleString('ro-RO', { dateStyle: 'long', timeStyle: 'medium' })}.</p>
          : <p>Neacceptat încă.</p>}
        {hash && <p className="ctr-hash">Amprenta documentului (SHA-256): <code>{hash}</code></p>}
      </footer>
    </article>
  );
}
