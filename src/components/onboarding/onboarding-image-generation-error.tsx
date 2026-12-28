'use client';

import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';
import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { onboardingImageErrorMessage } from '@/lib/i18n/onboarding-image-errors';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { OnboardingDebugErrorToggle } from '@/components/onboarding/onboarding-debug-error-toggle';

export function OnboardingImageGenerationError({
  kind,
  code,
  debug,
  showDebugErrors,
  language,
  onRetry,
  onSkip,
  onUpload,
  disabled,
}: {
  kind: 'logo' | 'banner';
  code: AiImageErrorCode;
  debug?: OnboardingClientDebugError | null;
  showDebugErrors: boolean;
  language: string;
  onRetry: () => void;
  onSkip: () => void;
  onUpload: () => void;
  disabled?: boolean;
}) {
  const skipLabel =
    kind === 'logo'
      ? uiString(language, 'imageErrorSkipLogo')
      : uiString(language, 'imageErrorSkipBanner');
  const uploadLabel =
    kind === 'logo'
      ? uiString(language, 'imageErrorUploadLogo')
      : uiString(language, 'imageErrorUploadBanner');

  return (
    <div
      data-testid="onboarding-brand-image-error"
      className="mb-3 w-full min-w-0 max-w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
    >
      <p>{onboardingImageErrorMessage(language, code, kind)}</p>
      <OnboardingDebugErrorToggle lang={language} showDebugErrors={showDebugErrors} debug={debug} />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="primary" disabled={disabled} onClick={onRetry}>
          {uiString(language, 'imageErrorRetry')}
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onUpload}>
          {uploadLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={onSkip}>
          {skipLabel}
        </Button>
      </div>
    </div>
  );
}