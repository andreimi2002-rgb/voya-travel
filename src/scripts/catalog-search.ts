/**
 * Căutarea interactivă pe /pachete/: citește filtrele din URL, le aplică pe cardurile deja randate
 * (ascunde / reordonează) și ține URL-ul la zi. Fără cereri în rețea; nimic nu se salvează.
 * Fără JavaScript, formularul funcționează ca un formular GET obișnuit (filtrele se aplică la reîncărcare de către acest script,
 * iar fără el se văd toate ofertele).
 */
import {
  activeFilters, countExpired, groupCounts, queryFromParams, queryToParams, relaxations, search, unsupportedCategories,
} from '../catalog/search.ts';
import type { SearchEntry, SearchQuery } from '../catalog/search.ts';

const PAGE = 12;

export function initCatalogSearch(): void {
  const form = document.querySelector<HTMLFormElement>('#search-form');
  const dataEl = document.getElementById('search-index');
  const gridEl = document.querySelector<HTMLElement>('[data-results]');
  if (!form || !dataEl || !gridEl) return;
  const grid: HTMLElement = gridEl;
  const index = JSON.parse(dataEl.textContent || '[]') as SearchEntry[];
  const cards = new Map([...grid.querySelectorAll<HTMLElement>('[data-package-id]')].map(el => [el.dataset.packageId!, el]));
  const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
  const count = $('[data-result-count]')!, active = $('[data-active-filters]')!, notice = $('[data-category-notice]')!;
  const empty = $('[data-empty]')!, relaxList = $('[data-relax]')!, more = $('[data-more]')!, moreBtn = $('[data-more-button]')!;
  const expired = $('[data-expired]')!, badge = $('[data-filter-count]')!, panel = form.querySelector('details')!;
  const sortSelect = $<HTMLSelectElement>('[data-sort]')!;
  let shown = PAGE;

  // Pe ecrane mici panoul de filtre pornește închis.
  if (window.matchMedia('(max-width: 1023px)').matches) panel.open = false;

  const fieldsFromQuery = (q: SearchQuery) => {
    const set = (name: string, value = '') => {
      const el = form.elements.namedItem(name);
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
        // valori din configurator care nu sunt în listă (ex. buget 873 €) primesc o opțiune proprie
        if (el instanceof HTMLSelectElement && value && ![...el.options].some(o => o.value === value)) {
          el.add(new Option(name === 'buget' ? `până la ${Number(value).toLocaleString('ro-RO')} €` : value, value));
        }
        el.value = value;
      }
    };
    set('q', q.q);
    form.querySelectorAll<HTMLInputElement>('input[name="tip"]').forEach(cb => { cb.checked = q.groups.includes(cb.value as never); });
    set('de-la', q.from); set('pana-la', q.to); set('nopti', q.duration);
    set('buget', q.budget === undefined ? '' : String(q.budget));
    set('masa', q.meal); set('stele', q.stars ? String(q.stars) : ''); set('transport', q.transport); set('plecare', q.departureCity);
    sortSelect.value = q.sort;
  };

  const queryFromForm = (): SearchQuery => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (typeof v === 'string' && v.trim()) p.append(k, v);
    const prev = queryFromParams(new URLSearchParams(location.search));
    const q = queryFromParams(p);
    if (prev.category) q.category = prev.category;
    return q;
  };

  const hrefFor = (q: SearchQuery) => { const s = queryToParams(q).toString(); return `/pachete/${s ? `?${s}` : ''}#rezultate`; };

  function render(q: SearchQuery, resetPaging = true) {
    if (resetPaging) shown = PAGE;
    const now = new Date();
    const hits = search(index, q, now);
    const ids = new Set(hits.map(h => h.packageId));
    cards.forEach((el, id) => { el.hidden = !ids.has(id); });
    hits.forEach((h, i) => { const el = cards.get(h.packageId); if (el) { grid.append(el); el.hidden = i >= shown; } });

    count.textContent = hits.length === 1 ? '1 ofertă' : `${hits.length} oferte`;
    more.hidden = hits.length <= shown;
    moreBtn.textContent = `Arată mai multe (${hits.length - shown})`;

    const filters = activeFilters(q);
    badge.hidden = !filters.length;
    badge.textContent = String(filters.length);
    active.replaceChildren(...filters.map(f => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = hrefFor(f.without);
      a.textContent = f.label;
      a.setAttribute('aria-label', `Elimină filtrul ${f.label}`);
      a.dataset.query = queryToParams(f.without).toString();
      li.append(a);
      return li;
    }));
    active.hidden = !filters.length;

    const cat = q.category ? unsupportedCategories[q.category] : undefined;
    notice.hidden = !cat;
    if (cat) notice.textContent = `Încă nu avem un filtru pentru „${cat}”. Îți arătăm ofertele care corespund celorlalte criterii.`;

    empty.hidden = hits.length > 0;
    if (!hits.length) {
      const options = relaxations(index, q, now);
      relaxList.replaceChildren(...options.map(r => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = hrefFor(r.without);
        a.dataset.query = queryToParams(r.without).toString();
        a.textContent = `Fără ${r.label}`;
        li.append(a, document.createTextNode(` — ${r.count === 1 ? '1 ofertă' : `${r.count} oferte`}`));
        return li;
      }));
      $('[data-empty-hint]')!.hidden = !options.length;
    }

    const counts = groupCounts(index, { ...q, groups: [] }, now);
    document.querySelectorAll<HTMLElement>('[data-group-count]').forEach(el => { el.textContent = String(counts[el.dataset.groupCount as keyof typeof counts] ?? 0); });

    const exp = countExpired(index, now);
    expired.hidden = exp === 0;
    expired.textContent = exp === 1 ? 'O ofertă a expirat și nu mai apare în rezultate.' : `${exp} oferte au expirat și nu mai apar în rezultate.`;
  }

  function apply(q: SearchQuery, push = true) {
    const s = queryToParams(q).toString();
    const url = `/pachete/${s ? `?${s}` : ''}${location.hash}`;
    if (push) history.replaceState(null, '', url);
    render(q);
  }

  // Inițial: filtrele din URL
  const initial = queryFromParams(new URLSearchParams(location.search));
  fieldsFromQuery(initial);
  render(initial);

  let timer: number | undefined;
  form.addEventListener('input', e => {
    const t = e.target as HTMLElement;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => apply(queryFromForm()), t instanceof HTMLInputElement && t.type === 'search' ? 250 : 0);
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    apply(queryFromForm());
    if (window.matchMedia('(max-width: 1023px)').matches) { panel.open = false; count.scrollIntoView({ block: 'start' }); }
  });
  sortSelect.addEventListener('change', () => apply(queryFromForm()));

  // Linkurile „elimină filtrul” / „fără …” / „resetează” se aplică fără reîncărcare.
  document.addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-query], a[data-reset]');
    if (!a) return;
    e.preventDefault();
    const q = queryFromParams(new URLSearchParams(a.dataset.query ?? ''));
    fieldsFromQuery(q);
    apply(q);
  });

  moreBtn.addEventListener('click', () => {
    const first = shown;
    shown += PAGE;
    render(queryFromForm(), false);
    const next = [...grid.querySelectorAll<HTMLElement>('[data-package-id]:not([hidden])')][first];
    next?.querySelector('a')?.focus();
  });

}
