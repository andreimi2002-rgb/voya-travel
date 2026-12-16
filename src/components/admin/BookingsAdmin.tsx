/**
 * Panoul /admin/ — dosarele de rezervare (0.3.2): de urmărit, dosare, dosar nou (din cerere, din ofertă sau gol),
 * fișa dosarului (turiști, bani, plăți, extra, istoric) și fișele clienților.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Destination, Offer, Supplier, TravelPackage } from '../../catalog/model.ts';
import { formatMoney } from '../../catalog/view.ts';
import { parseDecimal } from '../../catalog/normalize.ts';
import { formatDateRo, todayIso } from '../../lib/dates.ts';
import {
  ageAt, alertLabels, bookingMoney, bookingStatusLabels, bookingStatusOrder, clientName, draftFromOffer, emptyBookingDraft,
  extraKindLabels, extraKinds, followUps, isOpenStatus, matchClients, normalizeClient, paymentMethodLabels, paymentMethods,
  splitName, validateBooking, validateClient,
} from '../../lib/booking.ts';
import type { Booking, BookingDraft, BookingStatus, Client, ClientInput, Extra, ExtraKind, FollowUp, Payment, PaymentMethod, Traveler } from '../../lib/booking.ts';
import { formatWhen, friendlyError, loadHistory, statusLabels } from './data.ts';
import type { AuditEntry, ClientRequest, Staff } from './data.ts';
import { loadCatalogRows } from './catalog-data.ts';
import type { AdminRow } from './catalog-data.ts';
import {
  addExtra, addPayment, createBooking, deleteBooking, insertClient, loadAllExtras, loadAllPayments, loadBookingBundle, loadBookings,
  loadClients, removeExtra, removePayment, requestsForPhone, saveTravelers, updateBooking, updateClient,
} from './bookings-data.ts';
import type { BookingBundle, BookingPatch } from './bookings-data.ts';
import { BookingPaperwork } from './DocumentsAdmin.tsx';

type Msg = { kind: 'err' | 'ok'; text: string } | null;
const Feedback = ({ msg }: { msg: Msg }) => (msg ? <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p> : null);
const Loading = () => <p className="adm-muted adm-loading" role="status">Se încarcă…</p>;
const money = (n: number, c: Booking['currency']) => formatMoney(n, c);
const dateOr = (iso: string | null, empty = '—') => (iso ? formatDateRo(iso) : empty);
const num = (s: string) => parseDecimal(s || '0');
const StatusPill = ({ s }: { s: BookingStatus }) => <span className={`adm-status adm-bstatus--${s}`}>{bookingStatusLabels[s]}</span>;

// ─── De urmărit ────────────────────────────────────────────────────────────────────────────────────────────
type Overview = { bookings: Booking[]; clients: Map<string, Client>; money: Map<string, ReturnType<typeof bookingMoney>> };

function useOverview(db: SupabaseClient) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    setError('');
    Promise.all([loadBookings(db), loadClients(db), loadAllPayments(db), loadAllExtras(db)]).then(([bookings, clients, payments, extras]) => {
      const money = new Map(bookings.map(b => [b.id, bookingMoney(b, extras.filter(e => e.booking_id === b.id), payments.filter(p => p.booking_id === b.id))]));
      setData({ bookings, clients: new Map(clients.map(c => [c.id, c])), money });
    }).catch(e => setError(friendlyError(e)));
  }, [db]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}

export function FollowUpView({ db, staff }: { db: SupabaseClient; staff: Staff[] }) {
  const { data, error, reload } = useOverview(db);
  const now = new Date();
  const items = useMemo(() => (data ? data.bookings.flatMap(b => followUps(b, data.money.get(b.id)!, now)).sort((a, b) => a.date.localeCompare(b.date)) : []), [data]);
  const names = new Map(staff.map(s => [s.user_id, s.full_name || s.email]));
  const byId = new Map((data?.bookings ?? []).map(b => [b.id, b]));
  const open = data?.bookings.filter(b => isOpenStatus(b.status)).length ?? 0;

  return (
    <section>
      <div className="adm-head">
        <h1>De urmărit</h1>
        <span className="adm-actions adm-actions--inline">
          <button type="button" className="adm-btn" onClick={reload}>Reîncarcă</button>
          <a className="adm-btn adm-btn--primary" href="#/dosare/nou">Dosar nou</a>
        </span>
      </div>
      <p className="adm-muted">Opțiunile care expiră în 2 zile, plățile cu scadența în 7 zile și plecările din următoarele 14 zile fără documente trimise. {open} dosare deschise.</p>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {!data && !error && <Loading />}
      {data && (items.length === 0 ? <div className="adm-card"><p>Nimic urgent. 🎉</p></div> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Termen</th><th>Ce</th><th>Dosar</th><th>Client</th><th>Sumă</th><th>Responsabil</th></tr></thead>
            <tbody>
              {items.map((f: FollowUp) => {
                const b = byId.get(f.bookingId)!;
                const c = data.clients.get(b.client_id);
                return (
                  <tr key={f.bookingId + f.kind} className={f.overdue ? 'is-overdue' : undefined}>
                    <td>{formatDateRo(f.date)}{f.overdue && <><br /><strong className="adm-error">depășit</strong></>}</td>
                    <td>{alertLabels[f.kind]}</td>
                    <td><a href={`#/dosare/${b.id}`}>{b.number}</a><br /><span className="adm-muted">{b.title}</span></td>
                    <td>{c ? clientName(c) : '—'}{c?.phone && <><br /><a href={`tel:${c.phone}`}>{c.phone}</a></>}</td>
                    <td>{f.amount !== undefined ? money(f.amount, b.currency) : '—'}</td>
                    <td>{b.assigned_to ? names.get(b.assigned_to) ?? '—' : <span className="adm-muted">nealocat</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}

// ─── Lista dosarelor ───────────────────────────────────────────────────────────────────────────────────────
export function BookingList({ db, staff }: { db: SupabaseClient; staff: Staff[] }) {
  const { data, error, reload } = useOverview(db);
  const [filter, setFilter] = useState<BookingStatus | 'deschise' | 'toate'>('deschise');
  const [q, setQ] = useState('');
  const names = new Map(staff.map(s => [s.user_id, s.full_name || s.email]));
  const needle = q.trim().toLowerCase();
  const rows = (data?.bookings ?? []).filter(b => {
    if (filter === 'deschise' ? !isOpenStatus(b.status) : filter !== 'toate' && b.status !== filter) return false;
    if (!needle) return true;
    const c = data!.clients.get(b.client_id);
    return [b.number, b.title, b.destination, b.to_booking_code, b.supplier_name, c ? clientName(c) : '', c?.phone ?? '', c?.email ?? '']
      .some(v => v.toLowerCase().includes(needle));
  });
  const count = (s: BookingStatus) => data?.bookings.filter(b => b.status === s).length ?? 0;

  return (
    <section>
      <div className="adm-head">
        <h1>Dosare</h1>
        <span className="adm-actions adm-actions--inline">
          <button type="button" className="adm-btn" onClick={reload}>Reîncarcă</button>
          <a className="adm-btn adm-btn--primary" href="#/dosare/nou">Dosar nou</a>
        </span>
      </div>
      <div className="adm-filters">
        <div className="adm-tabs" role="group" aria-label="Filtrează după status">
          <button type="button" aria-pressed={filter === 'deschise'} onClick={() => setFilter('deschise')}>Deschise</button>
          {bookingStatusOrder.map(s => <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>{bookingStatusLabels[s]} ({count(s)})</button>)}
          <button type="button" aria-pressed={filter === 'toate'} onClick={() => setFilter('toate')}>Toate ({data?.bookings.length ?? 0})</button>
        </div>
        <label className="adm-search"><span className="visually-hidden">Caută</span>
          <input type="search" placeholder="Număr, client, telefon, cod TO, destinație" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {!data && !error && <Loading />}
      {data && (rows.length === 0 ? <p className="adm-muted">Niciun dosar{needle ? ' pentru căutarea ta' : ''}.</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Dosar</th><th>Client</th><th>Ce</th><th>Plecare</th><th>Status</th><th>De încasat</th><th>Responsabil</th></tr></thead>
            <tbody>
              {rows.map(b => {
                const c = data.clients.get(b.client_id);
                const m = data.money.get(b.id)!;
                return (
                  <tr key={b.id}>
                    <td><a href={`#/dosare/${b.id}`}>{b.number}</a><br /><span className="adm-muted">{formatWhen(b.created_at)}</span></td>
                    <td>{c ? <a href={`#/clienti/${c.id}`}>{clientName(c)}</a> : '—'}<br /><span className="adm-muted">{c?.phone}</span></td>
                    <td>{b.title}<br /><span className="adm-muted">{[b.destination, b.supplier_name].filter(Boolean).join(' · ')}</span></td>
                    <td>{dateOr(b.departure_date)}</td>
                    <td><StatusPill s={b.status} /></td>
                    <td>{m.clientBalance > 0 ? money(m.clientBalance, b.currency) : <span className="adm-muted">—</span>}</td>
                    <td>{b.assigned_to ? names.get(b.assigned_to) ?? '—' : <span className="adm-muted">nealocat</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}

// ─── Formularul clientului ─────────────────────────────────────────────────────────────────────────────────
const emptyClient = (): ClientInput => ({ first_name: '', last_name: '', phone: '', email: '', address: '', birth_date: null, notes: '' });

function ClientFields({ value, onChange, errors, idp }: { value: ClientInput; onChange: (c: ClientInput) => void; errors: Partial<Record<keyof ClientInput, string>>; idp: string }) {
  const f = (k: keyof ClientInput, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`${idp}-${k}`}>{label}</label>
      <input id={`${idp}-${k}`} value={(value[k] as string | null) ?? ''} aria-invalid={errors[k] ? true : undefined}
        onChange={e => onChange({ ...value, [k]: e.target.value })} {...props} />
      {errors[k] && <p className="adm-error adm-field-error">{errors[k]}</p>}
    </div>
  );
  return (
    <>
      <div className="adm-grid">
        {f('first_name', 'Prenume', { maxLength: 60, autoComplete: 'off' })}
        {f('last_name', 'Nume', { maxLength: 60, autoComplete: 'off' })}
      </div>
      <div className="adm-grid adm-grid--3 adm-grid--fields">
        {f('phone', 'Telefon', { inputMode: 'tel' })}
        {f('email', 'E-mail', { type: 'email' })}
        {f('birth_date', 'Data nașterii', { type: 'date', max: todayIso() })}
      </div>
      {f('address', 'Adresa (pentru contract și factură)', { maxLength: 300 })}
    </>
  );
}

// ─── Dosar nou ─────────────────────────────────────────────────────────────────────────────────────────────
export function BookingNew({ db, me, query }: { db: SupabaseClient; me: Staff; query: URLSearchParams }) {
  const requestId = query.get('cerere');
  const clientId = query.get('client');
  const offerId = query.get('oferta');
  const [clients, setClients] = useState<Client[] | null>(null);
  const [catalog, setCatalog] = useState<AdminRow[]>([]);
  const [request, setRequest] = useState<ClientRequest | null>(null);
  const [mode, setMode] = useState<'existent' | 'nou'>('existent');
  const [pick, setPick] = useState<Client | null>(null);
  const [search, setSearch] = useState('');
  const [nc, setNc] = useState<ClientInput>(emptyClient());
  const [ncErrors, setNcErrors] = useState<Partial<Record<keyof ClientInput, string>>>({});
  const [draft, setDraft] = useState<BookingDraft>({ ...emptyBookingDraft(), assigned_to: me.user_id, request_id: requestId });
  const [pkgId, setPkgId] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadClients(db).then(list => { setClients(list); const c = clientId ? list.find(x => x.id === clientId) : undefined; if (c) { setPick(c); setSearch(clientName(c)); } })
      .catch(e => setMsg({ kind: 'err', text: friendlyError(e) }));
    loadCatalogRows(db).then(rows => setCatalog(rows.filter(r => r.published))).catch(() => setCatalog([]));
    if (requestId) {
      db.from('requests').select('*').eq('id', requestId).maybeSingle().then(({ data }) => {
        if (!data) return;
        const r = data as ClientRequest;
        setRequest(r);
        setSearch(r.phone);
        setNc({ ...emptyClient(), ...splitName(r.name), phone: r.phone });
        setDraft(d => ({ ...d, notes: `Cererea clientului (${formatWhen(r.created_at)}):\n${r.message}` }));
      });
    }
  }, [db, requestId, clientId]);

  const packages = useMemo(() => catalog.filter(r => r.entity === 'package').map(r => r.data as unknown as TravelPackage).sort((a, b) => a.title.localeCompare(b.title, 'ro')), [catalog]);
  const today = todayIso();
  const offersOf = (id: string) => catalog.filter(r => r.entity === 'offer' && r.parent_id === id).map(r => r.data as unknown as Offer)
    .filter(o => o.departureDate >= today).sort((a, b) => a.departureDate.localeCompare(b.departureDate));

  function applyOffer(o: Offer) {
    const p = packages.find(x => x.id === o.packageId);
    if (!p) return;
    const sup = catalog.find(r => r.entity === 'supplier' && r.id === p.source.supplierId)?.data as unknown as Supplier | undefined;
    const dest = p.destinationIds.map(id => (catalog.find(r => r.entity === 'destination' && r.id === id)?.data as unknown as Destination | undefined)?.name ?? id).join(', ');
    setPkgId(p.id);
    setDraft(d => ({ ...draftFromOffer(o, p, sup, dest), assigned_to: d.assigned_to, request_id: d.request_id, notes: d.notes }));
  }
  useEffect(() => {
    if (!offerId || !catalog.length) return;
    const o = catalog.find(r => r.entity === 'offer' && r.id === offerId);
    if (o) applyOffer(o.data as unknown as Offer);
  }, [offerId, catalog]);

  const found = clients ? matchClients(clients, search).slice(0, 8) : [];

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const problems = validateBooking(draft);
    let input: ClientInput | null = null;
    if (mode === 'nou') {
      input = normalizeClient(nc);
      const errs = validateClient(input);
      setNcErrors(errs);
      if (Object.keys(errs).length) problems.unshift('Corectează datele clientului.');
    } else if (!pick) problems.unshift('Alege clientul (titularul) sau adaugă unul nou.');
    if (problems.length) { setMsg({ kind: 'err', text: problems.join(' ') }); return; }
    setBusy(true);
    try {
      let client = pick!;
      if (input) {
        client = await insertClient(db, input);
        // dacă pasul următor eșuează, la reîncercare nu se mai creează încă un client
        setPick(client); setMode('existent'); setSearch(client.phone || client.email);
      }
      const b = await createBooking(db, draft, client);
      location.hash = `#/dosare/${b.id}`;
    } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
    finally { setBusy(false); }
  }

  if (!clients) return msg ? <Feedback msg={msg} /> : <Loading />;
  return (
    <section>
      <p><a href="#/dosare">← Dosare</a></p>
      <div className="adm-head"><h1>Dosar nou</h1></div>
      {request && (
        <div className="adm-card adm-card--note">
          <h2>Pornește din cererea din {formatWhen(request.created_at)}</h2>
          <p className="adm-message">{request.message}</p>
          <p className="adm-muted">{request.name || 'fără nume'} · {request.phone} · status cerere: {statusLabels[request.status]}</p>
        </div>
      )}
      <form onSubmit={save} noValidate>
        <div className="adm-card">
          <h2>1. Clientul (titularul)</h2>
          <div className="adm-tabs" role="group" aria-label="Client">
            <button type="button" aria-pressed={mode === 'existent'} onClick={() => setMode('existent')}>Client existent</button>
            <button type="button" aria-pressed={mode === 'nou'} onClick={() => setMode('nou')}>Client nou</button>
          </div>
          {mode === 'existent' ? (
            <>
              <label htmlFor="bn-search">Caută după nume, telefon sau e-mail</label>
              <input id="bn-search" type="search" value={search} onChange={e => { setSearch(e.target.value); setPick(null); }} />
              {pick ? (
                <p className="adm-ok">Ales: <strong>{clientName(pick)}</strong> · {pick.phone || pick.email} <button type="button" className="adm-link" onClick={() => setPick(null)}>schimbă</button></p>
              ) : search.trim() && (found.length ? (
                <ul className="adm-picklist">
                  {found.map(c => <li key={c.id}><button type="button" onClick={() => setPick(c)}>{clientName(c)} <span className="adm-muted">· {[c.phone, c.email].filter(Boolean).join(' · ')}</span></button></li>)}
                </ul>
              ) : <p className="adm-muted">Niciun client găsit. <button type="button" className="adm-link" onClick={() => setMode('nou')}>Adaugă client nou</button></p>)}
            </>
          ) : <ClientFields value={nc} onChange={setNc} errors={ncErrors} idp="bn" />}
        </div>

        <div className="adm-card">
          <h2>2. Ce se rezervă</h2>
          <div className="adm-grid">
            <div>
              <label htmlFor="bn-pkg">Din catalog (opțional)</label>
              <select id="bn-pkg" value={pkgId} onChange={e => { setPkgId(e.target.value); }}>
                <option value="">— completez manual —</option>
                {packages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="bn-offer">Plecarea</label>
              <select id="bn-offer" value={draft.offer_id} disabled={!pkgId} onChange={e => { const o = offersOf(pkgId).find(x => x.id === e.target.value); if (o) applyOffer(o); }}>
                <option value="">Alege data…</option>
                {pkgId && offersOf(pkgId).map(o => <option key={o.id} value={o.id}>{formatDateRo(o.departureDate)} · {o.departureCity ?? 'fără transport'} · {formatMoney(o.price.amount, o.price.currency)}{o.price.basis === 'per-person' ? '/pers.' : ''}</option>)}
              </select>
            </div>
          </div>
          <BookingFields draft={draft} onChange={setDraft} idp="bn" />
        </div>
        <Feedback msg={msg} />
        <div className="adm-actions"><button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? 'Se deschide…' : 'Deschide dosarul'}</button></div>
      </form>
    </section>
  );
}

/** Câmpurile comune: ce s-a vândut, la tour-operator, bani. Sumele se țin ca numere. */
function BookingFields({ draft, onChange, idp, staff }: { draft: BookingDraft; onChange: (d: BookingDraft) => void; idp: string; staff?: Staff[] }) {
  const set = (patch: Partial<BookingDraft>) => onChange({ ...draft, ...patch });
  const text = (k: keyof BookingDraft, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`${idp}-${k}`}>{label}</label>
      <input id={`${idp}-${k}`} value={(draft[k] as string | null) ?? ''} onChange={e => set({ [k]: e.target.value || (props.type === 'date' ? null : '') } as Partial<BookingDraft>)} {...props} />
    </div>
  );
  const amount = (k: 'price_total' | 'commission_value' | 'deposit_amount', label: string) => (
    <AmountInput id={`${idp}-${k}`} label={label} value={draft[k]} onChange={v => set({ [k]: v } as Partial<BookingDraft>)} />
  );
  return (
    <>
      {text('title', 'Titlu (ce s-a vândut)', { maxLength: 200 })}
      <div className="adm-grid">
        {text('destination', 'Destinație', { maxLength: 200 })}
        {text('supplier_name', 'Tour-operator', { maxLength: 120 })}
      </div>
      <div className="adm-grid adm-grid--3 adm-grid--fields">
        {text('departure_date', 'Plecare', { type: 'date' })}
        {text('return_date', 'Întoarcere', { type: 'date' })}
        {text('departure_city', 'Oraș plecare', { maxLength: 80 })}
      </div>
      <h3 className="adm-subhead">La tour-operator</h3>
      <div className="adm-grid adm-grid--3 adm-grid--fields">
        {text('to_booking_code', 'Codul rezervării la TO', { maxLength: 60 })}
        <div>
          <label htmlFor={`${idp}-opt`}>Opțiunea expiră</label>
          <input id={`${idp}-opt`} type="datetime-local" value={draft.option_expires_at ? toLocalInput(draft.option_expires_at) : ''}
            onChange={e => set({ option_expires_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
        </div>
        {text('to_payment_due', 'Plata către TO până la', { type: 'date' })}
      </div>
      <h3 className="adm-subhead">Bani</h3>
      <div className="adm-grid adm-grid--3 adm-grid--fields">
        {amount('price_total', 'Prețul tour-operatorului (total dosar)')}
        <div>
          <label htmlFor={`${idp}-cur`}>Moneda</label>
          <select id={`${idp}-cur`} value={draft.currency} onChange={e => set({ currency: e.target.value as BookingDraft['currency'] })}><option>EUR</option><option>RON</option></select>
        </div>
        <div>
          <label htmlFor={`${idp}-ctype`}>Comision VOYA</label>
          <div className="adm-inline">
            <AmountInput id={`${idp}-commission_value`} label="" value={draft.commission_value} onChange={v => set({ commission_value: v })} />
            <select aria-label="Tipul comisionului" value={draft.commission_type} id={`${idp}-ctype`} onChange={e => set({ commission_type: e.target.value as 'percent' | 'fixed' })}>
              <option value="percent">%</option><option value="fixed">{draft.currency}</option>
            </select>
          </div>
        </div>
      </div>
      <div className="adm-grid adm-grid--3 adm-grid--fields">
        {amount('deposit_amount', 'Avans cerut clientului')}
        {text('deposit_due', 'Avansul până la', { type: 'date' })}
        {text('balance_due', 'Restul până la', { type: 'date' })}
      </div>
      {staff && (
        <div className="adm-grid">
          <div>
            <label htmlFor={`${idp}-assigned`}>Responsabil</label>
            <select id={`${idp}-assigned`} value={draft.assigned_to ?? ''} onChange={e => set({ assigned_to: e.target.value || null })}>
              <option value="">Nealocat</option>
              {staff.filter(s => s.active).map(s => <option key={s.user_id} value={s.user_id}>{s.full_name || s.email}</option>)}
            </select>
          </div>
        </div>
      )}
      <label htmlFor={`${idp}-notes`}>Notițe interne</label>
      <textarea id={`${idp}-notes`} rows={4} maxLength={4000} value={draft.notes} onChange={e => set({ notes: e.target.value })} />
    </>
  );
}

function AmountInput({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(value ? String(value).replace('.', ',') : '');
  useEffect(() => { if (num(text) !== value) setText(value ? String(value).replace('.', ',') : ''); }, [value]);
  return (
    <div>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} inputMode="decimal" value={text} aria-label={label || undefined}
        onChange={e => { setText(e.target.value); const n = num(e.target.value); if (n !== null && n >= 0) onChange(n); }} />
    </div>
  );
}

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ─── Fișa dosarului ────────────────────────────────────────────────────────────────────────────────────────
export function BookingDetail({ db, id, staff, me }: { db: SupabaseClient; id: string; staff: Staff[]; me: Staff }) {
  const [bundle, setBundle] = useState<BookingBundle | null | undefined>(undefined);
  const [historyRows, setHistory] = useState<AuditEntry[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setBundle(await loadBookingBundle(db, id));
      setHistory(await loadHistory(db, 'bookings', id));
    } catch (e) { setError(friendlyError(e)); setBundle(null); }
  }, [db, id]);
  useEffect(() => { load(); }, [load]);

  if (bundle === undefined) return <Loading />;
  if (!bundle) return <div className="adm-card"><h1>Dosarul nu există</h1><p>{error}</p><a href="#/dosare">← Dosare</a></div>;
  const { booking: b, client, travelers, extras, payments } = bundle;
  const m = bookingMoney(b, extras, payments);
  const alerts = followUps(b, m, new Date());
  const names = new Map(staff.map(s => [s.user_id, s.full_name || s.email]));

  return (
    <section>
      <p><a href="#/dosare">← Dosare</a></p>
      <div className="adm-head">
        <h1>{b.number} <span className="adm-head__sub">{b.title}</span></h1>
        <StatusPill s={b.status} />
      </div>
      {alerts.length > 0 && (
        <ul className="adm-alerts">
          {alerts.map(a => <li key={a.kind} className={a.overdue ? 'is-overdue' : undefined}><strong>{alertLabels[a.kind]}</strong>: {formatDateRo(a.date)}{a.overdue ? ' (depășit)' : ''}{a.amount !== undefined ? ` · ${money(a.amount, b.currency)}` : ''}</li>)}
        </ul>
      )}
      <div className="adm-detail">
        <div>
          <StatusCard db={db} b={b} onSaved={load} />
          <MoneyCard b={b} m={m} />
        </div>
        <div className="adm-card">
          <h2>Client (titular)</h2>
          {client ? (
            <dl className="adm-dl">
              <dt>Nume</dt><dd><a href={`#/clienti/${client.id}`}>{clientName(client)}</a></dd>
              <dt>Telefon</dt><dd>{client.phone ? <a href={`tel:${client.phone}`}>{client.phone}</a> : '—'}</dd>
              <dt>E-mail</dt><dd>{client.email ? <a href={`mailto:${client.email}`}>{client.email}</a> : '—'}</dd>
              <dt>Adresa</dt><dd>{client.address || <span className="adm-muted">lipsește (necesară la contract)</span>}</dd>
            </dl>
          ) : <p className="adm-muted">Clientul nu mai există.</p>}
          {bundle.request && <p className="adm-muted">Pornit din <a href={`#/cereri/${bundle.request.id}`}>cererea din {formatWhen(bundle.request.created_at)}</a>.</p>}
          {b.offer_id && <p className="adm-muted">Oferta din catalog: <a href={`#/oferte/${encodeURIComponent(b.package_id)}`}>{b.package_id}</a> · {b.offer_id}</p>}
          <p className="adm-muted">Deschis {formatWhen(b.created_at)} de {b.created_by ? names.get(b.created_by) ?? 'un membru al echipei' : '—'}.</p>
        </div>
      </div>

      <TravelersCard db={db} b={b} travelers={travelers} onSaved={load} />
      <EditCard db={db} b={b} staff={staff} onSaved={load} />
      <PaymentsCard db={db} b={b} payments={payments} m={m} onSaved={load} />
      <ExtrasCard db={db} b={b} extras={extras} onSaved={load} />
      <BookingPaperwork db={db} parts={bundle} onChanged={load} />

      <div className="adm-card">
        <h2>Istoric</h2>
        <BookingHistory rows={historyRows} names={names} currency={b.currency} />
      </div>
      {me.role === 'admin' && <DangerZone db={db} b={b} />}
    </section>
  );
}

