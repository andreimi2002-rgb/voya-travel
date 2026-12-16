/**
 * Panoul de administrare VOYA (0.3.0–0.3.1): autentificare, cererile clienților, ofertele, echipa.
 * Rulează numai în browser; datele vin din Supabase, iar ce poate vedea și modifica fiecare utilizator
 * e decis de regulile RLS din baza de date (supabase/migrations/), nu de această interfață.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase.ts';
import {
  clientWhatsApp, contactTimeLabels, fieldLabels, formatWhen, friendlyError, loadCandidates, loadHistory, loadMe,
  loadRequests, loadStaff, statusLabels, statusOrder,
} from './data.ts';
import type { AuditEntry, Candidate, ClientRequest, RequestStatus, Staff, StaffRole } from './data.ts';
import { ImportView, OfferEditor, OfferList } from './CatalogAdmin.tsx';
import { BookingDetail, BookingList, BookingNew, ClientDetail, ClientList, FollowUpView, RequestBookings } from './BookingsAdmin.tsx';
import { ContractPrint } from './DocumentsAdmin.tsx';

// ─── Rutare simplă după hash: #/cereri, #/cereri/<id>, #/oferte, #/oferte/<id|noua>, #/import, #/echipa, #/cont ──
type Route = { view: 'cereri' } | { view: 'cerere'; id: string } | { view: 'oferte' } | { view: 'oferta'; id: string | null }
  | { view: 'import' } | { view: 'echipa' } | { view: 'cont' }
  | { view: 'de-urmarit' } | { view: 'dosare' } | { view: 'dosar-nou'; query: URLSearchParams } | { view: 'dosar'; id: string }
  | { view: 'clienti' } | { view: 'client'; id: string } | { view: 'contract'; id: string; linkId: string | null };
function parseRoute(hash: string): Route {
  const [path, search = ''] = hash.replace(/^#/, '').split('?');
  const [, a, b, c, d] = path.split('/');
  if (a === 'dosare' && b && c === 'contract') return { view: 'contract', id: b, linkId: d || null };
  if (a === 'de-urmarit') return { view: 'de-urmarit' };
  if (a === 'dosare' && b === 'nou') return { view: 'dosar-nou', query: new URLSearchParams(search) };
  if (a === 'dosare' && b) return { view: 'dosar', id: b };
  if (a === 'dosare') return { view: 'dosare' };
  if (a === 'clienti' && b) return { view: 'client', id: b };
  if (a === 'clienti') return { view: 'clienti' };
  if (a === 'cereri' && b) return { view: 'cerere', id: b };
  if (a === 'oferte' && b) return { view: 'oferta', id: b === 'noua' ? null : decodeURIComponent(b) };
  if (a === 'oferte') return { view: 'oferte' };
  if (a === 'import') return { view: 'import' };
  if (a === 'echipa') return { view: 'echipa' };
  if (a === 'cont') return { view: 'cont' };
  return { view: 'cereri' };
}
function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const on = () => { if (!location.hash || location.hash.startsWith('#/')) setRoute(parseRoute(location.hash)); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

// Linkurile din e-mailurile Supabase (invitație, resetare parolă) ajung cu „type=…” în adresă.
const arrivedFor = typeof location !== 'undefined' && /type=(recovery|invite)/.test(location.hash + location.search)
  ? 'parola-noua' : null;

export function AdminApp() {
  const db = useMemo(() => supabase(), []);
  if (!db) {
    return <Notice title="Panoul nu este configurat">Lipsesc adresa bazei de date și cheia publică (variabilele PUBLIC_SUPABASE_*). Vezi docs/ADMIN.md.</Notice>;
  }
  return <Authenticated db={db} />;
}

function Authenticated({ db }: { db: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [me, setMe] = useState<Staff | null | undefined>(undefined);
  const [mustSetPassword, setMustSetPassword] = useState(arrivedFor === 'parola-noua');
  const [error, setError] = useState('');

  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setMustSetPassword(true);
    });
    return () => data.subscription.unsubscribe();
  }, [db]);

  useEffect(() => {
    if (!session) { setMe(session === null ? null : undefined); return; }
    loadMe(db, session.user.id).then(setMe).catch(e => { setError(friendlyError(e)); setMe(null); });
  }, [db, session]);

  if (session === undefined) return <Loading />;
  if (!session) return <Login db={db} />;
  if (mustSetPassword) return <NewPassword db={db} onDone={() => { setMustSetPassword(false); history.replaceState(null, '', '/admin/#/cereri'); }} />;
  if (me === undefined) return <Loading />;
  if (!me || !me.active) {
    return (
      <Notice title="Contul nu are acces la panou">
        {error || `Ești autentificat ca ${session.user.email}, dar contul nu face parte din echipă sau a fost dezactivat. Cere unui administrator să te adauge.`}
        <p><button type="button" className="adm-btn" onClick={() => db.auth.signOut()}>Ieși din cont</button></p>
      </Notice>
    );
  }
  return <Shell db={db} me={me} />;
}

// ─── Autentificare ─────────────────────────────────────────────────────────────────────────────────────────
function Login({ db }: { db: SupabaseClient }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg({ kind: 'err', text: friendlyError(error) });
  }
  async function forgot() {
    if (!email.trim()) { setMsg({ kind: 'err', text: 'Scrie mai întâi adresa de e-mail.' }); return; }
    setBusy(true);
    const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/admin/` });
    setBusy(false);
    setMsg(error ? { kind: 'err', text: friendlyError(error) } : { kind: 'ok', text: 'Dacă adresa are cont, vei primi un e-mail cu linkul pentru parola nouă.' });
  }

  return (
    <div className="adm-auth">
      <form className="adm-card adm-auth__card" onSubmit={submit}>
        <h1>Panou VOYA</h1>
        <p className="adm-muted">Acces numai pentru echipa VOYA Travel.</p>
        <label htmlFor="adm-email">E-mail</label>
        <input id="adm-email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="adm-pass">Parolă</label>
        <input id="adm-pass" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}
        <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? 'Se verifică…' : 'Intră în cont'}</button>
        <button type="button" className="adm-link" onClick={forgot} disabled={busy}>Ai uitat parola?</button>
      </form>
    </div>
  );
}

function NewPassword({ db, onDone, inline = false }: { db: SupabaseClient; onDone: () => void; inline?: boolean }) {
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (p1.length < 10) { setMsg({ kind: 'err', text: 'Parola trebuie să aibă cel puțin 10 caractere.' }); return; }
    if (p1 !== p2) { setMsg({ kind: 'err', text: 'Parolele nu coincid.' }); return; }
    setBusy(true);
    const { error } = await db.auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); return; }
    setMsg({ kind: 'ok', text: 'Parola a fost schimbată.' });
    setP1(''); setP2('');
    onDone();
  }
  const form = (
    <form className="adm-card adm-auth__card" onSubmit={submit}>
      <h2>{inline ? 'Schimbă parola' : 'Alege o parolă nouă'}</h2>
      <label htmlFor="adm-p1">Parola nouă (cel puțin 10 caractere)</label>
      <input id="adm-p1" type="password" autoComplete="new-password" required value={p1} onChange={e => setP1(e.target.value)} />
      <label htmlFor="adm-p2">Repetă parola</label>
      <input id="adm-p2" type="password" autoComplete="new-password" required value={p2} onChange={e => setP2(e.target.value)} />
      {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}
      <button className="adm-btn adm-btn--primary" disabled={busy}>Salvează parola</button>
    </form>
  );
  return inline ? form : <div className="adm-auth">{form}</div>;
}

// ─── Cadrul panoului ───────────────────────────────────────────────────────────────────────────────────────
function Shell({ db, me }: { db: SupabaseClient; me: Staff }) {
  const route = useRoute();
  const [staff, setStaff] = useState<Staff[]>([]);
  const reloadStaff = useCallback(() => { loadStaff(db).then(setStaff).catch(() => setStaff([])); }, [db]);
  useEffect(reloadStaff, [reloadStaff]);
  const isAdmin = me.role === 'admin';
  const tab = route.view === 'cerere' ? 'cereri' : route.view === 'oferta' || route.view === 'import' ? 'oferte'
    : route.view === 'dosar' || route.view === 'dosar-nou' || route.view === 'contract' ? 'dosare' : route.view === 'client' ? 'clienti' : route.view;

  return (
    <div className="adm-shell">
      <header className="adm-top">
        <a className="adm-brand" href="#/cereri">VOYA <span>admin</span></a>
        <nav aria-label="Secțiuni">
          <a href="#/de-urmarit" aria-current={tab === 'de-urmarit' ? 'page' : undefined}>De urmărit</a>
          <a href="#/cereri" aria-current={tab === 'cereri' ? 'page' : undefined}>Cereri</a>
          <a href="#/dosare" aria-current={tab === 'dosare' ? 'page' : undefined}>Dosare</a>
          <a href="#/clienti" aria-current={tab === 'clienti' ? 'page' : undefined}>Clienți</a>
          <a href="#/oferte" aria-current={tab === 'oferte' ? 'page' : undefined}>Oferte</a>
          {isAdmin && <a href="#/echipa" aria-current={tab === 'echipa' ? 'page' : undefined}>Echipa</a>}
          <a href="#/cont" aria-current={tab === 'cont' ? 'page' : undefined}>Contul meu</a>
        </nav>
        <div className="adm-top__me">
          <span>{me.full_name || me.email} · {me.role === 'admin' ? 'administrator' : 'agent'}</span>
          <button type="button" className="adm-btn adm-btn--small" onClick={() => db.auth.signOut()}>Ieși</button>
        </div>
      </header>
      <main className="adm-main">
        {route.view === 'cereri' && <RequestList db={db} staff={staff} />}
        {route.view === 'cerere' && <RequestDetail db={db} id={route.id} staff={staff} me={me} />}
        {route.view === 'de-urmarit' && <FollowUpView db={db} staff={staff} />}
        {route.view === 'dosare' && <BookingList db={db} staff={staff} />}
        {route.view === 'dosar-nou' && <BookingNew key={route.query.toString()} db={db} me={me} query={route.query} />}
        {route.view === 'dosar' && <BookingDetail key={route.id} db={db} id={route.id} staff={staff} me={me} />}
        {route.view === 'contract' && <ContractPrint key={route.id + (route.linkId ?? '')} db={db} bookingId={route.id} linkId={route.linkId} />}
        {route.view === 'clienti' && <ClientList db={db} />}
        {route.view === 'client' && <ClientDetail key={route.id} db={db} id={route.id} me={me} />}
        {route.view === 'oferte' && <OfferList db={db} me={me} />}
        {route.view === 'oferta' && <OfferEditor key={route.id ?? 'noua'} db={db} id={route.id} />}
        {route.view === 'import' && <ImportView db={db} />}
        {route.view === 'echipa' && (isAdmin ? <Team db={db} me={me} staff={staff} reload={reloadStaff} /> : <Notice title="Fără acces">Numai administratorii gestionează echipa.</Notice>)}
        {route.view === 'cont' && <Account db={db} me={me} />}
      </main>
    </div>
  );
}

// ─── Cereri ────────────────────────────────────────────────────────────────────────────────────────────────
function RequestList({ db, staff }: { db: SupabaseClient; staff: Staff[] }) {
  const [rows, setRows] = useState<ClientRequest[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<RequestStatus | 'toate'>('noua');
  const [q, setQ] = useState('');
  const load = useCallback(() => {
    setError('');
    loadRequests(db).then(setRows).catch(e => setError(friendlyError(e)));
  }, [db]);
  useEffect(load, [load]);

  const names = new Map(staff.map(s => [s.user_id, s.full_name || s.email]));
  const counts = Object.fromEntries(statusOrder.map(s => [s, rows?.filter(r => r.status === s).length ?? 0]));
  const needle = q.trim().toLowerCase();
  const shown = (rows ?? []).filter(r => (filter === 'toate' || r.status === filter)
    && (!needle || [r.message, r.name, r.phone, r.notes].some(v => v.toLowerCase().includes(needle))));

  return (
    <section>
      <div className="adm-head">
        <h1>Cereri</h1>
        <button type="button" className="adm-btn" onClick={load}>Reîncarcă</button>
      </div>
      <div className="adm-filters">
        <div className="adm-tabs" role="group" aria-label="Filtrează după status">
          {[...statusOrder, 'toate' as const].map(s => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s === 'toate' ? `Toate (${rows?.length ?? 0})` : `${statusLabels[s]} (${counts[s]})`}
            </button>
          ))}
        </div>
        <label className="adm-search"><span className="visually-hidden">Caută</span>
          <input type="search" placeholder="Caută în mesaj, nume, telefon, notițe" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {!rows && !error && <Loading />}
      {rows && (shown.length === 0
        ? <p className="adm-muted">Nicio cerere {filter === 'toate' ? '' : `cu statusul „${statusLabels[filter]}”`}{needle ? ' pentru căutarea ta' : ''}.</p>
        : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Primită</th><th>Client</th><th>Cerere</th><th>Status</th><th>Responsabil</th></tr></thead>
              <tbody>
                {shown.map(r => (
                  <tr key={r.id}>
                    <td><a href={`#/cereri/${r.id}`}>{formatWhen(r.created_at)}</a></td>
                    <td>{r.name || <span className="adm-muted">fără nume</span>}<br /><span className="adm-muted">{r.phone}</span></td>
                    <td className="adm-table__msg">{r.message.length > 140 ? r.message.slice(0, 140) + '…' : r.message}</td>
                    <td><span className={`adm-status adm-status--${r.status}`}>{statusLabels[r.status]}</span></td>
                    <td>{r.assigned_to ? names.get(r.assigned_to) ?? '—' : <span className="adm-muted">nealocat</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </section>
  );
}

function RequestDetail({ db, id, staff, me }: { db: SupabaseClient; id: string; staff: Staff[]; me: Staff }) {
  const [req, setReq] = useState<ClientRequest | null | undefined>(undefined);
  const [draft, setDraft] = useState<Pick<ClientRequest, 'status' | 'assigned_to' | 'notes'> | null>(null);
  const [historyRows, setHistory] = useState<AuditEntry[]>([]);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data, error } = await db.from('requests').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      setReq(data as ClientRequest | null);
      if (data) setDraft({ status: data.status, assigned_to: data.assigned_to, notes: data.notes });
      setHistory(await loadHistory(db, 'requests', id));
    } catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); setReq(null); }
  }, [db, id]);
  useEffect(() => { load(); }, [load]);

  if (req === undefined) return <Loading />;
  if (!req || !draft) return <Notice title="Cererea nu există">{msg?.text ?? 'Poate a fost ștearsă.'} <a href="#/cereri">Înapoi la cereri</a></Notice>;

  const names = new Map(staff.map(s => [s.user_id, s.full_name || s.email]));
  const dirty = draft.status !== req.status || draft.assigned_to !== req.assigned_to || draft.notes !== req.notes;
  const wa = clientWhatsApp(req.phone);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await db.from('requests').update(draft!).eq('id', id);
    setBusy(false);
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); return; }
    setMsg({ kind: 'ok', text: 'Salvat.' });
    load();
  }
  async function remove() {
    if (!confirm('Ștergi definitiv această cerere și datele clientului? Acțiunea nu poate fi anulată.')) return;
    const { error } = await db.from('requests').delete().eq('id', id);
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); return; }
    location.hash = '#/cereri';
  }

  return (
    <section>
      <p><a href="#/cereri">← Toate cererile</a></p>
      <div className="adm-head">
        <h1>{req.name || 'Cerere fără nume'}</h1>
        <span className={`adm-status adm-status--${req.status}`}>{statusLabels[req.status]}</span>
      </div>
      <div className="adm-detail">
        <div className="adm-card">
          <h2>Cererea clientului</h2>
          <p className="adm-message">{req.message}</p>
          <dl className="adm-dl">
            <dt>Telefon</dt>
            <dd>
              <a href={`tel:${req.phone}`}>{req.phone}</a>
              {wa && <> · <a href={wa} target="_blank" rel="noopener">WhatsApp ↗</a></>}
            </dd>
            <dt>Când poate fi contactat</dt><dd>{contactTimeLabels[req.contact_time] ?? req.contact_time}</dd>
            <dt>Primită</dt><dd>{formatWhen(req.created_at)}</dd>
            <dt>Trimisă de pe</dt><dd>{req.source_page || '—'}</dd>
            <dt>Acord</dt><dd>{formatWhen(req.consent_at)} (text {req.consent_version})</dd>
          </dl>
        </div>

        <form className="adm-card" onSubmit={save}>
          <h2>Lucru pe cerere</h2>
          <label htmlFor="adm-status">Status</label>
          <select id="adm-status" value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as RequestStatus })}>
            {statusOrder.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
          <label htmlFor="adm-assigned">Responsabil</label>
          <select id="adm-assigned" value={draft.assigned_to ?? ''} onChange={e => setDraft({ ...draft, assigned_to: e.target.value || null })}>
            <option value="">Nealocat</option>
            {staff.filter(s => s.active).map(s => <option key={s.user_id} value={s.user_id}>{s.full_name || s.email}{s.user_id === me.user_id ? ' (eu)' : ''}</option>)}
          </select>
          <label htmlFor="adm-notes">Notițe interne</label>
          <textarea id="adm-notes" rows={6} maxLength={4000} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} />
          {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}
          <div className="adm-actions">
            <button className="adm-btn adm-btn--primary" disabled={!dirty || busy}>Salvează</button>
            {me.role === 'admin' && <button type="button" className="adm-btn adm-btn--danger" onClick={remove}>Șterge cererea</button>}
          </div>
        </form>
      </div>

      <RequestBookings db={db} requestId={id} />
      <div className="adm-card">
        <h2>Istoric</h2>
        <History rows={historyRows} names={names} />
      </div>
    </section>
  );
}

function History({ rows, names }: { rows: AuditEntry[]; names: Map<string, string> }) {
  if (!rows.length) return <p className="adm-muted">Nicio modificare înregistrată.</p>;
  const show = (k: string, v: unknown) => {
    if (v === null || v === '') return '—';
    if (k === 'status') return statusLabels[v as RequestStatus] ?? String(v);
    if (k === 'assigned_to') return names.get(String(v)) ?? 'alt membru';
    return String(v);
  };
  return (
    <ol className="adm-history">
      {rows.map(h => (
        <li key={h.id}>
          <strong>{formatWhen(h.at)}</strong> · {h.actor ? names.get(h.actor) ?? 'membru al echipei' : 'vizitator (site)'} ·{' '}
          {h.action === 'INSERT' ? 'a trimis cererea' : h.action === 'DELETE' ? 'a șters' : (
            Object.entries(h.changes as Record<string, { din: unknown; în: unknown }>).map(([k, v]) => (
              <span key={k} className="adm-history__change">{fieldLabels[k] ?? k}: {show(k, v.din)} → {show(k, v.în)}</span>
            ))
          )}
        </li>
      ))}
    </ol>
  );
}

// ─── Echipa (numai administratori) ─────────────────────────────────────────────────────────────────────────
function Team({ db, me, staff, reload }: { db: SupabaseClient; me: Staff; staff: Staff[]; reload: () => void }) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const loadC = useCallback(() => { loadCandidates(db).then(setCandidates).catch(e => setMsg({ kind: 'err', text: friendlyError(e) })); }, [db]);
  useEffect(loadC, [loadC]);

  async function run(p: PromiseLike<{ error: unknown }>, ok: string) {
    setMsg(null);
    const { error } = await p;
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); return; }
    setMsg({ kind: 'ok', text: ok });
    reload(); loadC();
  }
  const add = (c: Candidate, role: StaffRole) =>
    run(db.from('staff').insert({ user_id: c.user_id, email: c.email, role }), `${c.email} a fost adăugat ca ${role === 'admin' ? 'administrator' : 'agent'}.`);
  const update = (s: Staff, patch: Partial<Pick<Staff, 'role' | 'active'>>) =>
    run(db.from('staff').update(patch).eq('user_id', s.user_id), 'Salvat.');

  return (
    <section>
      <div className="adm-head"><h1>Echipa</h1></div>
      {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}
      <div className="adm-card">
        <h2>Membri</h2>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Nume</th><th>E-mail</th><th>Rol</th><th>Acces</th></tr></thead>
            <tbody>
              {staff.map(s => {
                const self = s.user_id === me.user_id;
                return (
                  <tr key={s.user_id}>
                    <td>{s.full_name || '—'}{self && ' (eu)'}</td>
                    <td>{s.email}</td>
                    <td>
                      <select aria-label={`Rolul lui ${s.email}`} value={s.role} disabled={self} onChange={e => update(s, { role: e.target.value as StaffRole })}>
                        <option value="agent">Agent</option><option value="admin">Administrator</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" className="adm-btn adm-btn--small" disabled={self} onClick={() => update(s, { active: !s.active })}>
                        {s.active ? 'Dezactivează' : 'Reactivează'}
                      </button>
                      {!s.active && <span className="adm-muted"> dezactivat</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="adm-card">
        <h2>Conturi noi, fără rol</h2>
        <p className="adm-muted">
          Contul se creează în Supabase (Authentication → Users → Add user), apoi apare aici și îi dai un rol. Pașii sunt în docs/ADMIN.md.
        </p>
        {candidates.length === 0 ? <p className="adm-muted">Niciun cont nou.</p> : (
          <ul className="adm-candidates">
            {candidates.map(c => (
              <li key={c.user_id}>
                <span>{c.email} <span className="adm-muted">· creat {formatWhen(c.created_at)}</span></span>
                <span className="adm-actions">
                  <button type="button" className="adm-btn adm-btn--small" onClick={() => add(c, 'agent')}>Adaugă ca agent</button>
                  <button type="button" className="adm-btn adm-btn--small" onClick={() => add(c, 'admin')}>ca administrator</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

// ─── Contul meu ────────────────────────────────────────────────────────────────────────────────────────────
function Account({ db, me }: { db: SupabaseClient; me: Staff }) {
  return (
    <section>
      <div className="adm-head"><h1>Contul meu</h1></div>
      <div className="adm-card">
        <dl className="adm-dl">
          <dt>E-mail</dt><dd>{me.email}</dd>
          <dt>Rol</dt><dd>{me.role === 'admin' ? 'Administrator' : 'Agent'}</dd>
        </dl>
      </div>
      <NewPassword db={db} inline onDone={() => {}} />
    </section>
  );
}

// ─── Mici componente ───────────────────────────────────────────────────────────────────────────────────────
function Loading() { return <p className="adm-muted adm-loading" role="status">Se încarcă…</p>; }
function Notice({ title, children }: { title: string; children: ReactNode }) {
  return <div className="adm-auth"><div className="adm-card adm-auth__card"><h1>{title}</h1><div>{children}</div></div></div>;
}
