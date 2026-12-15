/** Mută utilizatorul la configurator și pune focusul pe câmpul indicat (după ce React aplică preselecția). */
export function goToPlanner(fieldId: string): void {
  document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => document.getElementById(fieldId)?.focus({ preventScroll: true }), 60);
}
