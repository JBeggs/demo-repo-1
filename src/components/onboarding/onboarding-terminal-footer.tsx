'use client';

import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';

export function OnboardingTerminalFooter({
  language,
  backDisabled,
  nextDisabled,
  nextLabel,
  onBack,
  onNext,
}: {
  language: string;
  backDisabled?: boolean;
  nextDisabled?: boolean;
  nextLabel?: string;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <footer
      className="shrink-0 border-t border-[var(--terminal-border)]/60 px-3 py-3 sm:px-4 sm:py-4"
      data-testid="onboarding-terminal-footer"
    >
      <div className="mx-auto flex w-full max-w-xl min-w-0 items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          className={cn(
            'h-11 min-h-11 px-3 text-xs uppercase tracking-wide text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/30 hover:text-[var(--terminal-fg)]'
          )}
          data-testid="onboarding-terminal-back"
          disabled={backDisabled}
          onClick={onBack}
        >
          {uiString(language, 'terminalBack')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            'h-11 min-h-11 px-3 text-xs uppercase tracking-wide text-[var(--terminal-fg)] hover:bg-[var(--terminal-border)]/30'
          )}
          data-testid="onboarding-terminal-next"
          disabled={nextDisabled}
          onClick={onNext}
        >
          {nextLabel ?? uiString(language, 'terminalNext')}
        </Button>
      </div>
    </footer>
  );
}