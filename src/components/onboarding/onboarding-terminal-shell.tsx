'use client';

import { useTheme } from '@/components/theme/theme-provider';
import { cn } from '@/lib/utils';
import './onboarding-terminal.css';

export function OnboardingTerminalShell({
  children,
  progressHydrated,
  setupTitle,
  terminalCompact,
}: {
  children: React.ReactNode;
  progressHydrated?: boolean;
  setupTitle: string;
  terminalCompact?: boolean;
}) {
  const { resolvedDark } = useTheme();
  return (
    <main
      id="onboarding-main"
      data-testid={progressHydrated ? 'onboarding-progress-hydrated' : undefined}
      data-terminal-theme={resolvedDark ? 'dark' : 'light'}
      data-terminal-compact={terminalCompact ? 'true' : undefined}
      className={cn(
        'onboarding-terminal-root onboarding-viewport-shell flex h-[100dvh] min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden font-mono font-normal leading-relaxed antialiased',
        resolvedDark ? 'onboarding-terminal-dark' : 'onboarding-terminal-light'
      )}
    >
      <h1 className="sr-only">{setupTitle}</h1>
      {children}
    </main>
  );
}