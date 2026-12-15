const numberFormatter = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });

/** Formatează o sumă în lei (RON), fără zecimale: „12.500 lei”. */
export function formatLei(value: number): string {
  return `${numberFormatter.format(value)} lei`;
}

/** Alege forma corectă de plural în română: 1 adult / 2 adulți / 20 de adulți. */
export function plural(count: number, one: string, many: string): string {
  if (count === 1) return `1 ${one}`;
  const rest = count % 100;
  const needsDe = count !== 0 && (rest === 0 || rest >= 20);
  return `${count} ${needsDe ? 'de ' : ''}${many}`;
}
