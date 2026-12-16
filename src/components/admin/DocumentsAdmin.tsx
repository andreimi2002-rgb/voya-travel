/**
 * Panoul /admin/ — documentele dosarului și contractul (0.3.3): încărcare în spațiul privat, linkuri de acceptare online,
 * trimiterea către client din e-mailul / WhatsApp-ul agentului, previzualizarea și tipărirea contractului.
 */
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { agency } from '../../config/site.ts';
import type { Booking, Client, Extra, Payment, Traveler } from '../../lib/booking.ts';
import { clientName } from '../../lib/booking.ts';
import { ALLOWED_DOC_TYPES, MAX_DOC_BYTES, buildContractSnapshot, clientMessage, contractGaps, contractLinkState, contractUrl, safeFileName } from '../../lib/contract.ts';
import type { ContractLinkRow, ContractLinkState, ContractSnapshot } from '../../lib/contract.ts';
import { normalizeWhatsAppNumber, whatsappHref } from '../../lib/contact-request.ts';
import { ContractDocument } from '../contract/ContractDocument.tsx';
import { formatWhen, friendlyError } from './data.ts';
import {
  createContractLink, documentKindLabels, loadBookingBundle, loadContracts, loadDocuments, loadPackageInfo, removeDocument, revokeContractLink,
  signedUrl, uploadDocument,
} from './bookings-data.ts';
import type { BookingDocument } from './bookings-data.ts';

type Msg = { kind: 'err' | 'ok'; text: string } | null;
const Feedback = ({ msg }: { msg: Msg }) => (msg ? <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p> : null);
const SEND_DAYS = 7;
const stateLabels: Record<ContractLinkState, string> = { acceptat: 'Acceptat', anulat: 'Anulat', expirat: 'Expirat', 'in-asteptare': 'În așteptare' };
const stateClass: Record<ContractLinkState, string> = { acceptat: 'adm-status--oferta-trimisa', anulat: 'adm-status--inchisa', expirat: 'adm-status--inchisa', 'in-asteptare': 'adm-status--noua' };
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

type BookingParts = { booking: Booking; client: Client | null; travelers: Traveler[]; extras: Extra[]; payments: Payment[] };

async function currentSnapshot(db: SupabaseClient, parts: BookingParts): Promise<ContractSnapshot | null> {
  if (!parts.client) return null;
  const pkg = await loadPackageInfo(db, parts.booking.package_id).catch(() => null);
  return buildContractSnapshot({ ...parts, client: parts.client, agency, pkg, now: new Date() });
}

/** Documentele, contractul și trimiterea, în fișa dosarului. */
export function BookingPaperwork({ db, parts, onChanged }: { db: SupabaseClient; parts: BookingParts; onChanged: () => void }) {
  const [docs, setDocs] = useState<BookingDocument[]>([]);
  const [links, setLinks] = useState<ContractLinkRow[]>([]);
  const id = parts.booking.id;
  const reload = useCallback(() => {
    loadDocuments(db, id).then(setDocs).catch(() => setDocs([]));
    loadContracts(db, id).then(setLinks).catch(() => setLinks([]));
  }, [db, id]);
  useEffect(reload, [reload]);
  const changed = () => { reload(); onChanged(); };
  return (
    <>
      <ContractCard db={db} parts={parts} links={links} onChanged={changed} />
      <DocumentsCard db={db} bookingId={id} docs={docs} onChanged={changed} />
      <SendCard db={db} parts={parts} docs={docs} links={links} />
    </>
  );
}

