export const THEME_STORAGE_KEY = 'sitebuilder-theme';

/** Explicit user choice persisted in localStorage. */
export type ThemePreference = 'light' | 'dark';

/** Legacy stored value before single-button toggle. */
export type LegacyThemeStorage = ThemePreference | 'system';

export function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark';
}

export function readThemePreferenceFromStorage(
  raw: string | null
): ThemePreference | null {
  if (isThemePreference(raw)) return raw;
  if (raw === 'system' || raw === null) return null;
  return null;
}

export function resolveDarkModeFromStorage(raw: string | null): boolean {
  const pref = readThemePreferenceFromStorage(raw);
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** @deprecated Use resolveDarkModeFromStorage in app code; kept for tests. */
export function resolveDarkMode(preference: LegacyThemeStorage): boolean {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}