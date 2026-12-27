'use client';

import { ThemeToggle } from '@/components/theme/theme-toggle';
import { onboardingProgressForPhase } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function OnboardingTerminalChrome({
  state,
  language,
  previewOpen,
  chatOpen,
  onPreviewToggle,
  onChatToggle,
}: {
  state: OnboardingState;
  language: string;
  previewOpen: boolean;
  chatOpen: boolean;
  onPreviewToggle: () => void;
  onChatToggle: () => void;
}) {
  const { sectionIndex, sectionTotal, stepInSection, stepsInSection } =
    onboardingProgressForPhase(state, language);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
      <p
        className="pointer-events-auto text-[10px] uppercase tracking-widest text-[var(--terminal-muted)] sm:text-[11px]"
        data-testid="onboarding-terminal-step-counter"
      >
        {uiString(language, 'terminalStepCounter')
          .replace('{section}', String(sectionIndex))
          .replace('{sections}', String(sectionTotal))
          .replace('{step}', String(stepInSection))
          .replace('{steps}', String(stepsInSection))}
      </p>
      <div className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-end gap-1 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            'h-9 min-h-9 border-0 px-2 text-[11px] uppercase tracking-wide text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)] sm:px-3 sm:text-xs'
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
            'h-9 min-h-9 border-0 px-2 text-[11px] uppercase tracking-wide text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)] sm:px-3 sm:text-xs'
          )}
          data-testid="onboarding-terminal-chat-toggle"
          aria-pressed={chatOpen}
          onClick={onChatToggle}
        >
          {uiString(language, chatOpen ? 'terminalChatClose' : 'terminalChatOpen')}
        </Button>
        <ThemeToggle
          compact
          className="h-9 w-9 min-w-9 border-0 text-[var(--terminal-muted)] hover:bg-[var(--terminal-border)]/40 hover:text-[var(--terminal-fg)]"
          ariaLabelLight={uiString(language, 'themeToLight')}
          ariaLabelDark={uiString(language, 'themeToDark')}
        />
      </div>
    </header>
  );
}