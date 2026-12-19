'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './theme-provider';
import { cn } from '@/lib/utils';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';
import { sfString } from '@/lib/i18n/storefront-ui';

export function ThemeToggle({
  className,
  compact,
  ariaLabelLight,
  ariaLabelDark,
}: {
  className?: string;
  /** Slightly larger 44px touch target (e.g. onboarding mobile header). */
  compact?: boolean;
  /** Explicit labels (onboarding chat). Otherwise the storefront language (sfString) is used. */
  ariaLabelLight?: string;
  ariaLabelDark?: string;
}) {
  const { resolvedDark, toggleTheme } = useTheme();
  const lang = useStorefrontLang();
  const label = resolvedDark
    ? (ariaLabelLight ?? sfString(lang, 'themeToLight'))
    : (ariaLabelDark ?? sfString(lang, 'themeToDark'));

  return (
    <button
      type="button"
      aria-label={label}
      onClick={toggleTheme}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-sm transition-colors hover:bg-[var(--accent-soft)]',
        compact ? 'h-11 w-11' : 'p-2',
        className
      )}
    >
      {resolvedDark ? (
        <Sun className="h-4 w-4" aria-hidden />
      ) : (
        <Moon className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}