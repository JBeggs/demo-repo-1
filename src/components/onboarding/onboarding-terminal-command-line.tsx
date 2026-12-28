'use client';

import type { ReactNode } from 'react';
import { showTerminalBlinkCursor } from '@/lib/onboarding/onboarding-terminal-command-line';
import { cn } from '@/lib/utils';

export { showTerminalBlinkCursor };

/** Single terminal row: `> _` prefix beside the real control (no duplicate prompt line). */
export function OnboardingTerminalCommandLine({
  children,
  showBlinkCursor,
  onActivate,
  className,
}: {
  children: ReactNode;
  /** Decorative `_` when empty and not focused — hidden while typing or focused (native caret). */
  showBlinkCursor?: boolean;
  onActivate?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn('flex min-h-11 min-w-0 items-start py-1', className)}
      data-testid="onboarding-terminal-command-line"
      onClick={() => onActivate?.()}
      onKeyDown={undefined}
      role="presentation"
    >
      <span
        className="shrink-0 pt-2 font-mono text-sm leading-relaxed text-[var(--terminal-muted)] sm:text-base"
        aria-hidden
      >
        {'> '}
        {showBlinkCursor ? (
          <span className="onboarding-terminal-cursor text-[var(--terminal-fg)]">_</span>
        ) : null}
      </span>
      <div className="min-w-0 flex-1 self-stretch">{children}</div>
    </div>
  );
}