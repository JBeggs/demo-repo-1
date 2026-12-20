import { contrastPassesAaBody } from './contrast';

const HEX6 = /^#([0-9A-Fa-f]{6})$/;

export function normalizeHex6(hex: string): string | null {
  const m = HEX6.exec(hex.trim());
  if (!m) return null;
  return `#${m[1].toUpperCase()}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) => Math.min(255, Math.max(0, Math.round(x)));
  return `#${[c(r), c(g), c(b)].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function mixHex(hex: string, toward: { r: number; g: number; b: number }, amount: number): string {
  const src = hexToRgb(hex);
  const t = Math.min(1, Math.max(0, amount));
  return rgbToHex(
    src.r + (toward.r - src.r) * t,
    src.g + (toward.g - src.g) * t,
    src.b + (toward.b - src.b) * t
  );
}

export type EnsurePrimaryContrastResult = {
  primary: string;
  adjusted: boolean;
};

/**
 * WCAG AA body text: white (#FFF) on primary (storefront headers / primary buttons).
 * Returns the same hex if it already passes, otherwise the nearest darker shade that passes.
 */
export function ensurePrimaryContrastForWhiteText(input: string): EnsurePrimaryContrastResult {
  const normalized = normalizeHex6(input);
  if (!normalized) {
    return { primary: '#1E3A8A', adjusted: true };
  }
  if (contrastPassesAaBody('#FFFFFF', normalized)) {
    return { primary: normalized, adjusted: false };
  }

  const black = { r: 0, g: 0, b: 0 };
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const candidate = mixHex(normalized, black, mid);
    if (contrastPassesAaBody('#FFFFFF', candidate)) hi = mid;
    else lo = mid;
  }
  const primary = mixHex(normalized, black, hi);
  return { primary, adjusted: hi > 0.0001 };
}