function StatusCard({ db, b, onSaved }: { db: SupabaseClient; b: Booking; onSaved: () => void }) {
  const [status, setStatus] = useState<BookingStatus>(b.status);
  const [reason, setReason] = useState(b.cancel_reason);
  const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => { setStatus(b.status); setReason(b.cancel_reason); }, [b.status, b.cancel_reason]);
  async function save() {
    if (status === 'anulat' && !reason.trim()) { setMsg({ kind: 'err', text: 'Scrie motivul anulării.' }); return; }
    try { await updateBooking(db, b.id, { status, cancel_reason: status === 'anulat' ? reason.trim() : b.cancel_reason }); setMsg({ kind: 'ok', text: 'Status salvat.' }); onSaved(); }
    catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }
  return (
    <div className="adm-card">
      <h2>Status</h2>
      <ol className="adm-steps">
        {bookingStatusOrder.filter(s => s !== 'anulat').map(s => (
          <li key={s} className={s === b.status ? 'is-current' : bookingStatusOrder.indexOf(s) < bookingStatusOrder.indexOf(b.status) && b.status !== 'anulat' ? 'is-done' : undefined}>{bookingStatusLabels[s]}</li>
        ))}
      </ol>
      <label htmlFor="bd-status">Schimbă statusul</label>
      <div className="adm-inline">
        <select id="bd-status" value={status} onChange={e => setStatus(e.target.value as BookingStatus)}>
          {bookingStatusOrder.map(s => <option key={s} value={s}>{bookingStatusLabels[s]}</option>)}
        </select>
        <button type="button" className="adm-btn" disabled={status === b.status && reason === b.cancel_reason} onClick={save}>Salvează</button>
      </div>
      {status === 'anulat' && <><label htmlFor="bd-reason">Motivul anulării</label><input id="bd-reason" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></>}
      {b.status === 'anulat' && b.cancel_reason && <p className="adm-muted">Anulat: {b.cancel_reason}</p>}
      <Feedback msg={msg} />
    </div>
  );
}

