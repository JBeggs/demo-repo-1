import { paletteById } from '@/config/brand-palettes';
import { ensurePrimaryContrastForWhiteText } from '@/lib/color/ensure-primary-contrast';
import type { OnboardingState } from './types';

function safePrimary(hex: string): string {
  return ensurePrimaryContrastForWhiteText(hex).primary;
}

export const BRAND_COLORS_UNDO = 'brand_colors:undo';
export const BRAND_COLORS_CONTINUE = 'brand_colors:continue';
export const LAYOUT_UNDO = 'layout:undo';
export const LAYOUT_CONTINUE = 'layout:continue';

const PROTOCOL_MESSAGE =
  /^(brand_colors:(undo|continue)|layout:(undo|continue)|palette:[a-z0-9_-]+|brand_colors:apply:#[0-9A-Fa-f]{6}:#[0-9A-Fa-f]{6}|layout:[a-z]+(?:;header=[a-z]+)?(?:;footer=[a-z]+)?)$/i;

export function isOnboardingProtocolMessage(text: string): boolean {
  return PROTOCOL_MESSAGE.test(text.trim());
}

export function isBrandColorProtocolMessage(text: string): boolean {
  const t = text.trim();
  return (
    t === BRAND_COLORS_UNDO ||
    t === BRAND_COLORS_CONTINUE ||
    /^palette:[a-z0-9_-]+/i.test(t) ||
    /^brand_colors:apply:/i.test(t)
  );
}

/** Brand colour pickers only apply while the owner is still on that step. */
export function shouldShowBrandColorsUi(state: OnboardingState): boolean {
  return state.phase === 'brand_colors' && !state.brandingStep;
}

export function brandColorsApplyMessage(input: {
  primary: string;
  accent: string;
  paletteId?: string;
}): string {
  if (input.paletteId) return `palette:${input.paletteId}`;
  const p = input.primary.trim();
  const a = input.accent.trim();
  return `brand_colors:apply:${p}:${a}`;
}

export function layoutApplyMessage(input: {
  layout: string;
  headerVariant: string;
  footerVariant: string;
}): string {
  return `layout:${input.layout};header=${input.headerVariant};footer=${input.footerVariant}`;
}

/** Parse palette / explicit apply messages into state patch (does not advance phase). */
export function applyBrandColorsFromMessage(
  text: string,
  state: OnboardingState
): Partial<OnboardingState> | null {
  const t = text.trim();
  const palettePick = t.match(/^palette:([a-z0-9_-]+)/i);
  if (palettePick) {
    const palette = paletteById(palettePick[1]);
    if (!palette) return null;
    return {
      brandColor: safePrimary(palette.primary),
      secondaryColor: palette.accent,
      selectedPaletteId: palette.id,
    };
  }

  const explicit = t.match(/^brand_colors:apply:(#[0-9A-Fa-f]{6}):(#[0-9A-Fa-f]{6})$/i);
  if (explicit) {
    return {
      brandColor: safePrimary(explicit[1]),
      secondaryColor: explicit[2],
      selectedPaletteId: undefined,
    };
  }

  const hex = t.match(/#[0-9A-Fa-f]{6}/g);
  if (hex?.length) {
    return {
      brandColor: safePrimary(hex[0]),
      secondaryColor: hex[1] || state.secondaryColor || '#818CF8',
      selectedPaletteId: undefined,
    };
  }

  if (/green/i.test(t)) {
    return { brandColor: safePrimary('#047857'), secondaryColor: '#34D399', selectedPaletteId: 'forest' };
  }
  if (/orange|amber|warm/i.test(t)) {
    return { brandColor: safePrimary('#B45309'), secondaryColor: '#FBBF24', selectedPaletteId: 'amber' };
  }
  if (/purple|violet/i.test(t)) {
    return { brandColor: '#7C3AED', secondaryColor: '#A78BFA', selectedPaletteId: 'violet' };
  }
  if (/rose|red/i.test(t)) {
    return { brandColor: '#E11D48', secondaryColor: '#FB7185', selectedPaletteId: 'rose' };
  }
  if (/indigo|blue/i.test(t)) {
    return { brandColor: '#4F46E5', secondaryColor: '#818CF8', selectedPaletteId: 'indigo' };
  }

  return null;
}

export function snapshotBrandColors(state: OnboardingState):
  | { primary: string; accent: string; paletteId?: string }
  | undefined {
  if (!state.brandColor) return undefined;
  return {
    primary: state.brandColor,
    accent: state.secondaryColor || '#818CF8',
    paletteId: state.selectedPaletteId,
  };
}

export function formatBrandColorsChatLabel(
  primary: string,
  accent: string,
  paletteId?: string
): string {
  const palette = paletteId ? paletteById(paletteId) : undefined;
  const name = palette?.name;
  if (name) return `Brand colours: ${name} (${primary}, ${accent})`;
  return `Brand colours: ${primary} · ${accent}`;
}