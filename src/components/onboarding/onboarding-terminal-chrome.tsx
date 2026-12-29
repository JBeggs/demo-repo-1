'use client';

import { OnboardingOverallProgressBar } from '@/components/onboarding/onboarding-overall-progress-bar';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { onboardingOverallProgress } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function OnboardingTerminalChrome({
  state,
  language,
  previewOpen,
  chatOpen,
  compact,
  onPreviewToggle,
  onChatToggle,
}: {
  state: OnboardingState;
  language: string;
  previewOpen: boolean;
  chatOpen: boolean;
  compact?: boolean;
  onPreviewToggle: () => void;
  onChatToggle: () => void;
}) {
  const { percent, description, ariaLabel } = onboardingOverallProgress(state, language);

  return (
    <header
      className={cn(
        'sticky top-0 z-20 flex w-full min-w-0 max-w-full shrink-0 flex-wrap items-start justify-between gap-x-2 gap-y-1.5 border-b border-[var(--terminal-border)]/60 bg-[var(--terminal-bg)]/95 p-2 backdrop-blur-sm sm:gap-3 sm:p-4',
        compact && 'p-2'
      )}
      data-testid="onboarding-terminal-chrome"
    >
      <div
        className="flex min-w-0 max-w-full flex-1 flex-col gap-1 sm:max-w-[min(100%,18rem)]"
        data-testid="onboarding-terminal-step-counter"
      >
        <p
          className="min-w-0 text-[10px] font-medium normal-case leading-snug tracking-normal text-[var(--terminal-fg)] [overflow-wrap:anywhere] sm:text-[11px]"
          data-testid="onboarding-terminal-progress-description"
        >
          {description}
        </p>
        <OnboardingOverallProgressBar
          percent={percent}
          ariaLabel={ariaLabel}
          variant="terminal"
          className="max-w-full"
        />
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            'h-11 min-h-11 max-w-full border-0 px-2 text-[10px] uppercase tracking-wide text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)] max-[400px]:[overflow-wrap:anywhere] sm:px-3 sm:text-xs'
          )}
          data-testid="onboarding-terminal-preview-toggle"
          aria-pressed={previewOpen}
          onClick={onPreviewToggle}
        >
          {uiString(language, previewOpen ? 'terminalPreviewClose' : 'terminalPreviewOpen')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            'h-11 min-h-11 max-w-full border-0 px-2 text-[10px] uppercase tracking-wide text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)] max-[400px]:[overflow-wrap:anywhere] sm:px-3 sm:text-xs'
          )}
          data-testid="onboarding-terminal-chat-toggle"
          aria-pressed={chatOpen}
          onClick={onChatToggle}
        >
          {uiString(language, chatOpen ? 'terminalChatClose' : 'terminalChatOpen')}
        </Button>
        <ThemeToggle
          compact
          className="h-11 w-11 min-w-11 border-0 text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)]"
          ariaLabelLight={uiString(language, 'themeToLight')}
          ariaLabelDark={uiString(language, 'themeToDark')}
        />
      </div>
    </header>
  );
}