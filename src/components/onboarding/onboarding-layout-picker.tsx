'use client';

import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { storeLayoutBlurb, storeLayoutLabel } from '@/lib/i18n/onboarding-assistant-copy';
import { wizardChoiceCardClass, wizardFocusRingClass } from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';
import { OnboardingLayoutThumbnail } from '@/components/onboarding/onboarding-layout-thumbnail';
import {
  FooterVariantCards,
  HeaderVariantCards,
} from '@/components/onboarding/onboarding-layout-variant-cards';

export function OnboardingLayoutPicker({
  state,
  disabled,
  lang,
  onConfirm,
  onLivePreview,
}: {
  state: OnboardingState;
  disabled?: boolean;
  lang: string;
  onConfirm: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
    message: string;
  }) => void;
  onLivePreview?: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
  }) => void;
}) {
  const [layout, setLayout] = useState<StoreLayoutId>(state.layout || 'modern');
  const [headerVariant, setHeaderVariant] = useState<HeaderVariantId>(
    state.headerVariant || 'balanced'
  );
  const [footerVariant, setFooterVariant] = useState<FooterVariantId>(
    state.footerVariant || 'standard'
  );
  const primary = state.brandColor || '#4F46E5';
  const accent = state.secondaryColor || '#818CF8';

  useEffect(() => {
    setLayout(state.layout || 'modern');
    setHeaderVariant(state.headerVariant || 'balanced');
    setFooterVariant(state.footerVariant || 'standard');
  }, [state.layout, state.headerVariant, state.footerVariant]);

  useEffect(() => {
    onLivePreview?.({ layout, headerVariant, footerVariant });
  }, [layout, headerVariant, footerVariant, onLivePreview]);

  const confirm = () => {
    onConfirm({
      layout,
      headerVariant,
      footerVariant,
      message: `layout:${layout};header=${headerVariant};footer=${footerVariant}`,
    });
  };

  return (
    <div className="mb-2 w-full min-w-0 max-w-full space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        {uiString(lang, 'layoutPickerTitle')}
      </p>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {HOMEPAGE_LAYOUTS.map((entry) => {
          const selected = layout === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              onClick={() => setLayout(entry.id)}
              aria-pressed={selected}
              className={cn(
                wizardChoiceCardClass(selected, disabled),
                'min-h-[220px] p-2.5'
              )}
            >
              {selected && (
                <span
                  className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                  aria-hidden
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
              <div className="mb-2 min-h-[132px] flex-[7]">
                <OnboardingLayoutThumbnail
                  layoutId={entry.id}
                  colors={{ primary, accent }}
                  headerVariant={headerVariant}
                  footerVariant={footerVariant}
                  className="h-full min-h-[132px]"
                />
              </div>
              <div className="flex min-w-0 flex-[3] flex-col justify-start gap-0.5 pr-1">
                <span className="min-w-0 text-xs font-semibold leading-tight text-[var(--foreground)] [overflow-wrap:anywhere]">
                  {storeLayoutLabel(lang, entry.id)}
                </span>
                <span className="min-w-0 text-[11px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">
                  {storeLayoutBlurb(lang, entry.id)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="space-y-3">
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">
            {uiString(lang, 'layoutHeaderLabel')}
          </p>
          <HeaderVariantCards
            lang={lang}
            value={headerVariant}
            colors={{ primary, accent }}
            disabled={disabled}
            onChange={setHeaderVariant}
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">
            {uiString(lang, 'layoutFooterLabel')}
          </p>
          <FooterVariantCards
            lang={lang}
            value={footerVariant}
            disabled={disabled}
            onChange={setFooterVariant}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          disabled={disabled}
          className={cn(
            'min-h-11 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--background)] hover:opacity-90',
            wizardFocusRingClass
          )}
          onClick={confirm}
        >
          {uiString(lang, 'useThisLayout')}
        </button>
      </div>
    </div>
  );
}