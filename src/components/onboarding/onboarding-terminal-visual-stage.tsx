'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { stripMarkdownForTerminalPrompt } from '@/lib/onboarding/onboarding-chat-turns';

/** Full-screen visual onboarding step with a single prompt line at the top. */
export function OnboardingTerminalVisualStage({
  prompt,
  children,
  compact,
  compactScroll,
  showPrompt = true,
}: {
  prompt: string;
  children: ReactNode;
  compact?: boolean;
  /** When true, children manage their own scroll (e.g. optional extras checklist). */
  compactScroll?: boolean;
  /** When false, the prompt is available to screen readers only (panel supplies its own heading). */
  showPrompt?: boolean;
}) {
  const line = stripMarkdownForTerminalPrompt(prompt);
  return (
    <div
      className={cn(
        'onboarding-terminal-stage-scroll mx-auto flex min-h-0 w-full max-w-xl min-w-0 flex-1 flex-col',
        showPrompt ? 'px-3 pb-2 sm:px-4' : 'gap-0 p-0',
        compact ? 'pt-14' : 'pt-16 sm:pt-20'
      )}
    >
      <p
        className={cn(
          'min-w-0 shrink-0 text-sm leading-relaxed text-[var(--terminal-fg)] [overflow-wrap:anywhere] sm:text-base',
          showPrompt ? 'mb-3 px-3 sm:mb-4 sm:px-4' : 'sr-only'
        )}
        data-testid="onboarding-terminal-prompt"
      >
        {line}
      </p>
      <div
        data-testid={
          compactScroll ? undefined : 'onboarding-visual-stage-scroll'
        }
        className={
          compactScroll
            ? 'flex min-h-0 flex-1 flex-col justify-start gap-0 overflow-hidden'
            : 'flex min-h-0 flex-1 flex-col justify-start overflow-y-auto overflow-x-hidden overscroll-y-contain'
        }
      >
        {children}
      </div>
    </div>
  );
}