function MoneyCard({ b, m }: { b: Booking; m: ReturnType<typeof bookingMoney> }) {
  const c = b.currency;
  return (
    <div className="adm-card">
      <h2>Bani</h2>
      <dl className="adm-dl adm-dl--money">
        <dt>Prețul tour-operatorului</dt><dd>{money(b.price_total, c)}</dd>
        {m.extrasTotal > 0 && <><dt>Servicii extra</dt><dd>{money(m.extrasTotal, c)}</dd></>}
        <dt><strong>Total client</strong></dt><dd><strong>{money(m.clientTotal, c)}</strong></dd>
        <dt>Încasat de la client</dt><dd>{money(m.paidByClient, c)}</dd>
        <dt><strong>Rest de încasat</strong></dt><dd><strong>{money(m.clientBalance, c)}</strong>{b.balance_due && m.clientBalance > 0 ? <span className="adm-muted"> · până la {formatDateRo(b.balance_due)}</span> : null}</dd>
        {m.depositOutstanding > 0 && <><dt>Din care avans</dt><dd>{money(m.depositOutstanding, c)}{b.deposit_due ? <span className="adm-muted"> · până la {formatDateRo(b.deposit_due)}</span> : null}</dd></>}
        <dt>Comision VOYA</dt><dd>{money(m.commission, c)}{b.commission_type === 'percent' ? <span className="adm-muted"> ({b.commission_value}%)</span> : null}</dd>
        <dt>De plătit tour-operatorului</dt><dd>{money(m.dueToOperator, c)}</dd>
        <dt>Plătit tour-operatorului</dt><dd>{money(m.paidToOperator, c)}</dd>
        <dt><strong>Rest către TO</strong></dt><dd><strong>{money(m.operatorBalance, c)}</strong>{b.to_payment_due && m.operatorBalance > 0 ? <span className="adm-muted"> · până la {formatDateRo(b.to_payment_due)}</span> : null}</dd>
      </dl>
      {m.clientBalance < 0 && <p className="adm-error">Clientul a plătit mai mult decât totalul ({money(-m.clientBalance, c)}).</p>}
    </div>
  );
}

