'use client';

import { Button } from '@/components/ui/button';
import { wizardFocusRingClass } from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';
import { resolveBrandPreviewMemoryUrl } from '@/lib/onboarding/brand-image-preview-memory';
import { brandImageCandidateFullSize } from '@/lib/onboarding/onboarding-brand-image-candidate-client';
import {
  BANNER_TARGET_LABEL,
  bannerMeetsTargetSize,
  formatPixelSize,
} from '@/lib/brand-image-spec';
import { uiString } from '@/lib/i18n/onboarding-ui';

type Props = {
  title: string;
  images: string[];
  kind?: 'logo' | 'banner';
  language?: string;
  disabled?: boolean;
  /** Receives the candidate key (not the thumbnail): the caller resolves it to the full image. */
  onPick: (candidate: string) => void;
  onRegenerate: () => void;
};

export function OnboardingBrandImagePicker({
  title,
  images,
  kind = 'logo',
  language,
  disabled,
  onPick,
  onRegenerate,
}: Props) {
  if (!images.length) return null;
  const banner = kind === 'banner';
  return (
    <div
      data-testid="onboarding-brand-image-picker"
      className="min-w-0 max-w-full space-y-3 border-t border-[var(--border)] px-3 py-3 sm:px-4"
    >
      <p className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{title}</p>
      <div
        data-testid={
          banner ? 'onboarding-banner-image-grid' : 'onboarding-logo-image-grid'
        }
        className={cn(
          'min-w-0',
          banner ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-3 gap-2'
        )}
      >
        {images.map((src, i) => {
          const resolved = resolveBrandPreviewMemoryUrl(src);
          const size = banner ? brandImageCandidateFullSize(src) : undefined;
          const belowTarget = size ? !bannerMeetsTargetSize(size) : false;
          return (
            <div key={`${i}-${src.slice(0, 24)}`} className="space-y-1">
              <button
                type="button"
                disabled={disabled}
                data-testid={banner ? 'onboarding-banner-candidate' : undefined}
                className={cn(
                  'relative min-h-11 w-full cursor-pointer overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] transition hover:border-[var(--accent)] hover:shadow-md',
                  banner ? 'aspect-[5/2]' : 'aspect-square',
                  wizardFocusRingClass
                )}
                onClick={() => onPick(src)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- data URLs / memory refs */}
                <img
                  src={resolved}
                  alt={`Option ${i + 1}`}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    const el = e.currentTarget;
                    console.error('[brand-image] picker_preview_load_failed', {
                      option: i + 1,
                      srcPrefix: resolved.slice(0, 48),
                      isMemoryRef: resolved.startsWith('brand-preview-mem:'),
                      isDataUrl: resolved.startsWith('data:'),
                    });
                    el.alt = `Option ${i + 1} (failed to load)`;
                  }}
                />
              </button>
              {size ? (
                <p
                  data-testid="onboarding-banner-size"
                  className="text-xs text-[var(--muted)]"
                >
                  {formatPixelSize(size)} px
                  {belowTarget ? (
                    <span data-testid="onboarding-banner-low-res-note" role="note">
                      {' — '}
                      {uiString(language, 'bannerResolutionNote')
                        .replace('{actual}', formatPixelSize(size))
                        .replace('{target}', BANNER_TARGET_LABEL)}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onRegenerate}>
        Regenerate options
      </Button>
    </div>
  );
}
