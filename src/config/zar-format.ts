/** South African rand display: space as thousands separator (e.g. R1 298). */
export function formatZarAmount(zar: number): string {
  const rounded = Math.round(zar);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  const withSpaces = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}R${withSpaces}`;
}

/** ZAR with comma decimals and space thousands (e.g. R1 250,50). */
export function formatZarMoney(amount: number | string): string {
  const raw = typeof amount === 'string' ? amount.trim().replace(/\s/g, '').replace(',', '.') : amount;
  const num = typeof raw === 'number' ? raw : parseFloat(raw);
  if (!Number.isFinite(num)) {
    return typeof amount === 'string' && amount.trim() ? `R${amount.trim()}` : 'R0,00';
  }
  const sign = num < 0 ? '-' : '';
  const fixed = Math.abs(num).toFixed(2);
  const [intPart, dec] = fixed.split('.');
  const withSpaces = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}R${withSpaces},${dec}`;
}
/** Plain counts in SA style: space as thousands separator (e.g. 2 500). */
export function formatZaCount(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