function EditCard({ db, b, staff, onSaved }: { db: SupabaseClient; b: Booking; staff: Staff[]; onSaved: () => void }) {
  const initial = (): BookingDraft => {
    const { id: _i, number: _n, created_at: _c, updated_at: _u, created_by: _cb, client_id: _cl, cancel_reason: _cr, ...rest } = b;
    return { ...rest, price_total: Number(b.price_total), commission_value: Number(b.commission_value), deposit_amount: Number(b.deposit_amount) };
  };
  const [draft, setDraft] = useState<BookingDraft>(initial);
  const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => setDraft(initial()), [b.updated_at]);
  async function save(e: FormEvent) {
    e.preventDefault();
    const problems = validateBooking(draft);
    if (problems.length) { setMsg({ kind: 'err', text: problems.join(' ') }); return; }
    const { request_id: _r, package_id: _p, offer_id: _o, status: _s, ...patch } = draft;
    try { await updateBooking(db, b.id, patch as BookingPatch); setMsg({ kind: 'ok', text: 'Dosar salvat.' }); onSaved(); }
    catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  return (
    <details className="adm-card adm-collapsible" open={!b.price_total}>
      <summary><h2>Detaliile dosarului</h2><span className="adm-muted">ce s-a vândut, tour-operator, termene, bani</span></summary>
      <form onSubmit={save} noValidate>
        <BookingFields draft={draft} onChange={setDraft} idp="bd" staff={staff} />
        <Feedback msg={msg} />
        <div className="adm-actions"><button className="adm-btn adm-btn--primary">Salvează dosarul</button></div>
      </form>
    </details>
  );
}

