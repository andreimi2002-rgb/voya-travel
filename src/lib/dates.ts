/** Utilitare pentru date calendaristice fără oră (format ISO AAAA-LL-ZZ), independente de fusul orar. */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

/** Returnează timestamp-ul UTC al datei sau null dacă data nu există în calendar. */
export function parseIsoDate(value: string): number | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const time = Date.UTC(y, m - 1, d);
  const date = new Date(time);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return time;
}

/** Data locală curentă în format ISO. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const time = parseIsoDate(iso);
  if (time === null) return iso;
  return new Date(time + days * DAY_MS).toISOString().slice(0, 10);
}

/** Numărul de zile (nopți) dintre două date ISO valide; null dacă una este invalidă. */
export function daysBetween(from: string, to: string): number | null {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY_MS);
}

const dateFormatter = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function formatDateRo(iso: string): string {
  const time = parseIsoDate(iso);
  return time === null ? iso : dateFormatter.format(time);
}
