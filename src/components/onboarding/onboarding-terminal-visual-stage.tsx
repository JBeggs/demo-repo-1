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
}: {
  prompt: string;
  children: ReactNode;
  compact?: boolean;
  /** When true, children manage their own scroll (e.g. optional extras checklist). */
  compactScroll?: boolean;
}) {
  const line = stripMarkdownForTerminalPrompt(prompt);
  return (
    <div
      className={cn(
        'onboarding-terminal-stage-scroll mx-auto flex h-full min-h-0 w-full max-w-xl min-w-0 flex-1 flex-col px-3 pb-2 sm:px-4',
        compact ? 'pt-14' : 'pt-16 sm:pt-20'
      )}
    >
      <p
        className="mb-4 min-w-0 shrink-0 text-sm leading-relaxed text-[var(--terminal-fg)] [overflow-wrap:anywhere] sm:text-base"
        data-testid="onboarding-terminal-prompt"
      >
        {line}
      </p>
      <div
        className={
          compactScroll
            ? 'flex min-h-0 flex-1 flex-col gap-0 overflow-hidden'
            : 'min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain'
        }
      >
        {children}
      </div>
    </div>
  );
}