import { parseHexColor } from './contrast';

/** Slightly lightens a brand hex for active links on dark surfaces. */
export function brandLinkColor(brandHex: string, dark: boolean): string {
  if (!dark) return brandHex;
  const rgb = parseHexColor(brandHex);
  if (!rgb) return '#9aa8ff';
  const mix = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.35));
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(mix(rgb.r))}${toHex(mix(rgb.g))}${toHex(mix(rgb.b))}`;
}