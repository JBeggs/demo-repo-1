'use client';

import { Check } from 'lucide-react';
import { HEADER_VARIANTS, FOOTER_VARIANTS } from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId } from '@/lib/site-config';
import {
  footerVariantCopy,
  headerVariantCopy,
} from '@/lib/i18n/onboarding-layout-variant-copy';
import type { ChromeMiniColors } from '@/components/onboarding/onboarding-chrome-mini';
import {
  ChromeVariantFrame,
  StoreChromeFooter,
  StoreChromeHeader,
} from '@/components/onboarding/onboarding-chrome-mini';
import { wizardChoiceCardClass } from '@/lib/onboarding/wizard-selectable-option';

export function HeaderVariantCards({
  lang,
  value,
  colors,
  disabled,
  onChange,
}: {
  lang: string;
  value: HeaderVariantId;
  colors: ChromeMiniColors;
  disabled?: boolean;
  onChange: (id: HeaderVariantId) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
      {HEADER_VARIANTS.map((entry) => {
        const selected = value === entry.id;
        const copy = headerVariantCopy(lang, entry.id);
        return (
          <button
            key={entry.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(entry.id)}
            aria-pressed={selected}
            className={wizardChoiceCardClass(selected, disabled)}
          >
            {selected && (
              <span
                className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                aria-hidden
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            )}
            <div className="mb-2 h-[52px] min-h-[52px]">
              <ChromeVariantFrame className="h-full">
                <StoreChromeHeader variant={entry.id} colors={colors} />
                <main className="min-h-[8px] flex-1 bg-[var(--background)]" />
              </ChromeVariantFrame>
            </div>
            <span className="min-w-0 text-xs font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
              {copy.label}
            </span>
            <span className="mt-0.5 min-w-0 text-[11px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">
              {copy.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function FooterVariantCards({
  lang,
  value,
  disabled,
  onChange,
}: {
  lang: string;
  value: FooterVariantId;
  disabled?: boolean;
  onChange: (id: FooterVariantId) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
      {FOOTER_VARIANTS.map((entry) => {
        const selected = value === entry.id;
        const copy = footerVariantCopy(lang, entry.id);
        return (
          <button
            key={entry.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(entry.id)}
            aria-pressed={selected}
            className={wizardChoiceCardClass(selected, disabled)}
          >
            {selected && (
              <span
                className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                aria-hidden
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            )}
            <div className="mb-2 h-[52px] min-h-[52px]">
              <ChromeVariantFrame className="h-full">
                <main className="min-h-[10px] flex-1 bg-[var(--background)]" />
                <StoreChromeFooter variant={entry.id} />
              </ChromeVariantFrame>
            </div>
            <span className="min-w-0 text-xs font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
              {copy.label}
            </span>
            <span className="mt-0.5 min-w-0 text-[11px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">
              {copy.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}