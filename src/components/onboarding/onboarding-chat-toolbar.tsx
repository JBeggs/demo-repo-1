'use client';

import { CircleHelp, Globe, Sparkles } from 'lucide-react';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';
import { useWalkthroughControls } from '@/components/onboarding/walkthrough-controls';
import { wtString } from '@/lib/i18n/walkthrough-copy';

export function OnboardingChatToolbar({
  chatLang,
  siteLaunched,
  onStartOver,
  showCloneSite = false,
  onCloneSite,
}: {
  chatLang: string;
  siteLaunched: boolean;
  onStartOver: () => void;
  /** When false, desktop and mobile "Clone a site" controls are not rendered. */
  showCloneSite?: boolean;
  onCloneSite?: () => void;
}) {
  const walkthrough = useWalkthroughControls();
  return (
    <CardHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 max-[380px]:px-2 max-[400px]:py-1 sm:px-4 sm:py-2.5">
      <div className="flex flex-wrap items-center gap-2 max-[380px]:gap-0.5 max-[400px]:gap-1 sm:gap-3">
        <CardTitle
          className={cn(
            'flex min-w-0 items-center gap-1.5 text-base leading-tight sm:min-w-0 sm:flex-1 sm:gap-2 sm:text-lg',
            'max-[380px]:shrink-0 max-[380px]:flex-none',
            'max-[400px]:text-sm'
          )}
        >
          <Sparkles
            className="hidden h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 sm:block sm:h-5 sm:w-5"
            aria-hidden
          />
          <span className="whitespace-nowrap sm:hidden">{uiString(chatLang, 'assistantTitleMobile')}</span>
          <span className="hidden truncate sm:inline">{uiString(chatLang, 'assistantTitle')}</span>
        </CardTitle>
        <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-1 max-[380px]:gap-0.5 sm:gap-2">
          {walkthrough && !siteLaunched ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="inline-flex h-11 min-h-11 min-w-11 shrink-0 cursor-pointer gap-1.5 px-0 text-xs max-[380px]:min-w-[2.75rem] sm:w-auto sm:px-3"
              aria-label={wtString(chatLang, 'reopenAria')}
              title={wtString(chatLang, 'reopen')}
              data-testid="walkthrough-reopen"
              onClick={() => walkthrough.reopen()}
            >
              <CircleHelp className="h-4 w-4 shrink-0" aria-hidden />
              <span className="hidden whitespace-nowrap sm:inline">{wtString(chatLang, 'reopen')}</span>
            </Button>
          ) : null}
          <AiUsageRingLive
            language={chatLang}
            size="sm"
            className="max-[380px]:[&_button]:min-h-11 max-[380px]:[&_button]:min-w-[2.75rem] max-[380px]:[&_button]:justify-center max-[380px]:[&_button>span]:sr-only max-[400px]:[&_button]:min-h-11 max-[400px]:[&_button]:min-w-11 max-[400px]:[&_button]:justify-center"
          />
          <ThemeToggle
            compact
            className="max-[380px]:h-11 max-[380px]:w-11 max-[380px]:min-w-[2.75rem] sm:h-auto sm:w-auto sm:p-2"
            ariaLabelLight={uiString(chatLang, 'themeToLight')}
            ariaLabelDark={uiString(chatLang, 'themeToDark')}
          />
          {!siteLaunched && showCloneSite && onCloneSite && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 p-0 max-[380px]:min-w-[2.75rem] max-[380px]:w-[2.75rem] sm:hidden"
                title="Clone an existing website as your starting point"
                aria-label="Clone a site"
                data-testid="onboarding-clone-site-mobile"
                onClick={onCloneSite}
              >
                <Globe className="h-4 w-4 shrink-0" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="hidden min-h-11 shrink-0 whitespace-nowrap gap-1.5 text-xs sm:inline-flex"
                title="Clone an existing website as your starting point"
                data-testid="onboarding-clone-site"
                onClick={onCloneSite}
              >
                <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Clone a site
              </Button>
            </>
          )}
          {!siteLaunched && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden min-h-11 whitespace-nowrap text-xs sm:inline-flex"
              title={uiString(chatLang, 'startOverHint')}
              onClick={() => void onStartOver()}
            >
              {uiString(chatLang, 'startOver')}
            </Button>
          )}
          {!siteLaunched && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 p-0 max-[380px]:min-w-[2.75rem] max-[380px]:w-[2.75rem] sm:hidden"
              title={uiString(chatLang, 'startOver')}
              aria-label={uiString(chatLang, 'startOver')}
              onClick={() => void onStartOver()}
            >
              <span className="text-xs font-semibold">↺</span>
            </Button>
          )}
        </div>
      </div>
      <p className="mt-1 hidden text-sm leading-snug text-[var(--muted)] 2xl:block">
        {uiString(chatLang, 'assistantSubtitle')}
      </p>
    </CardHeader>
  );
}