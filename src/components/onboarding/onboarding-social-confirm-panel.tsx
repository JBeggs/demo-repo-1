'use client';

import { Button } from '@/components/ui/button';
import { socialConfirmAssistantMessage } from '@/lib/onboarding/onboarding-social-flow';
import {
  socialConfirmEditLabel,
  socialConfirmYesLabel,
  SOCIAL_CONFIRM_EDIT_TOKEN,
  SOCIAL_CONFIRM_YES_TOKEN,
} from '@/lib/onboarding/social-auth-tokens';
import type { OnboardingState } from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';

type Props = {
  language: string;
  state: OnboardingState;
  disabled?: boolean;
  onConfirm: (token: string) => void;
};

export function OnboardingSocialConfirmPanel({ language, state, disabled, onConfirm }: Props) {
  const body = socialConfirmAssistantMessage(state);
  return (
    <div
      data-testid="onboarding-social-confirm-panel"
      className={cn(
        'mx-auto flex w-full min-w-0 max-w-full flex-col px-3 sm:max-w-xl sm:px-4',
        'flex-1 justify-center py-8'
      )}
    >
      <pre
        className="whitespace-pre-wrap font-sans text-sm leading-relaxed [overflow-wrap:anywhere] sm:text-base"
        data-testid="onboarding-social-confirm-copy"
      >
        {body}
      </pre>
      <div className="mt-4 flex w-full min-w-0 flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 min-w-0 flex-1 border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-elevated)] [overflow-wrap:anywhere]"
          disabled={disabled}
          data-testid="onboarding-social-confirm-yes"
          onClick={() => onConfirm(SOCIAL_CONFIRM_YES_TOKEN)}
        >
          {socialConfirmYesLabel(language)}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 min-w-0 flex-1 [overflow-wrap:anywhere]"
          disabled={disabled}
          data-testid="onboarding-social-confirm-edit"
          onClick={() => onConfirm(SOCIAL_CONFIRM_EDIT_TOKEN)}
        >
          {socialConfirmEditLabel(language)}
        </Button>
      </div>
    </div>
  );
}