type TravelerRow = Omit<Traveler, 'booking_id'>;
function TravelersCard({ db, b, travelers, onSaved }: { db: SupabaseClient; b: Booking; travelers: Traveler[]; onSaved: () => void }) {
  const [rows, setRows] = useState<TravelerRow[]>(travelers);
  const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => setRows(travelers), [travelers]);
  const set = (i: number, patch: Partial<TravelerRow>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const dirty = JSON.stringify(rows) !== JSON.stringify(travelers);
  async function save() {
    const bad = rows.findIndex(r => !r.first_name.trim() || !r.last_name.trim());
    if (bad >= 0) { setMsg({ kind: 'err', text: `Turistul ${bad + 1}: completează numele și prenumele.` }); return; }
    try { await saveTravelers(db, b.id, travelers, rows); setMsg({ kind: 'ok', text: 'Turiștii au fost salvați.' }); onSaved(); }
    catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }
  return (
    <div className="adm-card">
      <h2>Turiști ({rows.length})</h2>
      <div className="adm-table-wrap">
        <table className="adm-table adm-table--form">
          <thead><tr><th>#</th><th>Prenume</th><th>Nume</th><th>Data nașterii</th><th>Vârsta la plecare</th><th>Titular</th><th></th></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const age = ageAt(r.birth_date, b.departure_date);
              return (
                <tr key={r.id || `n${i}`}>
                  <td>{i + 1}</td>
                  <td><input aria-label={`Prenume turist ${i + 1}`} maxLength={60} value={r.first_name} onChange={e => set(i, { first_name: e.target.value })} /></td>
                  <td><input aria-label={`Nume turist ${i + 1}`} maxLength={60} value={r.last_name} onChange={e => set(i, { last_name: e.target.value })} /></td>
                  <td><input type="date" aria-label={`Data nașterii turist ${i + 1}`} max={todayIso()} value={r.birth_date ?? ''} onChange={e => set(i, { birth_date: e.target.value || null })} /></td>
                  <td>{age === null ? '—' : `${age} ani${age < 18 ? ' (copil)' : ''}`}</td>
                  <td>{r.is_holder ? 'da' : ''}</td>
                  <td><button type="button" className="adm-btn adm-btn--small" aria-label={`Scoate turistul ${i + 1}`} onClick={() => setRows(rows.filter((_, k) => k !== i))}>×</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Feedback msg={msg} />
      <div className="adm-actions">
        <button type="button" className="adm-btn" onClick={() => setRows([...rows, { id: '', position: rows.length, first_name: '', last_name: rows[0]?.last_name ?? '', birth_date: null, is_holder: false }])}>+ Adaugă turist</button>
        <button type="button" className="adm-btn adm-btn--primary" disabled={!dirty} onClick={save}>Salvează turiștii</button>
      </div>
      <p className="adm-muted">Datele de pașaport sau de buletin nu se păstrează aici: le introduci direct în portalul tour-operatorului.</p>
    </div>
  );
}

function PaymentsCard({ db, b, payments, m, onSaved }: { db: SupabaseClient; b: Booking; payments: Payment[]; m: ReturnType<typeof bookingMoney>; onSaved: () => void }) {
  const [form, setForm] = useState({ direction: 'client' as Payment['direction'], amount: '', paid_on: todayIso(), method: 'transfer' as PaymentMethod, reference: '', note: '' });
  const [msg, setMsg] = useState<Msg>(null);
  async function add(e: FormEvent) {
    e.preventDefault();
    const amount = num(form.amount);
    if (!amount || amount <= 0) { setMsg({ kind: 'err', text: 'Suma trebuie să fie un număr pozitiv.' }); return; }
    try {
      await addPayment(db, { booking_id: b.id, direction: form.direction, amount, paid_on: form.paid_on, method: form.method, reference: form.reference.trim(), note: form.note.trim() });
      setForm({ ...form, amount: '', reference: '', note: '' }); setMsg({ kind: 'ok', text: 'Plata a fost înregistrată.' }); onSaved();
    } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  async function remove(p: Payment) {
    if (!confirm(`Anulezi înregistrarea plății de ${money(p.amount, b.currency)} din ${formatDateRo(p.paid_on)}? Rămâne în istoric.`)) return;
    try { await removePayment(db, p.id); onSaved(); } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  const suggest = form.direction === 'client' ? (m.depositOutstanding > 0 ? m.depositOutstanding : m.clientBalance) : m.operatorBalance;
  return (
    <div className="adm-card">
      <h2>Plăți</h2>
      {payments.length === 0 ? <p className="adm-muted">Nicio plată înregistrată.</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Data</th><th>Tip</th><th>Sumă</th><th>Metodă</th><th>Referință / notă</th><th></th></tr></thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td>{formatDateRo(p.paid_on)}</td>
                  <td>{p.direction === 'client' ? 'Încasare de la client' : 'Plată către tour-operator'}</td>
                  <td>{money(Number(p.amount), b.currency)}</td>
                  <td>{paymentMethodLabels[p.method]}</td>
                  <td>{[p.reference, p.note].filter(Boolean).join(' · ') || '—'}</td>
                  <td><button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => remove(p)}>Anulează</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form className="adm-payform" onSubmit={add} noValidate>
        <select aria-label="Tipul plății" value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value as Payment['direction'] })}>
          <option value="client">Încasare de la client</option><option value="tour-operator">Plată către tour-operator</option>
        </select>
        <input aria-label={`Suma (${b.currency})`} inputMode="decimal" placeholder={suggest > 0 ? `${String(suggest).replace('.', ',')} ${b.currency}` : `Suma (${b.currency})`} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
        <input aria-label="Data plății" type="date" value={form.paid_on} onChange={e => setForm({ ...form, paid_on: e.target.value })} />
        <select aria-label="Metoda" value={form.method} onChange={e => setForm({ ...form, method: e.target.value as PaymentMethod })}>
          {paymentMethods.map(x => <option key={x} value={x}>{paymentMethodLabels[x]}</option>)}
        </select>
        <input aria-label="Referință (chitanță, OP, tranzacție)" placeholder="Referință (chitanță, OP)" maxLength={120} value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} />
        <button className="adm-btn adm-btn--primary">Înregistrează</button>
      </form>
      <Feedback msg={msg} />
      <p className="adm-muted">Plățile nu se modifică: o greșeală se anulează (rămâne în istoric) și se înregistrează din nou. Factura și plata prin link vin la 0.3.4.</p>
    </div>
  );
}

