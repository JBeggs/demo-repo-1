/** Relative luminance (WCAG 2.x) for sRGB hex colours. */
function channelLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  const n = parseInt(normalized, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

export function relativeLuminance(hex: string): number | null {
  const rgb = parseHexColor(hex);
  if (!rgb) return null;
  const r = channelLinear(rgb.r);
  const g = channelLinear(rgb.g);
  const b = channelLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fgHex: string, bgHex: string): number | null {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  if (l1 == null || l2 == null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function meetsWcagAaText(fgHex: string, bgHex: string, largeText = false): boolean {
  const ratio = contrastRatio(fgHex, bgHex);
  if (ratio == null) return false;
  return ratio >= (largeText ? 3 : 4.5);
}

export function meetsWcagAaUi(fgHex: string, bgHex: string): boolean {
  const ratio = contrastRatio(fgHex, bgHex);
  if (ratio == null) return false;
  return ratio >= 3;
}