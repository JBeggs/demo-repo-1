/** Canonical surface tokens for light/dark — keep in sync with globals.css */
export const LIGHT_THEME_TOKENS = {
  background: '#f8fafc',
  foreground: '#0f172a',
  surface: '#ffffff',
  surfaceElevated: '#ffffff',
  border: '#e2e8f0',
  muted: '#64748b',
  accent: '#4f46e5',
  accentSoft: '#eef2ff',
  ring: '#6366f1',
} as const;

export const DARK_THEME_TOKENS = {
  background: '#0f1419',
  foreground: '#e8edf4',
  surface: '#171c26',
  surfaceElevated: '#1f2633',
  border: '#556b8a',
  muted: '#a9b6c8',
  accent: '#8b9aff',
  accentSoft: '#252d42',
  ring: '#9aa8ff',
} as const;