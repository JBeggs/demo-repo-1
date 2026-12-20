export type ParseZarPriceResult =
  | { ok: true; value: string }
  | { ok: false; message: string };

/** Normalize South African retail price strings to a decimal string (e.g. "65.50"). */
export function parseZarPriceInput(raw: string): ParseZarPriceResult {
  let s = raw.trim();
  if (!s) {
    return { ok: false, message: 'Enter a price, for example 65,50 or R1250.' };
  }
  s = s.replace(/^R\s*/i, '').replace(/\s+/g, ' ').trim();
  if (!/[\d]/.test(s)) {
    return { ok: false, message: 'Enter a price with numbers, for example 65,50 or R1250.' };
  }

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  const hasSpace = /\d \d/.test(s);

  if (hasComma && hasDot) {
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
  const decimalSep = lastComma > lastDot ? ',' : '.';
  const thousandSep = decimalSep === ',' ? '.' : ',';
    s = s.split(thousandSep).join('').replace(decimalSep, '.');
  } else if (hasComma) {
    const parts = s.split(',');
    if (parts.length > 2) {
      return {
        ok: false,
        message: 'Use one comma for cents (65,50) or spaces for thousands (1 250).',
      };
    }
    const frac = parts[1] ?? '';
    if (frac.length === 0) {
      return { ok: false, message: 'Add cents after the comma, for example 65,50.' };
    }
    if (frac.length !== 2) {
      if (frac.length === 3 && parts[0]!.replace(/\s/g, '').length <= 3) {
        s = parts[0]!.replace(/\s/g, '') + frac;
      } else {
        return {
          ok: false,
          message: 'Use two digits after the comma for cents, for example 65,50.',
        };
      }
    } else {
      s = parts[0]!.replace(/\s/g, '') + '.' + frac;
    }
  } else if (hasDot) {
    const parts = s.split('.');
    if (parts.length > 2) {
      return { ok: false, message: 'Use at most one decimal point, for example 65.50.' };
    }
    const frac = parts[1] ?? '';
    if (frac.length > 0 && frac.length !== 2) {
      return { ok: false, message: 'Use two digits after the dot, for example 65.50.' };
    }
    s = parts[0]!.replace(/\s/g, '') + (frac ? `.${frac}` : '');
  } else if (hasSpace) {
    if (!/^\d{1,3}(?: \d{3})+$/.test(s)) {
      return {
        ok: false,
        message: 'Use spaces only as thousands separators, for example 1 250.',
      };
    }
    s = s.replace(/ /g, '');
  } else {
    s = s.replace(/\s/g, '');
  }

  s = s.replace(/[^\d.]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) {
    return { ok: false, message: 'Could not read that price. Try 65,50 or R1 250.' };
  }
  const [whole, frac = ''] = s.split('.');
  if (frac.length === 1) {
    return { ok: false, message: 'Use two digits for cents, for example 65,50.' };
  }
  const normalized = frac ? `${whole}.${frac.padEnd(2, '0').slice(0, 2)}` : whole;
  if (Number(normalized) <= 0) {
    return { ok: false, message: 'Price must be greater than zero.' };
  }
  return { ok: true, value: normalized };
}