function ExtrasCard({ db, b, extras, onSaved }: { db: SupabaseClient; b: Booking; extras: Extra[]; onSaved: () => void }) {
  const [form, setForm] = useState({ kind: 'asigurare' as ExtraKind, description: '', supplier: '', price: '' });
  const [msg, setMsg] = useState<Msg>(null);
  async function add(e: FormEvent) {
    e.preventDefault();
    const price = num(form.price);
    if (price === null || price < 0) { setMsg({ kind: 'err', text: 'Prețul nu este valid.' }); return; }
    try { await addExtra(db, { booking_id: b.id, kind: form.kind, description: form.description.trim(), supplier: form.supplier.trim(), price }); setForm({ ...form, description: '', supplier: '', price: '' }); setMsg(null); onSaved(); }
    catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  return (
    <div className="adm-card">
      <h2>Servicii extra</h2>
      {extras.length === 0 ? <p className="adm-muted">Niciun serviciu extra.</p> : (
        <ul className="adm-list">
          {extras.map(x => (
            <li key={x.id}>
              <span><strong>{extraKindLabels[x.kind]}</strong>{x.description && ` · ${x.description}`}{x.supplier && <span className="adm-muted"> · {x.supplier}</span>}</span>
              <span>{money(Number(x.price), b.currency)} <button type="button" className="adm-btn adm-btn--small" onClick={async () => { if (confirm('Scoți serviciul?')) { await removeExtra(db, x.id).catch(err => setMsg({ kind: 'err', text: friendlyError(err) })); onSaved(); } }}>×</button></span>
            </li>
          ))}
        </ul>
      )}
      <form className="adm-payform" onSubmit={add} noValidate>
        <select aria-label="Tipul serviciului" value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value as ExtraKind })}>
          {extraKinds.map(k => <option key={k} value={k}>{extraKindLabels[k]}</option>)}
        </select>
        <input aria-label="Descriere" placeholder="Descriere (ex. storno + medicală)" maxLength={200} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <input aria-label="Furnizor" placeholder="Furnizor" maxLength={120} value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} />
        <input aria-label={`Preț (${b.currency})`} inputMode="decimal" placeholder={`Preț (${b.currency})`} value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
        <button className="adm-btn">Adaugă</button>
      </form>
      <Feedback msg={msg} />
    </div>
  );
}

