/**
 * Panoul /admin/ — ofertele (0.3.1): lista pachetelor, publicare / retragere, oferta introdusă manual și importul din fișier.
 * Regulile de acces sunt în baza de date (0002_catalog_oferte.sql); interfața doar le respectă.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Availability, Currency, Destination, Hotel, Offer, Supplier, TravelPackage } from '../../catalog/model.ts';
import { availabilityValues, mealPlanValues, transportValues } from '../../catalog/model.ts';
import { categories } from '../../data/categories.ts';
import { formatMoney, mealPlanLabel, transportLabel } from '../../catalog/view.ts';
import { formatDateRo, todayIso } from '../../lib/dates.ts';
import type { CatalogIssue } from '../../catalog/validate.ts';
import { friendlyError, formatWhen } from './data.ts';
import type { Staff } from './data.ts';
import {
  NEW, buildManualItems, deletePackage, draftFromRows, emptyDeparture, emptyDraft, loadCatalogRows, loadEnvironment, loadImportRuns,
  parseJsonFile, runImport, saveManual, setPublished, validateFiles, validateIncoming,
} from './catalog-data.ts';
import type { AdminRow, ImportRun, ManualDraft, ParsedFile } from './catalog-data.ts';

type Msg = { kind: 'err' | 'ok'; text: string } | null;

const availabilityLabels: Record<Availability, string> = {
  confirmed: 'Locuri confirmate', 'on-request': 'La cerere', unknown: 'Neverificată', 'sold-out': 'Epuizat',
};
const entityLabels: Record<string, string> = {
  supplier: 'furnizori', destination: 'destinații', hotel: 'hoteluri', package: 'pachete', offer: 'plecări',
  scrise: 'scrise', pastrate_manual: 'păstrate (editate manual)', retrase: 'retrase',
};

function useCatalog(db: SupabaseClient) {
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [environment, setEnvironment] = useState('development');
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    setError('');
    Promise.all([loadCatalogRows(db), loadEnvironment(db)])
      .then(([r, env]) => { setRows(r); setEnvironment(env); })
      .catch(e => setError(friendlyError(e)));
  }, [db]);
  useEffect(reload, [reload]);
  return { rows, environment, error, reload };
}

const dataOf = <T,>(rows: readonly AdminRow[], entity: string) => rows.filter(r => r.entity === entity).map(r => r.data as unknown as T);

// ─── Lista ofertelor ───────────────────────────────────────────────────────────────────────────────────────
type PackageLine = {
  row: AdminRow; pkg: TravelPackage; supplier: string; destinations: string; published: number; total: number;
  next: string | null; from: { amount: number; currency: Currency } | null;
};

export function OfferList({ db, me }: { db: SupabaseClient; me: Staff }) {
  const { rows, environment, error, reload } = useCatalog(db);
  const [msg, setMsg] = useState<Msg>(null);
  const [q, setQ] = useState('');
  const [supplier, setSupplier] = useState('');
  const [status, setStatus] = useState<'toate' | 'publicat' | 'retras'>('toate');
  const [origin, setOrigin] = useState<'toate' | 'demo' | 'commercial'>('toate');
  const [channel, setChannel] = useState<'toate' | 'manual' | 'import'>('toate');

  const lines = useMemo<PackageLine[]>(() => {
    if (!rows) return [];
    const suppliers = new Map(dataOf<Supplier>(rows, 'supplier').map(s => [s.id, s.name]));
    const dests = new Map(dataOf<Destination>(rows, 'destination').map(d => [d.id, d.name]));
    const today = todayIso();
    const offersBy = new Map<string, AdminRow[]>();
    for (const r of rows) if (r.entity === 'offer' && r.parent_id) offersBy.set(r.parent_id, [...(offersBy.get(r.parent_id) ?? []), r]);
    return rows.filter(r => r.entity === 'package').map(row => {
      const pkg = row.data as unknown as TravelPackage;
      const offers = offersBy.get(row.id) ?? [];
      const live = offers.filter(o => o.published).map(o => o.data as unknown as Offer).filter(o => o.departureDate >= today);
      const cheapest = [...live].sort((a, b) => a.price.amount - b.price.amount)[0];
      return {
        row, pkg, supplier: suppliers.get(pkg.source.supplierId) ?? pkg.source.supplierId,
        destinations: pkg.destinationIds.map(id => dests.get(id) ?? id).join(', '),
        published: offers.filter(o => o.published).length, total: offers.length,
        next: live.map(o => o.departureDate).sort()[0] ?? null,
        from: cheapest ? { amount: cheapest.price.amount, currency: cheapest.price.currency } : null,
      };
    }).sort((a, b) => a.pkg.title.localeCompare(b.pkg.title, 'ro'));
  }, [rows]);

  const supplierNames = [...new Set(lines.map(l => l.supplier))].sort((a, b) => a.localeCompare(b, 'ro'));
  const needle = q.trim().toLowerCase();
  const shown = lines.filter(l =>
    (!needle || [l.pkg.title, l.destinations, l.supplier, l.row.id].some(v => v.toLowerCase().includes(needle)))
    && (!supplier || l.supplier === supplier)
    && (status === 'toate' || (status === 'publicat') === l.row.published)
    && (origin === 'toate' || l.row.origin === origin)
    && (channel === 'toate' || (channel === 'manual') === (l.row.channel === 'manual')));

  async function toggle(l: PackageLine) {
    setMsg(null);
    try { await setPublished(db, l.row.id, !l.row.published); setMsg({ kind: 'ok', text: `„${l.pkg.title}” ${l.row.published ? 'a fost retras' : 'a fost publicat'}. Site-ul se actualizează la următorul build.` }); reload(); }
    catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }
  async function remove(l: PackageLine) {
    if (!confirm(`Ștergi definitiv „${l.pkg.title}” și toate plecările lui? Pentru a-l scoate doar de pe site, folosește „Retrage”.`)) return;
    try { await deletePackage(db, l.row.id); setMsg({ kind: 'ok', text: 'Pachetul a fost șters.' }); reload(); }
    catch (e) { setMsg({ kind: 'err', text: friendlyError(e) }); }
  }

  return (
    <section>
      <div className="adm-head">
        <h1>Oferte</h1>
        <span className="adm-actions adm-actions--inline">
          <button type="button" className="adm-btn" onClick={reload}>Reîncarcă</button>
          <a className="adm-btn" href="#/import">Import din fișier</a>
          <a className="adm-btn adm-btn--primary" href="#/oferte/noua">Ofertă nouă</a>
        </span>
      </div>
      {environment === 'production'
        ? <p className="adm-muted">Mediu: producție — datele demo sunt refuzate de baza de date.</p>
        : <p className="adm-muted">Mediu: dezvoltare — datele demo (marcate „demo”) sunt permise aici, dar nu ajung niciodată pe site-ul public de producție.</p>}
      <div className="adm-filters">
        <label className="adm-search"><span className="visually-hidden">Caută</span>
          <input type="search" placeholder="Caută după titlu, destinație, furnizor" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <div className="adm-filters__selects">
          <select aria-label="Furnizor" value={supplier} onChange={e => setSupplier(e.target.value)}>
            <option value="">Toți furnizorii</option>
            {supplierNames.map(s => <option key={s}>{s}</option>)}
          </select>
          <select aria-label="Status" value={status} onChange={e => setStatus(e.target.value as typeof status)}>
            <option value="toate">Publicate și retrase</option><option value="publicat">Publicate</option><option value="retras">Retrase</option>
          </select>
          <select aria-label="Origine" value={origin} onChange={e => setOrigin(e.target.value as typeof origin)}>
            <option value="toate">Demo și reale</option><option value="commercial">Reale</option><option value="demo">Demo</option>
          </select>
          <select aria-label="Sursă" value={channel} onChange={e => setChannel(e.target.value as typeof channel)}>
            <option value="toate">Orice sursă</option><option value="import">Importate</option><option value="manual">Introduse manual</option>
          </select>
        </div>
      </div>
      {(error || msg) && <p className={error || msg?.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{error || msg?.text}</p>}
      {!rows && !error && <p className="adm-muted adm-loading" role="status">Se încarcă…</p>}
      {rows && rows.length === 0 && (
        <div className="adm-card">
          <h2>Catalogul este gol</h2>
          <p>Importă fișierele de oferte (de exemplu cele demo din <code>catalog-data/demo/</code>) din <a href="#/import">Import din fișier</a> sau adaugă o <a href="#/oferte/noua">ofertă nouă</a>. Până atunci, site-ul folosește fișierele din proiect.</p>
        </div>
      )}
      {rows && rows.length > 0 && (
        <>
          <p className="adm-muted">{shown.length} din {lines.length} pachete.</p>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Pachet</th><th>Furnizor</th><th>Plecări</th><th>De la</th><th>Sursă</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {shown.map(l => (
                  <tr key={l.row.id}>
                    <td>
                      <a href={`#/oferte/${encodeURIComponent(l.row.id)}`}>{l.pkg.title}</a>
                      {l.row.origin === 'demo' && <span className="adm-badge adm-badge--demo">demo</span>}
                      <br /><span className="adm-muted">{l.destinations} · {l.pkg.nights} nopți · {transportLabel(l.pkg.transport)}</span>
                    </td>
                    <td>{l.supplier}</td>
                    <td>{l.published}{l.total > l.published && <span className="adm-muted"> (+{l.total - l.published} retrase)</span>}<br /><span className="adm-muted">{l.next ? `următoarea ${formatDateRo(l.next)}` : 'nicio plecare viitoare'}</span></td>
                    <td>{l.from ? formatMoney(l.from.amount, l.from.currency) : '—'}</td>
                    <td>{l.row.channel === 'manual' ? 'manual' : `import (${l.row.channel})`}</td>
                    <td><span className={`adm-status ${l.row.published ? 'adm-status--oferta-trimisa' : 'adm-status--inchisa'}`}>{l.row.published ? 'Publicat' : 'Retras'}</span></td>
                    <td className="adm-table__actions">
                      <button type="button" className="adm-btn adm-btn--small" onClick={() => toggle(l)}>{l.row.published ? 'Retrage' : 'Publică'}</button>
                      {me.role === 'admin' && <button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => remove(l)}>Șterge</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

// ─── Fișa unui pachet: editare (manual) sau vizualizare (import) ──────────────────────────────────────────
export function OfferEditor({ db, id }: { db: SupabaseClient; id: string | null }) {
  const { rows, environment, error, reload } = useCatalog(db);
  if (error) return <p className="adm-error" role="alert">{error}</p>;
  if (!rows) return <p className="adm-muted adm-loading" role="status">Se încarcă…</p>;
  const row = id ? rows.find(r => r.entity === 'package' && r.id === id) : undefined;
  if (id && !row) return <div className="adm-card"><h1>Pachetul nu există</h1><a href="#/oferte">← Toate ofertele</a></div>;
  if (row && row.channel !== 'manual') return <ImportedPackage rows={rows} row={row} />;
  const draft = id ? draftFromRows(rows, id)! : emptyDraft(environment !== 'production');
  return <EditorForm key={id ?? 'nou'} db={db} rows={rows} environment={environment} initial={draft} onSaved={reload} />;
}

function ImportedPackage({ rows, row }: { rows: AdminRow[]; row: AdminRow }) {
  const p = row.data as unknown as TravelPackage;
  const offers = rows.filter(r => r.entity === 'offer' && r.parent_id === row.id)
    .sort((a, b) => String(a.data.departureDate).localeCompare(String(b.data.departureDate)));
  return (
    <section>
      <p><a href="#/oferte">← Toate ofertele</a></p>
      <div className="adm-head"><h1>{p.title}</h1>{row.origin === 'demo' && <span className="adm-badge adm-badge--demo">demo</span>}</div>
      <div className="adm-card">
        <p className="adm-muted">Pachet importat (canal {row.channel}, ultima actualizare {formatWhen(row.updated_at)}). Se modifică prin importul următor de la furnizor; aici îl poți doar publica sau retrage, din listă.</p>
        <dl className="adm-dl">
          <dt>Tip</dt><dd>{categories.find(c => c.id === p.productType)?.label ?? p.productType}</dd>
          <dt>Nopți</dt><dd>{p.nights}</dd>
          <dt>Transport</dt><dd>{transportLabel(p.transport)}</dd>
          <dt>Masă</dt><dd>{mealPlanLabel(p.mealPlan)}</dd>
          <dt>Include</dt><dd>{p.inclusions.join(' · ') || '—'}</dd>
          <dt>Nu include</dt><dd>{p.exclusions.join(' · ') || '—'}</dd>
          <dt>Condiții</dt><dd>{p.conditions || '—'}</dd>
        </dl>
      </div>
      <div className="adm-card">
        <h2>Plecări ({offers.length})</h2>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Plecare</th><th>Din</th><th>Preț</th><th>Disponibilitate</th><th>Verificat</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {offers.map(r => {
                const o = r.data as unknown as Offer;
                return (
                  <tr key={r.id}>
                    <td>{formatDateRo(o.departureDate)}</td><td>{o.departureCity ?? '—'}</td>
                    <td>{formatMoney(o.price.amount, o.price.currency)} {o.price.basis === 'per-person' ? '/ pers.' : 'total'}</td>
                    <td>{availabilityLabels[o.availability]}</td><td>{formatWhen(o.verifiedAt)}</td>
                    <td>{r.published ? 'Publicată' : 'Retrasă'}</td>
                    <td>{r.published && row.published && <a className="adm-btn adm-btn--small" href={`#/dosare/nou?oferta=${encodeURIComponent(r.id)}`}>Dosar</a>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/** Mesajul de confirmare supraviețuiește trecerii de la „Ofertă nouă” la fișa ofertei salvate. */
