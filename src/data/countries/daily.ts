/**
 * „Destinația zilei” (0.2.5): alegerea zilnică, folosită atât la build, cât și în browser.
 * Fără dependențe: scriptul din pagină nu încarcă catalogul, hărțile sau datele de vreme.
 */
export type DailyPick = {
  id: string;
  name: string;
  country: string;
  countryHref?: string;
  offersHref: string;
  image: { url: string; alt: string; width: number; height: number; author: string; license: string; licenseUrl?: string; sourceUrl: string };
  /** Momentul până la care destinația mai are o ofertă valabilă (ISO). */
  until: string;
};

/** Numărul zilei (zile întregi de la 1970-01-01) pentru o dată calendaristică locală. */
export const dayNumber = (year: number, month: number, day: number) => Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);

/** Aceeași alegere pentru toți vizitatorii din aceeași zi; se sar destinațiile fără ofertă valabilă. */
export function pickForDay<T extends { until: string }>(picks: T[], day: number, now: Date): T | undefined {
  const valid = picks.filter(p => Date.parse(p.until) > now.getTime());
  return valid.length ? valid[((day % valid.length) + valid.length) % valid.length] : undefined;
}
