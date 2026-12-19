import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';

export type LayoutCatalogEntry = {
  id: StoreLayoutId;
  label: string;
  blurb: string;
  /** Tailwind-ish preview tokens for onboarding thumbnails */
  preview: {
    hero: 'center' | 'left' | 'split';
    density: 'airy' | 'balanced' | 'dense';
    cardRadius: string;
  };
};

export const HOMEPAGE_LAYOUTS: LayoutCatalogEntry[] = [
  {
    id: 'modern',
    label: 'Modern',
    blurb: 'Roomy cards, rounded corners, friendly and bright.',
    preview: { hero: 'center', density: 'balanced', cardRadius: 'rounded-2xl' },
  },
  {
    id: 'bold',
    label: 'Bold hero',
    blurb: 'Large type, strong shadows, high impact.',
    preview: { hero: 'left', density: 'airy', cardRadius: 'rounded-3xl' },
  },
  {
    id: 'minimal',
    label: 'Minimal',
    blurb: 'Whitespace-first, editorial and calm.',
    preview: { hero: 'center', density: 'airy', cardRadius: 'rounded-none' },
  },
  {
    id: 'classic',
    label: 'Classic shop',
    blurb: 'Dense product grid, traditional retail feel.',
    preview: { hero: 'center', density: 'dense', cardRadius: 'rounded-lg' },
  },
  {
    id: 'grid',
    label: 'Grid showcase',
    blurb: 'Masonry-style tiles that highlight visuals.',
    preview: { hero: 'split', density: 'balanced', cardRadius: 'rounded-xl' },
  },
  {
    id: 'story',
    label: 'Story',
    blurb: 'Scrollable story sections with narrative flow.',
    preview: { hero: 'left', density: 'balanced', cardRadius: 'rounded-2xl' },
  },
];

export const HEADER_VARIANTS: { id: HeaderVariantId; label: string }[] = [
  { id: 'balanced', label: 'Balanced bar' },
  { id: 'centered', label: 'Centered brand' },
  { id: 'compact', label: 'Compact' },
  { id: 'split', label: 'Split nav' },
];

export const FOOTER_VARIANTS: { id: FooterVariantId; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'minimal', label: 'Minimal line' },
  { id: 'columns', label: 'Multi-column' },
];

export function parseLayoutChoice(text: string): StoreLayoutId | null {
  const t = text.toLowerCase();
  for (const entry of HOMEPAGE_LAYOUTS) {
    if (t === entry.id || t.includes(entry.label.toLowerCase())) return entry.id;
  }
  if (/grid/.test(t)) return 'grid';
  if (/story/.test(t)) return 'story';
  if (/classic/.test(t)) return 'classic';
  if (/minimal/.test(t)) return 'minimal';
  if (/bold/.test(t)) return 'bold';
  if (/modern/.test(t)) return 'modern';
  if (t === '1') return 'modern';
  if (t === '2') return 'classic';
  if (t === '3') return 'minimal';
  if (t === '4') return 'bold';
  if (t === '5') return 'grid';
  if (t === '6') return 'story';
  return null;
}