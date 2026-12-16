/**
 * Configuratorul de pe homepage este ascuns implicit (decizia proprietarului, 16.12.2026) și se deschide la click pe
 * „Configurator”, „Configurează vacanța”, pe un tip de vacanță sau pe o destinație, ori când adresa conține #configurator.
 */
const panel = () => document.querySelector<HTMLElement>('[data-planner-panel]');

/** Deschide configuratorul (dacă e pe pagină) și îl aduce în ecran. Întoarce false dacă pagina nu are configurator. */
export function openPlanner(scroll = true): boolean {
  const el = panel();
  if (!el) return false;
  el.hidden = false;
  document.querySelectorAll('[data-planner-open]').forEach(b => b.setAttribute('aria-expanded', 'true'));
  if (scroll) document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

export function closePlanner(): void {
  const el = panel();
  if (!el) return;
  el.hidden = true;
  document.querySelectorAll('[data-planner-open]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (location.hash === '#configurator') history.replaceState(null, '', location.pathname + location.search);
  document.querySelector<HTMLElement>('[data-planner-anchor]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/** Mută utilizatorul la configurator și pune focusul pe câmpul indicat (după ce React aplică preselecția). */
export function goToPlanner(fieldId: string): void {
  openPlanner();
  window.setTimeout(() => document.getElementById(fieldId)?.focus({ preventScroll: true }), 60);
}

/** Leagă linkurile spre #configurator de deschiderea panoului. Se apelează o dată, pe fiecare pagină. */
export function initPlannerLinks(): void {
  if (!panel()) return; // pe celelalte pagini, linkurile duc la /#configurator, iar homepage-ul îl deschide la încărcare
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.('a[href="/#configurator"], a[href="#configurator"]');
    if (!a) return;
    e.preventDefault();
    history.replaceState(null, '', '#configurator');
    openPlanner();
    window.setTimeout(() => document.getElementById('trip-vacationType')?.focus({ preventScroll: true }), 400);
  });
  document.querySelectorAll('[data-planner-close]').forEach(b => b.addEventListener('click', closePlanner));
  const fromHash = () => { if (location.hash === '#configurator') openPlanner(); };
  fromHash();
  window.addEventListener('hashchange', fromHash);
}
