'use client';

import { useEffect, useState } from 'react';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';

export function OnboardingBrandLogoReview({ lang, state }: { lang: string; state: OnboardingState }) {
  const logo = state.logoDataUrl?.trim();
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!logo?.startsWith('data:image')) {
      setFaviconPreview(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch('/api/onboarding/favicon-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        logoDataUrl: logo,
        brandColor: state.brandColor,
        siteName: state.companyName,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.icon32DataUrl) setFaviconPreview(d.icon32DataUrl);
      })
      .catch(() => {
        if (!cancelled) setFaviconPreview(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [logo, state.brandColor, state.companyName]);

  if (!logo) {
    return (
      <p className="text-sm text-[var(--muted)]">{uiString(lang, 'brandFaviconNoLogo')}</p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[var(--foreground)]">
        {uiString(lang, 'brandFaviconTitle')}
      </p>
      <p className="text-xs text-[var(--muted)]">{uiString(lang, 'brandFaviconHint')}</p>
      <div className="flex min-w-0 max-w-full flex-wrap items-end gap-4 sm:gap-6">
        <div className="min-w-0 max-w-full">
          <span className="mb-1 block text-xs text-[var(--muted)]">
            {uiString(lang, 'brandFaviconLogoLabel')}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logo}
            alt=""
            className="h-auto max-h-20 w-full max-w-[min(100%,220px)] rounded-lg border border-[var(--border)] bg-[var(--surface)] object-contain p-2"
          />
        </div>
        <div>
          <span className="mb-1 block text-xs text-[var(--muted)]">
            {uiString(lang, 'brandFaviconTabLabel')}
          </span>
          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {loading ? (
              <span className="text-xs text-[var(--muted)]">…</span>
            ) : faviconPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={faviconPreview} alt="" className="h-8 w-8 rounded-sm" width={32} height={32} />
            ) : (
              <span className="text-xs text-[var(--muted)]">—</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}