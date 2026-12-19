export type BrandPalette = {
  id: string;
  name: string;
  primary: string;
  accent: string;
  surface: string;
};

/** Curated storefront palettes — primary + accent + neutral surface. */
export const BRAND_PALETTES: BrandPalette[] = [
  { id: 'indigo', name: 'Indigo dusk', primary: '#4F46E5', accent: '#818CF8', surface: '#F8FAFC' },
  { id: 'ocean', name: 'Ocean blue', primary: '#2563EB', accent: '#38BDF8', surface: '#F0F9FF' },
  { id: 'forest', name: 'Forest', primary: '#047857', accent: '#34D399', surface: '#ECFDF5' },
  { id: 'amber', name: 'Warm amber', primary: '#B45309', accent: '#FBBF24', surface: '#FFFBEB' },
  { id: 'rose', name: 'Rose', primary: '#E11D48', accent: '#FB7185', surface: '#FFF1F2' },
  { id: 'violet', name: 'Violet', primary: '#7C3AED', accent: '#A78BFA', surface: '#F5F3FF' },
  { id: 'slate', name: 'Slate pro', primary: '#334155', accent: '#64748B', surface: '#F8FAFC' },
  { id: 'teal', name: 'Teal coast', primary: '#0F766E', accent: '#2DD4BF', surface: '#F0FDFA' },
  { id: 'charcoal', name: 'Charcoal & gold', primary: '#1F2937', accent: '#CA8A04', surface: '#FAFAF9' },
  { id: 'coral', name: 'Coral sand', primary: '#C2410C', accent: '#F97316', surface: '#FFF7ED' },
];

export function paletteById(id: string): BrandPalette | undefined {
  return BRAND_PALETTES.find((p) => p.id === id);
}