function DangerZone({ db, b }: { db: SupabaseClient; b: Booking }) {
  const [msg, setMsg] = useState<Msg>(null);
  async function remove() {
    if (!confirm(`Ștergi definitiv dosarul ${b.number} cu turiștii, plățile și serviciile lui? Pentru o rezervare renunțată folosește statusul „Anulat”.`)) return;
    try { await deleteBooking(db, b.id); location.hash = '#/dosare'; } catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }
  return (
    <div className="adm-card adm-card--danger">
      <h2>Administrare</h2>
      <p className="adm-muted">Ștergerea e definitivă și se folosește doar pentru dosare deschise din greșeală.</p>
      <button type="button" className="adm-btn adm-btn--danger" onClick={remove}>Șterge dosarul</button>
      <Feedback msg={msg} />
    </div>
  );
}

const fieldNames: Record<string, string> = {
  status: 'Status', assigned_to: 'Responsabil', title: 'Titlu', destination: 'Destinație', supplier_name: 'Tour-operator',
  departure_date: 'Plecare', return_date: 'Întoarcere', departure_city: 'Oraș plecare', to_booking_code: 'Cod TO',
  option_expires_at: 'Opțiunea expiră', currency: 'Moneda', price_total: 'Preț TO', commission_type: 'Tip comision',
  commission_value: 'Comision', deposit_amount: 'Avans', deposit_due: 'Avans până la', balance_due: 'Rest până la',
  to_payment_due: 'Plata către TO până la', notes: 'Notițe', cancel_reason: 'Motivul anulării', client_id: 'Client',
  first_name: 'Prenume', last_name: 'Nume', birth_date: 'Data nașterii', position: 'Ordinea', is_holder: 'Titular',
  kind: 'Tip', description: 'Descriere', supplier: 'Furnizor', price: 'Preț', supplier_id: 'Cod furnizor',
};
const partNames: Record<string, string> = {
  booking_travelers: 'turist', booking_extras: 'serviciu extra', booking_payments: 'plată', booking_documents: 'document', booking_contracts: 'link de contract',
};

function BookingHistory({ rows, names, currency }: { rows: AuditEntry[]; names: Map<string, string>; currency: Booking['currency'] }) {
  if (!rows.length) return <p className="adm-muted">Nicio modificare înregistrată.</p>;
  const show = (k: string, v: unknown) => {
    if (v === null || v === '') return '—';
    if (k === 'status') return bookingStatusLabels[v as BookingStatus] ?? String(v);
    if (k === 'assigned_to') return names.get(String(v)) ?? 'alt membru';
    if (k === 'notes' && String(v).length > 60) return String(v).slice(0, 60) + '…';
    return String(v);
  };
  const describe = (h: AuditEntry): ReactNode => {
    const c = h.changes as Record<string, unknown>;
    const part = typeof c.parte === 'string' ? partNames[c.parte] ?? c.parte : null;
    if (c.parte === 'booking_contracts' && h.action === 'UPDATE') {
      if (c.accepted_at) return 'contractul a fost acceptat online de client';
      if (c.revoked_at) return 'a anulat linkul de contract';
    }
    if (c.parte === 'booking_contracts' && h.action === 'INSERT') return 'a creat un link de acceptare a contractului';
    if (c.parte === 'booking_documents' && h.action === 'INSERT') return `a încărcat un document (${String(c.file_name ?? c.kind ?? '')})`;
    if (h.action === 'INSERT') {
      if (!part) return `a deschis dosarul ${String(c.number ?? '')}`;
      if (c.parte === 'booking_payments') return `a înregistrat ${c.direction === 'client' ? 'o încasare' : 'o plată către TO'} de ${money(Number(c.amount), currency)}`;
      if (c.parte === 'booking_extras') return `a adăugat ${extraKindLabels[c.kind as ExtraKind] ?? 'un serviciu'} (${money(Number(c.price), currency)})`;
      return `a adăugat un ${part}`;
    }
    if (h.action === 'DELETE') {
      if (c.parte === 'booking_payments') return `a anulat ${c.direction === 'client' ? 'încasarea' : 'plata către TO'} de ${money(Number(c.amount), currency)}`;
      return part ? `a scos un ${part}` : 'a șters dosarul';
    }
    return (
      <>
        {part && <span className="adm-history__change">{part}:</span>}
        {Object.entries(c).filter(([k]) => k !== 'parte').map(([k, v]) => {
          const d = v as { din: unknown; în: unknown };
          return <span key={k} className="adm-history__change">{fieldNames[k] ?? k}: {show(k, d.din)} → {show(k, d.în)}</span>;
        })}
      </>
    );
  };
  return (
    <ol className="adm-history">
      {rows.map(h => <li key={h.id}><strong>{formatWhen(h.at)}</strong> · {h.actor ? names.get(h.actor) ?? 'membru al echipei' : (h.changes as Record<string, unknown>).parte === 'booking_contracts' ? 'client (online)' : 'sistem'} · {describe(h)}</li>)}
    </ol>
  );
}

