'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { brandImageGenerationPricingNote } from '@/lib/onboarding/brand-image-generation-billing';
import { BRAND_IMAGE_SLOW_HINT_MS } from '@/lib/onboarding/brand-image-generation';

export function OnboardingBrandImageProgress({
  kind,
  language,
  startedAt,
  chargesUsage = true,
}: {
  kind: 'logo' | 'banner';
  language: string;
  startedAt?: number;
  chargesUsage?: boolean;
}) {
  const titleKey = kind === 'logo' ? 'brandImageProgressLogo' : 'brandImageProgressBanner';
  const [showSlowHint, setShowSlowHint] = useState(() => {
    if (!startedAt) return false;
    return Date.now() - startedAt >= BRAND_IMAGE_SLOW_HINT_MS;
  });

  useEffect(() => {
    if (!startedAt) {
      setShowSlowHint(false);
      return;
    }
    const elapsed = Date.now() - startedAt;
    if (elapsed >= BRAND_IMAGE_SLOW_HINT_MS) {
      setShowSlowHint(true);
      return;
    }
    const id = window.setTimeout(
      () => setShowSlowHint(true),
      BRAND_IMAGE_SLOW_HINT_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [startedAt]);

  const pricingNote = brandImageGenerationPricingNote(language, chargesUsage);

  return (
    <div
      className="border-t border-[var(--border)] bg-[var(--surface-elevated)]/90 px-4 py-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-start gap-3">
        <Loader2
          className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[var(--brand)]"
          aria-hidden
        />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium text-[var(--foreground)]">
            {uiString(language, titleKey)}
          </p>
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:300ms]" />
          </div>
          {showSlowHint ? (
            <p className="text-sm text-[var(--foreground)]">
              {uiString(language, 'brandImageProgressStillWorking')}
            </p>
          ) : (
            <p className="text-xs text-[var(--muted)]">
              {uiString(language, 'brandImageProgressHint')}
            </p>
          )}
          <p className="text-xs leading-relaxed text-[var(--muted)]">{pricingNote}</p>
        </div>
      </div>
    </div>
  );
}