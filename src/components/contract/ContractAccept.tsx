/**
 * Pagina publică de acceptare a contractului (0.3.3). Linkul unic vine în fragmentul adresei (#t=…), care nu se trimite
 * serverelor și nu apare în jurnale. Datele vin numai prin funcțiile contract_get / contract_accept din baza de date.
 */
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../../lib/supabase.ts';
import type { ContractSnapshot } from '../../lib/contract.ts';
import { ContractDocument } from './ContractDocument.tsx';

type Loaded = { snapshot: ContractSnapshot; template_version: string; content_hash: string; expires_at: string; accepted_at: string | null; accepted_name: string | null };

export function ContractAccept() {
  const db = useMemo(() => supabase(), []);
  const readToken = () => new URLSearchParams(location.hash.slice(1)).get('t') ?? '';
  const [token, setToken] = useState(readToken);
  const [data, setData] = useState<Loaded | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Un link nou lipit în aceeași filă schimbă doar fragmentul (#t=…): pagina nu se reîncarcă, deci îl urmărim.
  useEffect(() => {
    const onHash = () => { setToken(readToken()); setData(undefined); setError(''); setName(''); setAgree(false); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!db || !/^[0-9a-f]{64}$/.test(token)) { setData(null); return; }
    db.rpc('contract_get', { p_token: token }).then(({ data: d, error: e }) => {
      if (e) { setError('Nu am putut încărca documentul. Încearcă din nou mai târziu.'); setData(null); return; }
      setData((d ?? null) as Loaded | null);
    });
  }, [db, token]);

  async function accept(e: FormEvent) {
    e.preventDefault();
    if (!db || !data) return;
    if (name.trim().length < 3) { setError('Scrie numele complet.'); return; }
    setBusy(true); setError('');
    const { data: r, error: err } = await db.rpc('contract_accept', { p_token: token, p_name: name.trim(), p_hash: data.content_hash });
    setBusy(false);
    if (err) { setError(err.message || 'Acceptarea nu a reușit.'); return; }
    const res = r as { accepted_at: string; accepted_name: string };
    setData({ ...data, accepted_at: res.accepted_at, accepted_name: res.accepted_name });
  }

  if (data === undefined) return <p className="ctr-msg">Se încarcă documentul…</p>;
  if (!data) {
    return (
      <div className="ctr-msg">
        <h1>Linkul nu este valabil</h1>
        <p>{error || 'Linkul a expirat, a fost anulat sau este incomplet. Cere agentului VOYA un link nou.'}</p>
      </div>
    );
  }
  const expires = new Date(data.expires_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <ContractDocument snapshot={data.snapshot} hash={data.content_hash}
        acceptance={data.accepted_at ? { at: data.accepted_at, name: data.accepted_name ?? '' } : null} />
      <div className="ctr-accept no-print">
        {data.accepted_at ? (
          <>
            <h2>Contract acceptat</h2>
            <p className="ctr-ok">Ai acceptat contractul la {new Date(data.accepted_at).toLocaleString('ro-RO')}. Mulțumim!</p>
            <p>Poți păstra o copie: <button type="button" className="ctr-btn ctr-btn--ghost" onClick={() => print()}>Tipărește / salvează PDF</button></p>
          </>
        ) : (
          <form onSubmit={accept} noValidate>
            <h2>Acceptare</h2>
            <p>Citește contractul și formularul de informare de mai sus. Linkul este valabil până la {expires}.</p>
            <label htmlFor="ctr-name">Numele complet al titularului</label>
            <input id="ctr-name" type="text" autoComplete="name" maxLength={120} value={name} onChange={e => setName(e.target.value)} />
            <label className="ctr-check">
              <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />
              <span>Am primit și am citit formularul de informare standard și accept contractul de mai sus, în numele meu și al călătorilor enumerați.</span>
            </label>
            {error && <p className="ctr-error" role="alert">{error}</p>}
            <button className="ctr-btn" disabled={!agree || busy}>{busy ? 'Se trimite…' : 'Accept contractul'}</button>
            <button type="button" className="ctr-btn ctr-btn--ghost" onClick={() => print()}>Tipărește / salvează PDF</button>
            <p style={{ fontSize: '0.82rem', color: '#4b5563' }}>La acceptare se înregistrează momentul, numele scris mai sus, adresa IP și browserul, ca dovadă a acceptării.</p>
          </form>
        )}
      </div>
    </>
  );
}