// ─── Clienți ───────────────────────────────────────────────────────────────────────────────────────────────
export function ClientList({ db }: { db: SupabaseClient }) {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    Promise.all([loadClients(db), loadBookings(db)]).then(([c, b]) => {
      setClients(c);
      const m = new Map<string, number>();
      for (const x of b) m.set(x.client_id, (m.get(x.client_id) ?? 0) + 1);
      setCounts(m);
    }).catch(e => setError(friendlyError(e)));
  }, [db]);
  const shown = clients ? matchClients(clients, q) : [];
  return (
    <section>
      <div className="adm-head"><h1>Clienți</h1></div>
      <div className="adm-filters">
        <label className="adm-search"><span className="visually-hidden">Caută</span>
          <input type="search" placeholder="Nume, telefon sau e-mail" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <span className="adm-muted">Clienții se adaugă din „Dosar nou”.</span>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {!clients && !error && <Loading />}
      {clients && (shown.length === 0 ? <p className="adm-muted">Niciun client{q ? ' pentru căutarea ta' : ''}.</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Nume</th><th>Telefon</th><th>E-mail</th><th>Dosare</th><th>Adăugat</th></tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.id}>
                  <td><a href={`#/clienti/${c.id}`}>{clientName(c)}</a></td>
                  <td>{c.phone || '—'}</td><td>{c.email || '—'}</td><td>{counts.get(c.id) ?? 0}</td><td>{formatWhen(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}

export function ClientDetail({ db, id, me }: { db: SupabaseClient; id: string; me: Staff }) {
  const [client, setClient] = useState<Client | null | undefined>(undefined);
  const [form, setForm] = useState<ClientInput>(emptyClient());
  const [errors, setErrors] = useState<Partial<Record<keyof ClientInput, string>>>({});
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [requests, setRequests] = useState<ClientRequest[]>([]);
  const [historyRows, setHistory] = useState<AuditEntry[]>([]);
  const [msg, setMsg] = useState<Msg>(null);
  const load = useCallback(async () => {
    const { data, error } = await db.from('clients').select('*').eq('id', id).maybeSingle();
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); setClient(null); return; }
    const c = data as Client | null;
    setClient(c);
    if (!c) return;
    const { first_name, last_name, phone, email, address, birth_date, notes } = c;
    setForm({ first_name, last_name, phone, email, address, birth_date, notes });
    const b = await db.from('bookings').select('*').eq('client_id', id).order('created_at', { ascending: false });
    setBookings((b.data ?? []) as Booking[]);
    setRequests(await requestsForPhone(db, c.phone).catch(() => []));
    setHistory(await loadHistory(db, 'clients', id).catch(() => []));
  }, [db, id]);
  useEffect(() => { load(); }, [load]);

  if (client === undefined) return <Loading />;
  if (!client) return <div className="adm-card"><h1>Clientul nu există</h1><Feedback msg={msg} /><a href="#/clienti">← Clienți</a></div>;

  async function save(e: FormEvent) {
    e.preventDefault();
    const input = normalizeClient(form);
    const errs = validateClient(input);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try { await updateClient(db, id, input); setMsg({ kind: 'ok', text: 'Clientul a fost salvat. Numele turistului titular din dosarele existente nu se schimbă automat.' }); load(); }
    catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
  }
  async function remove() {
    if (!confirm(`Ștergi definitiv clientul ${clientName(client!)}? Se poate doar dacă nu are dosare.`)) return;
    const { error } = await db.from('clients').delete().eq('id', id);
    if (error) { setMsg({ kind: 'err', text: friendlyError(error) }); return; }
    location.hash = '#/clienti';
  }

  return (
    <section>
      <p><a href="#/clienti">← Clienți</a></p>
      <div className="adm-head">
        <h1>{clientName(client)}</h1>
        <a className="adm-btn adm-btn--primary" href={`#/dosare/nou?client=${client.id}`}>Dosar nou</a>
      </div>
      <div className="adm-detail">
        <form className="adm-card" onSubmit={save} noValidate>
          <h2>Date</h2>
          <ClientFields value={form} onChange={setForm} errors={errors} idp="cd" />
          <label htmlFor="cd-notes">Notițe</label>
          <textarea id="cd-notes" rows={3} maxLength={2000} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <Feedback msg={msg} />
          <div className="adm-actions">
            <button className="adm-btn adm-btn--primary">Salvează</button>
            {me.role === 'admin' && bookings.length === 0 && <button type="button" className="adm-btn adm-btn--danger" onClick={remove}>Șterge clientul</button>}
          </div>
        </form>
        <div>
          <div className="adm-card">
            <h2>Dosare ({bookings.length})</h2>
            {bookings.length === 0 ? <p className="adm-muted">Niciun dosar.</p> : (
              <ul className="adm-list">
                {bookings.map(b => <li key={b.id}><span><a href={`#/dosare/${b.id}`}>{b.number}</a> · {b.title}<span className="adm-muted"> · {dateOr(b.departure_date)}</span></span><StatusPill s={b.status} /></li>)}
              </ul>
            )}
          </div>
          <div className="adm-card">
            <h2>Cereri de pe site ({requests.length})</h2>
            {requests.length === 0 ? <p className="adm-muted">Nicio cerere cu acest telefon.</p> : (
              <ul className="adm-list">
                {requests.map(r => <li key={r.id}><span><a href={`#/cereri/${r.id}`}>{formatWhen(r.created_at)}</a> · {r.message.slice(0, 80)}{r.message.length > 80 ? '…' : ''}</span><span className={`adm-status adm-status--${r.status}`}>{statusLabels[r.status]}</span></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
      <div className="adm-card">
        <h2>Istoric</h2>
        {historyRows.length === 0 ? <p className="adm-muted">Nicio modificare înregistrată.</p> : (
          <ol className="adm-history">{historyRows.map(h => <li key={h.id}><strong>{formatWhen(h.at)}</strong> · {h.action === 'INSERT' ? 'client adăugat' : h.action === 'DELETE' ? 'client șters' : `modificat: ${Object.keys(h.changes).map(k => fieldNames[k] ?? k).join(', ')}`}</li>)}</ol>
        )}
      </div>
    </section>
  );
}

/** În fișa unei cereri: dosarele deschise din ea și butonul de deschidere. */
export function RequestBookings({ db, requestId }: { db: SupabaseClient; requestId: string }) {
  const [rows, setRows] = useState<Booking[]>([]);
  useEffect(() => {
    db.from('bookings').select('*').eq('request_id', requestId).order('created_at').then(({ data }) => setRows((data ?? []) as Booking[]));
  }, [db, requestId]);
  return (
    <div className="adm-card">
      <h2>Dosare</h2>
      {rows.length > 0 && (
        <ul className="adm-list">
          {rows.map(b => <li key={b.id}><span><a href={`#/dosare/${b.id}`}>{b.number}</a> · {b.title}</span><StatusPill s={b.status} /></li>)}
        </ul>
      )}
      <a className="adm-btn adm-btn--primary" href={`#/dosare/nou?cerere=${requestId}`}>{rows.length ? 'Încă un dosar din această cerere' : 'Creează dosar din această cerere'}</a>
    </div>
  );
}