let flash: Msg = null;

function EditorForm({ db, rows, environment, initial, onSaved }: { db: SupabaseClient; rows: AdminRow[]; environment: string; initial: ManualDraft; onSaved: () => void }) {
  const [d, setD] = useState<ManualDraft>(initial);
  const [msg, setMsg] = useState<Msg>(() => { const f = flash; flash = null; return f; });
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const editing = Boolean(initial.packageId);
  const origin = d.demo ? 'demo' : 'commercial';
  const set = (patch: Partial<ManualDraft>) => setD(prev => ({ ...prev, ...patch }));

  // Numai înregistrările cu aceeași origine: o ofertă reală nu poate folosi date demo.
  const suppliers = rows.filter(r => r.entity === 'supplier' && r.origin === origin).map(r => r.data as unknown as Supplier);
  const dests = rows.filter(r => r.entity === 'destination' && (r.origin === origin || origin === 'demo')).map(r => r.data as unknown as Destination)
    .sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  const hotels = rows.filter(r => r.entity === 'hotel' && (r.origin === origin || origin === 'demo')).map(r => r.data as unknown as Hotel)
    .filter(h => !d.destinationId || d.destinationId === NEW || h.destinationId === d.destinationId);

  function setDeparture(i: number, patch: Partial<ManualDraft['departures'][number]>) {
    set({ departures: d.departures.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null); setIssues([]);
    const built = buildManualItems(d, rows, new Date());
    if (built.problems.length) { setIssues(built.problems); return; }
    const errors = validateIncoming(rows, built.items, built.origin).filter(i => i.level === 'error');
    if (errors.length) { setIssues(errors.map(issueText)); return; }
    setBusy(true);
    try {
      await saveManual(db, built.items, built.origin, rows, built.removedOfferIds);
      const done: Msg = { kind: 'ok', text: 'Oferta a fost salvată și publicată. Site-ul o preia la următorul build.' };
      if (!editing) { flash = done; location.hash = `#/oferte/${encodeURIComponent(built.packageId)}`; }
      else { setMsg(done); onSaved(); }
    } catch (err) { setMsg({ kind: 'err', text: friendlyError(err) }); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <p><a href="#/oferte">← Toate ofertele</a></p>
      <div className="adm-head"><h1>{editing ? d.title || 'Ofertă' : 'Ofertă nouă'}</h1>{d.demo && <span className="adm-badge adm-badge--demo">demo</span>}</div>
      <form className="adm-editor" onSubmit={save} noValidate>
        <div className="adm-card">
          <h2>Pachetul</h2>
          <label className="adm-check">
            <input type="checkbox" checked={d.demo} disabled={editing || environment === 'production'} onChange={e => set({ demo: e.target.checked, supplierId: '', destinationId: '', hotelId: '' })} />
            Ofertă de test (demo) — nu ajunge niciodată în producție
          </label>
          <div className="adm-grid">
            <div>
              <label htmlFor="ed-supplier">Furnizor (tour-operator)</label>
              <select id="ed-supplier" value={d.supplierId} disabled={editing} onChange={e => set({ supplierId: e.target.value })}>
                <option value="">Alege…</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                <option value={NEW}>+ Furnizor nou</option>
              </select>
              {d.supplierId === NEW && <input aria-label="Numele furnizorului" placeholder="ex. Paralela 45" value={d.newSupplierName} onChange={e => set({ newSupplierName: e.target.value })} />}
            </div>
            <div>
              <label htmlFor="ed-type">Tip</label>
              <select id="ed-type" value={d.productType} onChange={e => set({ productType: e.target.value as ManualDraft['productType'] })}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <label htmlFor="ed-title">Titlu</label>
          <input id="ed-title" maxLength={160} value={d.title} onChange={e => set({ title: e.target.value })} placeholder="ex. Sejur all inclusive în Antalya" />
          <div className="adm-grid">
            <div>
              <label htmlFor="ed-dest">Destinație</label>
              <select id="ed-dest" value={d.destinationId} onChange={e => set({ destinationId: e.target.value, hotelId: '' })}>
                <option value="">Alege…</option>
                {dests.map(x => <option key={x.id} value={x.id}>{x.name}, {x.country}</option>)}
                <option value={NEW}>+ Destinație nouă</option>
              </select>
              {d.destinationId === NEW && (
                <div className="adm-grid adm-grid--3">
                  <input aria-label="Numele destinației" placeholder="Nume (ex. Antalya)" value={d.newDestination.name} onChange={e => set({ newDestination: { ...d.newDestination, name: e.target.value } })} />
                  <input aria-label="Țara" placeholder="Țara" value={d.newDestination.country} onChange={e => set({ newDestination: { ...d.newDestination, country: e.target.value } })} />
                  <input aria-label="Regiunea" placeholder="Regiunea (opțional)" value={d.newDestination.region} onChange={e => set({ newDestination: { ...d.newDestination, region: e.target.value } })} />
                </div>
              )}
            </div>
            <div>
              <label htmlFor="ed-hotelmode">Cazare</label>
              <select id="ed-hotelmode" value={d.hotelMode} onChange={e => set({ hotelMode: e.target.value as ManualDraft['hotelMode'] })}>
                <option value="existing">Hotel din listă</option><option value="new">Hotel nou</option><option value="none">Fără hotel unic (circuit, mai multe hoteluri)</option>
              </select>
              {d.hotelMode === 'existing' && (
                <select aria-label="Hotel" value={d.hotelId} onChange={e => set({ hotelId: e.target.value })}>
                  <option value="">Alege hotelul…</option>
                  {hotels.map(h => <option key={h.id} value={h.id}>{h.name}{h.stars ? ` ${h.stars}★` : ''}{h.area ? ` · ${h.area}` : ''}</option>)}
                </select>
              )}
              {d.hotelMode === 'new' && (
                <div className="adm-grid adm-grid--3">
                  <input aria-label="Numele hotelului" placeholder="Numele hotelului" value={d.newHotel.name} onChange={e => set({ newHotel: { ...d.newHotel, name: e.target.value } })} />
                  <select aria-label="Stele" value={d.newHotel.stars} onChange={e => set({ newHotel: { ...d.newHotel, stars: e.target.value } })}>
                    <option value="">Stele</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}★</option>)}
                  </select>
                  <input aria-label="Zona" placeholder="Zona / stațiunea" value={d.newHotel.area} onChange={e => set({ newHotel: { ...d.newHotel, area: e.target.value } })} />
                </div>
              )}
              {d.hotelMode === 'none' && <input aria-label="Descrierea cazării" placeholder="ex. Hoteluri de 3★ pe traseu" value={d.accommodation} onChange={e => set({ accommodation: e.target.value })} />}
            </div>
          </div>
          <div className="adm-grid adm-grid--3">
            <div>
              <label htmlFor="ed-nights">Nopți</label>
              <input id="ed-nights" type="number" min={1} max={60} value={d.nights} onChange={e => set({ nights: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="ed-transport">Transport</label>
              <select id="ed-transport" value={d.transport} onChange={e => set({ transport: e.target.value as ManualDraft['transport'] })}>
                {transportValues.map(t => <option key={t} value={t}>{transportLabel(t)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ed-meal">Masă</label>
              <select id="ed-meal" value={d.mealPlan} onChange={e => set({ mealPlan: e.target.value as ManualDraft['mealPlan'] })}>
                {mealPlanValues.map(m => <option key={m} value={m}>{mealPlanLabel(m)}</option>)}
              </select>
            </div>
          </div>
          <div className="adm-grid">
            <div>
              <label htmlFor="ed-inc">Include (câte un rând pe serviciu)</label>
              <textarea id="ed-inc" rows={4} value={d.inclusions} onChange={e => set({ inclusions: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ed-exc">Nu include</label>
              <textarea id="ed-exc" rows={4} value={d.exclusions} onChange={e => set({ exclusions: e.target.value })} />
            </div>
          </div>
          <label htmlFor="ed-cond">Condiții (anulare, plată, documente)</label>
          <textarea id="ed-cond" rows={3} value={d.conditions} onChange={e => set({ conditions: e.target.value })} />
        </div>

        <div className="adm-card">
          <h2>Plecări și prețuri (prețul tour-operatorului)</h2>
          <div className="adm-table-wrap">
            <table className="adm-table adm-table--form">
              <thead><tr><th>Data plecării</th><th>Oraș plecare</th><th>Preț</th><th>Moneda</th><th>Preț pentru</th><th>Adulți</th><th>Disponibilitate</th><th></th></tr></thead>
              <tbody>
                {d.departures.map((x, i) => (
                  <tr key={x.id ?? `n${i}`}>
                    <td><input type="date" aria-label={`Data plecării ${i + 1}`} value={x.date} min={todayIso()} onChange={e => setDeparture(i, { date: e.target.value })} /></td>
                    <td><input aria-label={`Oraș plecare ${i + 1}`} value={x.city} placeholder="—" onChange={e => setDeparture(i, { city: e.target.value })} /></td>
                    <td><input inputMode="decimal" aria-label={`Preț ${i + 1}`} value={x.amount} onChange={e => setDeparture(i, { amount: e.target.value })} /></td>
                    <td><select aria-label={`Moneda ${i + 1}`} value={x.currency} onChange={e => setDeparture(i, { currency: e.target.value as Currency })}><option>EUR</option><option>RON</option></select></td>
                    <td><select aria-label={`Baza prețului ${i + 1}`} value={x.basis} onChange={e => setDeparture(i, { basis: e.target.value as 'per-person' | 'total' })}><option value="per-person">o persoană</option><option value="total">total</option></select></td>
                    <td><input type="number" min={1} max={9} aria-label={`Adulți ${i + 1}`} value={x.adults} onChange={e => setDeparture(i, { adults: Number(e.target.value) })} /></td>
                    <td><select aria-label={`Disponibilitate ${i + 1}`} value={x.availability} onChange={e => setDeparture(i, { availability: e.target.value as Availability })}>
                      {availabilityValues.map(a => <option key={a} value={a}>{availabilityLabels[a]}</option>)}
                    </select></td>
                    <td><button type="button" className="adm-btn adm-btn--small" aria-label={`Scoate plecarea ${i + 1}`} onClick={() => set({ departures: d.departures.filter((_, k) => k !== i) })}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="adm-actions">
            <button type="button" className="adm-btn" onClick={() => set({ departures: [...d.departures, { ...(d.departures.at(-1) ?? emptyDeparture()), id: undefined, date: '' }] })}>+ Adaugă plecare</button>
          </div>
          <p className="adm-muted">Data întoarcerii se calculează din numărul de nopți; plecarea dispare de pe site la sfârșitul zilei dinaintea plecării. Plecările scoase din listă se retrag de pe site (nu se șterg).</p>
        </div>

        {issues.length > 0 && <div className="adm-card adm-card--issues" role="alert"><h2>De corectat</h2><ul>{issues.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
        {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}
        <div className="adm-actions"><button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? 'Se salvează…' : 'Salvează și publică'}</button></div>
      </form>
    </section>
  );
}

const issueEntity: Record<CatalogIssue['entity'], string> = { suppliers: 'Furnizor', destinations: 'Destinație', hotels: 'Hotel', packages: 'Pachet', offers: 'Plecare' };
const issueText = (i: CatalogIssue) => `${issueEntity[i.entity]} ${i.id}: ${i.message}`;

// ─── Import din fișier ─────────────────────────────────────────────────────────────────────────────────────
type Checked = { file: ParsedFile; errors: string[]; warnings: string[] };

export function ImportView({ db }: { db: SupabaseClient }) {
  const { rows, environment, error, reload } = useCatalog(db);
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [checked, setChecked] = useState<Checked[] | null>(null);
  const [mode, setMode] = useState<'partial' | 'complet'>('partial');
  const [progress, setProgress] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const loadRuns = useCallback(() => { loadImportRuns(db).then(setRuns).catch(() => setRuns([])); }, [db]);
  useEffect(loadRuns, [loadRuns]);

  async function pick(list: FileList | null) {
    setMsg(null); setChecked(null);
    if (!list?.length || !rows) return;
    const at = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const files = await Promise.all([...list].map(async f => parseJsonFile(f.name, await f.text(), at)));
    const byFile = validateFiles(rows, files);
    setChecked(files.map(file => {
      const issues = byFile.get(file.fileName) ?? [];
      const fatal = !file.supplierId || !file.items.length;
      const errors = [...(fatal ? file.parseIssues : []), ...issues.filter(i => i.level === 'error').map(issueText)];
      if (!file.items.length) errors.push('Fișierul nu conține înregistrări de importat.');
      if (environment === 'production' && file.origin === 'demo') errors.unshift('Mediul este „producție”: datele demo nu se pot importa.');
      return { file, errors: [...new Set(errors)], warnings: [...(fatal ? [] : file.parseIssues), ...issues.filter(i => i.level === 'warning').map(issueText)] };
    }));
  }

  const ready = checked && checked.length > 0 && checked.every(c => c.errors.length === 0 && c.file.items.length > 0);

  async function start() {
    if (!checked || !ready) return;
    setBusy(true); setMsg(null);
    const done: string[] = [];
    try {
      for (const c of checked) {
        const out = await runImport(db, c.file, mode, c.warnings, (n, total) => setProgress(`${c.file.fileName}: ${n} / ${total}`));
        done.push(`${c.file.fileName}: ${out.written} scrise${out.keptManual ? `, ${out.keptManual} păstrate (editate manual)` : ''}${out.retired ? `, ${out.retired} retrase` : ''}`);
      }
      setMsg({ kind: 'ok', text: `Import reușit. ${done.join(' · ')}. Site-ul preia ofertele la următorul build.` });
      setChecked(null);
    } catch (e) {
      setMsg({ kind: 'err', text: `${done.length ? `Importate: ${done.join(' · ')}. ` : ''}Eroare: ${friendlyError(e)}` });
    } finally { setBusy(false); setProgress(''); reload(); loadRuns(); }
  }

  return (
    <section>
      <div className="adm-head"><h1>Import oferte din fișier</h1><a className="adm-btn" href="#/oferte">← Oferte</a></div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      <div className="adm-card">
        <h2>1. Alege fișierele</h2>
        <p className="adm-muted">
          Fișiere <strong>.json</strong> în formatul universal VOYA (docs/CATALOG.md), câte unul pe furnizor — de exemplu cele din <code>catalog-data/demo/</code>.
          Fișierele se verifică aici, în browser, înainte de orice scriere. Ofertele editate manual în panou nu sunt suprascrise de import.
        </p>
        <input type="file" accept=".json,application/json" multiple disabled={!rows || busy} onChange={e => pick(e.target.files)} />
        <fieldset className="adm-radios">
          <legend>Tipul importului</legend>
          <label><input type="radio" name="mode" checked={mode === 'partial'} onChange={() => setMode('partial')} /> Parțial — adaugă și actualizează; ce lipsește din fișier rămâne neatins</label>
          <label><input type="radio" name="mode" checked={mode === 'complet'} onChange={() => setMode('complet')} /> Complet — fișierul este oferta întreagă a furnizorului; pachetele și plecările lui care lipsesc se retrag de pe site</label>
        </fieldset>
      </div>

      {checked && (
        <div className="adm-card">
          <h2>2. Verificare</h2>
          <ul className="adm-checklist">
            {checked.map(c => (
              <li key={c.file.fileName} className={c.errors.length ? 'is-bad' : 'is-ok'}>
                <strong>{c.file.fileName}</strong> · furnizor <code>{c.file.supplierId || '?'}</code> · {c.file.origin === 'demo' ? 'date demo' : 'date reale'} ·{' '}
                {Object.entries(countItems(c.file)).filter(([, n]) => n).map(([k, n]) => `${n} ${entityLabels[k]}`).join(', ') || 'nimic de importat'}
                {c.errors.length > 0 && <ul className="adm-error">{c.errors.slice(0, 30).map((t, i) => <li key={i}>{t}</li>)}{c.errors.length > 30 && <li>… și încă {c.errors.length - 30}</li>}</ul>}
                {c.warnings.length > 0 && <details><summary>{c.warnings.length} avertismente</summary><ul>{c.warnings.slice(0, 50).map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
              </li>
            ))}
          </ul>
          <div className="adm-actions">
            <button type="button" className="adm-btn adm-btn--primary" disabled={!ready || busy} onClick={start}>{busy ? 'Se importă…' : 'Importă'}</button>
            {!ready && <span className="adm-muted">Corectează erorile din fișiere, apoi alege-le din nou.</span>}
          </div>
          {progress && <p className="adm-muted" role="status">{progress}</p>}
        </div>
      )}
      {msg && <p className={msg.kind === 'err' ? 'adm-error' : 'adm-ok'} role="alert">{msg.text}</p>}

      <div className="adm-card">
        <h2>Rapoarte de import</h2>
        {runs.length === 0 ? <p className="adm-muted">Niciun import până acum.</p> : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Început</th><th>Fișier</th><th>Furnizor</th><th>Tip</th><th>Rezultat</th><th>Detalii</th></tr></thead>
              <tbody>
                {runs.map(r => (
                  <tr key={r.id}>
                    <td>{formatWhen(r.started_at)}</td>
                    <td>{r.file_name}{r.origin === 'demo' && <span className="adm-badge adm-badge--demo">demo</span>}</td>
                    <td>{r.supplier_id}</td>
                    <td>{r.mode === 'complet' ? 'complet' : 'parțial'}</td>
                    <td><span className={`adm-status ${r.status === 'reusit' ? 'adm-status--oferta-trimisa' : r.status === 'esuat' ? 'adm-status--noua' : 'adm-status--in-lucru'}`}>{r.status === 'reusit' ? 'Reușit' : r.status === 'esuat' ? 'Eșuat' : 'În curs'}</span></td>
                    <td className="adm-muted">
                      {Object.entries(r.counts ?? {}).filter(([, n]) => n).map(([k, n]) => `${n} ${entityLabels[k] ?? k}`).join(', ')}
                      {r.issues?.length > 0 && <details><summary>{r.issues.length} observații</summary><ul>{r.issues.slice(0, 50).map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function countItems(f: ParsedFile): Record<string, number> {
  const out: Record<string, number> = { supplier: 0, destination: 0, hotel: 0, package: 0, offer: 0 };
  for (const i of f.items) out[i.entity]++;
  return out;
}
