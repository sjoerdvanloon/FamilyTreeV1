// The dates of the contract: 1802-05-03, 1802-05, 1802, ~1802, <1802, >1802 and 1800/1805.
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
/** How far "about" can be off. */
export const ABOUT_YEARS = 10;

function plain(date: string): string {
  const [year, month, day] = date.split('-');
  return [day && String(Number(day)), month && MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
}

/** The date in Dutch. */
export function formatDate(date: string): string {
  const [from, to] = date.split('/');
  if (from && to) return `tussen ${plain(from)} en ${plain(to)}`;
  const word = { '~': 'omstreeks ', '<': 'in of vóór ', '>': 'in of na ' }[date[0] ?? ''];
  return word ? word + plain(date.slice(1)) : plain(date);
}

/** The first and last year it can be; -Infinity or Infinity when that side is open. */
export function yearRange(date: string): [number, number] {
  const [from, to] = date.replace(/^[~<>]/, '').split('/').map(d => Number(d.slice(0, 4)));
  const first = from ?? NaN, last = to ?? first;
  if (date.startsWith('~')) return [first - ABOUT_YEARS, last + ABOUT_YEARS];
  if (date.startsWith('<')) return [-Infinity, last];
  if (date.startsWith('>')) return [first, Infinity];
  return [first, last];
}

/** A short form for under a name: 1802, ±1802. */
export function shortYear(date: string): string {
  const year = date.replace(/^[~<>]/, '').slice(0, 4);
  return /^[~<>]|\//.test(date) ? '±' + year : year;
}

/** Whether every day and month in it exists, and a range runs forward. */
export function isRealDate(date: string): boolean {
  const parts = date.replace(/^[~<>]/, '').split('/');
  const real = parts.every(part => {
    const [y, m, d] = part.split('-').map(Number);
    if (m === undefined) return true;
    if (m < 1 || m > 12) return false;
    return d === undefined || (d >= 1 && d <= new Date(Date.UTC(y ?? 0, m, 0)).getUTCDate());
  });
  return real && (parts.length < 2 || (parts[0] ?? '') <= (parts[1] ?? ''));
}
