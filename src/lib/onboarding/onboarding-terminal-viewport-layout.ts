/** When the visual viewport is at or below this height, use compact top-aligned terminal layout (keyboard up). */
export const ONBOARDING_TERMINAL_COMPACT_MAX_HEIGHT_PX = 520;

export function isOnboardingTerminalCompactViewport(heightPx: number): boolean {
  if (!Number.isFinite(heightPx) || heightPx <= 0) return false;
  return heightPx <= ONBOARDING_TERMINAL_COMPACT_MAX_HEIGHT_PX;
}

export function readOnboardingViewportHeightFromCss(): number | null {
  if (typeof document === 'undefined') return null;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--onboarding-vh')
    .trim();
  if (!raw) return null;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}