function ContractCard({ db, parts, links, onChanged }: { db: SupabaseClient; parts: BookingParts; links: ContractLinkRow[]; onChanged: () => void }) {
  const [gaps, setGaps] = useState<string[] | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const b = parts.booking;
  useEffect(() => { currentSnapshot(db, parts).then(s => setGaps(s ? contractGaps(s) : ['clientul'])); }, [db, parts]);
  const now = new Date();

  async function create() {
    setMsg(null);
    const snap = await currentSnapshot(db, parts);
    if (!snap) { setMsg({ kind: 'err', text: 'Dosarul nu are client.' }); return; }
    const g = contractGaps(snap);
    if (g.length && !confirm(`Contractul are câmpuri necompletate (${g.join('; ')}). Creezi totuși linkul? Clientul va vedea „[de completat]” în acele locuri.`)) return;
    setBusy(true);
    try { await createContractLink(db, b.id, snap); setMsg({ kind: 'ok', text: 'Linkul de acceptare a fost creat (valabil 14 zile). Îl trimiți din „Trimite clientului”.' }); onChanged(); }
    catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
    finally { setBusy(false); }
  }
  async function copy(r: ContractLinkRow) {
    await navigator.clipboard.writeText(contractUrl(location.origin, r.token)).then(() => setMsg({ kind: 'ok', text: 'Linkul a fost copiat.' }), () => setMsg({ kind: 'err', text: 'Copierea nu a mers; folosește „Trimite clientului”.' }));
  }
  async function revoke(r: ContractLinkRow) {
    if (!confirm('Anulezi linkul? Clientul nu îl mai poate deschide.')) return;
    try { await revokeContractLink(db, r.id); onChanged(); } catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }

  return (
    <div className="adm-card">
      <h2>Contract și formular de informare</h2>
      <p className="adm-provisional">Model provizoriu, de verificat juridic: nu se folosește cu clienți reali până la textul avocatului.</p>
      {gaps && gaps.length > 0 && <p className="adm-muted">Lipsesc: {gaps.join('; ')}.</p>}
      <div className="adm-actions">
        <a className="adm-btn" href={`#/dosare/${b.id}/contract`}>Previzualizează / tipărește</a>
        <button type="button" className="adm-btn adm-btn--primary" disabled={busy} onClick={create}>Creează link de acceptare</button>
      </div>
      {links.length > 0 && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Creat</th><th>Status</th><th>Detalii</th><th></th></tr></thead>
            <tbody>
              {links.map(r => {
                const st = contractLinkState(r, now);
                return (
                  <tr key={r.id}>
                    <td>{formatWhen(r.created_at)}</td>
                    <td><span className={`adm-status ${stateClass[st]}`}>{stateLabels[st]}</span></td>
                    <td className="adm-muted">
                      {st === 'acceptat' ? `de ${r.accepted_name}, ${formatWhen(r.accepted_at!)}` : st === 'in-asteptare' ? `expiră ${formatWhen(r.expires_at)}` : st === 'anulat' ? `anulat ${formatWhen(r.revoked_at!)}` : `a expirat ${formatWhen(r.expires_at)}`}
                      <br />amprentă {r.content_hash.slice(0, 16)}…
                    </td>
                    <td className="adm-table__actions">
                      <a className="adm-btn adm-btn--small" href={`#/dosare/${b.id}/contract/${r.id}`}>Vezi</a>
                      {st === 'in-asteptare' && <>
                        <button type="button" className="adm-btn adm-btn--small" onClick={() => copy(r)}>Copiază linkul</button>
                        <button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => revoke(r)}>Anulează</button>
                      </>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Feedback msg={msg} />
      <p className="adm-muted">Clientul vede exact varianta din momentul creării linkului. Dacă modifici dosarul după aceea, creează un link nou și anulează-l pe cel vechi.</p>
    </div>
  );
}

function DocumentsCard({ db, bookingId, docs, onChanged }: { db: SupabaseClient; bookingId: string; docs: BookingDocument[]; onChanged: () => void }) {
  const [kind, setKind] = useState<BookingDocument['kind']>('voucher');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  async function upload(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!file) { setMsg({ kind: 'err', text: 'Alege fișierul.' }); return; }
    if (!(ALLOWED_DOC_TYPES as readonly string[]).includes(file.type)) { setMsg({ kind: 'err', text: 'Se acceptă numai PDF, JPG sau PNG.' }); return; }
    if (file.size > MAX_DOC_BYTES) { setMsg({ kind: 'err', text: 'Fișierul depășește 10 MB.' }); return; }
    setBusy(true);
    try {
      await uploadDocument(db, bookingId, file, kind, title, safeFileName(file.name));
      setFile(null); setTitle(''); setInputKey(k => k + 1);
      setMsg({ kind: 'ok', text: 'Documentul a fost încărcat.' }); onChanged();
    } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
    finally { setBusy(false); }
  }
  async function open(d: BookingDocument) {
    try { window.open(await signedUrl(db, d.storage_path, 120), '_blank', 'noopener'); } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  async function remove(d: BookingDocument) {
    if (!confirm(`Ștergi „${d.title || d.file_name}”? Linkurile trimise deja nu vor mai funcționa.`)) return;
    try { await removeDocument(db, d); onChanged(); } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }

  return (
    <div className="adm-card">
      <h2>Documente de călătorie</h2>
      {docs.length === 0 ? <p className="adm-muted">Niciun document. Încarcă biletul, voucherul și informațiile utile primite de la tour-operator.</p> : (
        <ul className="adm-list">
          {docs.map(d => (
            <li key={d.id}>
              <span><strong>{documentKindLabels[d.kind]}</strong>{d.title && ` · ${d.title}`}<span className="adm-muted"> · {d.file_name} · {kb(d.size_bytes)} · {formatWhen(d.created_at)}</span></span>
              <span className="adm-table__actions">
                <button type="button" className="adm-btn adm-btn--small" onClick={() => open(d)}>Deschide</button>
                <button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => remove(d)}>Șterge</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form className="adm-payform" onSubmit={upload} noValidate>
        <select aria-label="Tipul documentului" value={kind} onChange={e => setKind(e.target.value as BookingDocument['kind'])}>
          {(Object.keys(documentKindLabels) as BookingDocument['kind'][]).map(k => <option key={k} value={k}>{documentKindLabels[k]}</option>)}
        </select>
        <input aria-label="Titlu (opțional)" placeholder="Titlu (opțional)" maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />
        <input key={inputKey} aria-label="Fișier" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        <button className="adm-btn" disabled={busy}>{busy ? 'Se încarcă…' : 'Încarcă'}</button>
      </form>
      <Feedback msg={msg} />
      <p className="adm-muted">Fișierele stau într-un spațiu privat (PDF, JPG, PNG, cel mult 10 MB). Clientul le primește prin linkuri care expiră.</p>
    </div>
  );
}

function SendCard({ db, parts, docs, links }: { db: SupabaseClient; parts: BookingParts; docs: BookingDocument[]; links: ContractLinkRow[] }) {
  const now = new Date();
  const pending = links.find(r => contractLinkState(r, now) === 'in-asteptare') ?? null;
  const [withContract, setWithContract] = useState(true);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const c = parts.client;
  useEffect(() => { setChosen(new Set(docs.filter(d => d.kind !== 'contract-semnat').map(d => d.id))); }, [docs]);

  async function prepare() {
    setMsg(null);
    try {
      const list = await Promise.all(docs.filter(d => chosen.has(d.id)).map(async d => ({
        label: d.title || documentKindLabels[d.kind], url: await signedUrl(db, d.storage_path, SEND_DAYS * 86400),
      })));
      if (!list.length && !(withContract && pending)) { setMsg({ kind: 'err', text: 'Alege cel puțin un document sau linkul de contract.' }); return; }
      setText(clientMessage({
        clientName: c ? clientName(c) : '', bookingNumber: parts.booking.number, title: parts.booking.title,
        contractUrl: withContract && pending ? contractUrl(location.origin, pending.token) : null, documents: list, validDays: SEND_DAYS,
      }));
    } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  const wa = c?.phone ? normalizeWhatsAppNumber(c.phone) : null;
  const subject = `Documente rezervare ${parts.booking.number} — VOYA Travel`;

  return (
    <div className="adm-card">
      <h2>Trimite clientului</h2>
      {pending
        ? <label className="adm-check"><input type="checkbox" checked={withContract} onChange={e => setWithContract(e.target.checked)} /> Linkul de acceptare a contractului</label>
        : <p className="adm-muted">Niciun link de contract în așteptare (îl creezi mai sus).</p>}
      {docs.map(d => (
        <label key={d.id} className="adm-check">
          <input type="checkbox" checked={chosen.has(d.id)} onChange={e => { const s = new Set(chosen); if (e.target.checked) s.add(d.id); else s.delete(d.id); setChosen(s); }} />
          {documentKindLabels[d.kind]}{d.title && ` · ${d.title}`}
        </label>
      ))}
      <div className="adm-actions"><button type="button" className="adm-btn adm-btn--primary" onClick={prepare}>Pregătește mesajul</button></div>
      {text && (
        <>
          <label htmlFor="send-text">Mesajul (îl poți modifica)</label>
          <textarea id="send-text" rows={10} value={text} onChange={e => setText(e.target.value)} />
          <div className="adm-actions">
            {c?.email && <a className="adm-btn" href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}>Deschide în e-mail</a>}
            {wa && <a className="adm-btn" href={whatsappHref(wa, text)} target="_blank" rel="noopener">Deschide în WhatsApp</a>}
            <button type="button" className="adm-btn" onClick={() => navigator.clipboard.writeText(text).then(() => setMsg({ kind: 'ok', text: 'Mesajul a fost copiat.' }))}>Copiază</button>
          </div>
          <p className="adm-muted">Mesajul pleacă din e-mailul sau WhatsApp-ul tău. Linkurile documentelor expiră în {SEND_DAYS} zile. După trimitere, schimbă statusul dosarului în „Documente trimise”.</p>
        </>
      )}
      <Feedback msg={msg} />
    </div>
  );
}

// ─── Previzualizarea / tipărirea contractului ──────────────────────────────────────────────────────────────
export function ContractPrint({ db, bookingId, linkId }: { db: SupabaseClient; bookingId: string; linkId: string | null }) {
  const [state, setState] = useState<{ snapshot: ContractSnapshot; hash?: string; acceptance?: { at: string; name: string } | null; row?: ContractLinkRow } | null | undefined>(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try {
        if (linkId) {
          const r = (await loadContracts(db, bookingId)).find(x => x.id === linkId);
          setState(r ? { snapshot: r.snapshot, hash: r.content_hash, acceptance: r.accepted_at ? { at: r.accepted_at, name: r.accepted_name ?? '' } : null, row: r } : null);
        } else {
          const bundle = await loadBookingBundle(db, bookingId);
          const snap = bundle ? await currentSnapshot(db, bundle) : null;
          setState(snap ? { snapshot: snap } : null);
        }
      } catch (e) { setError(friendlyError(e)); setState(null); }
    })();
  }, [db, bookingId, linkId]);
  if (state === undefined) return <p className="adm-muted adm-loading" role="status">Se încarcă…</p>;
  if (!state) return <div className="adm-card"><h1>Documentul nu există</h1><p>{error}</p><a href={`#/dosare/${bookingId}`}>← Dosarul</a></div>;
  const r = state.row;
  return (
    <section>
      <div className="adm-head no-print">
        <a href={`#/dosare/${bookingId}`}>← Dosarul</a>
        <span className="adm-actions adm-actions--inline">
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => print()}>Tipărește / salvează PDF</button>
        </span>
      </div>
      <p className="adm-muted no-print">
        {linkId ? 'Varianta trimisă clientului (nu se mai modifică).' : 'Previzualizare cu datele curente ale dosarului. Clientul primește varianta din momentul creării linkului.'}
        {' '}La tipărire alege „Salvează ca PDF”.
      </p>
      {r?.accepted_at && (
        <div className="adm-card no-print">
          <h2>Dovada acceptării</h2>
          <dl className="adm-dl">
            <dt>Acceptat la</dt><dd>{new Date(r.accepted_at).toLocaleString('ro-RO', { dateStyle: 'long', timeStyle: 'medium' })}</dd>
            <dt>Nume scris de client</dt><dd>{r.accepted_name}</dd>
            <dt>Adresa IP</dt><dd>{r.accepted_ip || '—'}</dd>
            <dt>Browser</dt><dd>{r.accepted_user_agent || '—'}</dd>
            <dt>Amprenta (SHA-256)</dt><dd><code>{r.content_hash}</code></dd>
          </dl>
        </div>
      )}
      <ContractDocument snapshot={state.snapshot} hash={state.hash} acceptance={state.acceptance} />
    </section>
  );
}
