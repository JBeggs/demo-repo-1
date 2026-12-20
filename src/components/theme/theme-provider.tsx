'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  readThemePreferenceFromStorage,
  resolveDarkModeFromStorage,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/lib/theme/constants';

type ThemeContextValue = {
  /** null until the user picks light or dark — then follows device preference. */
  storedPreference: ThemePreference | null;
  setPreference: (p: ThemePreference) => void;
  toggleTheme: () => void;
  resolvedDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredPreference(): ThemePreference | null {
  if (typeof window === 'undefined') return null;
  try {
    return readThemePreferenceFromStorage(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

function applyDomDark(isDark: boolean) {
  document.documentElement.classList.toggle('dark', isDark);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [storedPreference, setStoredPreference] = useState<ThemePreference | null>(() =>
    typeof window !== 'undefined' ? readStoredPreference() : null
  );
  const [resolvedDark, setResolvedDark] = useState(() =>
    typeof window !== 'undefined'
      ? resolveDarkModeFromStorage(
          typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_STORAGE_KEY) : null
        )
      : false
  );

  const persistAndApply = useCallback((p: ThemePreference) => {
    setStoredPreference(p);
    const dark = p === 'dark';
    setResolvedDark(dark);
    applyDomDark(dark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, p);
    } catch {
      // ignore
    }
  }, []);

  const setPreference = useCallback(
    (p: ThemePreference) => {
      persistAndApply(p);
    },
    [persistAndApply]
  );

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = resolvedDark ? 'light' : 'dark';
    persistAndApply(next);
  }, [persistAndApply, resolvedDark]);

  useEffect(() => {
    if (storedPreference !== null) {
      const dark = storedPreference === 'dark';
      setResolvedDark(dark);
      applyDomDark(dark);
      return;
    }
    const dark = resolveDarkModeFromStorage(null);
    setResolvedDark(dark);
    applyDomDark(dark);
  }, [storedPreference]);

  useEffect(() => {
    if (storedPreference !== null) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const dark = mq.matches;
      setResolvedDark(dark);
      applyDomDark(dark);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [storedPreference]);

  const value = useMemo(
    () => ({
      storedPreference,
      setPreference,
      toggleTheme,
      resolvedDark,
    }),
    [storedPreference, setPreference, toggleTheme, resolvedDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}