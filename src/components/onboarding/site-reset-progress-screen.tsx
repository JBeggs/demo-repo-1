'use client';

import { Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import type { SiteResetProgressStep } from '@/lib/server/site-reset-progress';
import {
  siteResetStepLabel,
  siteResetStepStatus,
  siteResetStepsForUi,
} from '@/lib/site-reset/site-reset-step-copy';
import { cn } from '@/lib/utils';

export function SiteResetProgressScreen({
  activeStep,
  removeProducts,
  error,
  debugDetail,
  publishCommitSha,
  executedSteps,
  onDismiss,
}: {
  activeStep: SiteResetProgressStep;
  removeProducts: boolean;
  error?: string | null;
  debugDetail?: string | null;
  publishCommitSha?: string | null;
  executedSteps?: SiteResetProgressStep[] | null;
  onDismiss?: () => void;
}) {
  if (typeof document === 'undefined') return null;

  const steps = siteResetStepsForUi(removeProducts);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--background)]/95 px-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-reset-progress-title"
        aria-describedby="site-reset-progress-steps"
      >
        <h1
          id="site-reset-progress-title"
          className="text-xl font-semibold text-[var(--foreground)]"
        >
          Resetting your site
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Please keep this tab open. We will take you to fresh setup when the new version is live.
        </p>

        {error ? (
          <div className="mt-6 space-y-4">
            <div
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 dark:border-red-800 dark:bg-red-950/40"
              role="alert"
            >
              <p className="text-sm font-medium text-red-950 dark:text-red-100">{error}</p>
              {debugDetail ? (
                <p
                  className="mt-2 break-words font-mono text-xs text-red-900 dark:text-red-200"
                  data-testid="site-reset-debug-error-line"
                >
                  {debugDetail}
                </p>
              ) : null}
            </div>
            {onDismiss ? (
              <Button type="button" variant="outline" className="w-full" onClick={onDismiss}>
                Close and return to dashboard
              </Button>
            ) : null}
          </div>
        ) : (
          <ol
            id="site-reset-progress-steps"
            className="mt-8 space-y-4"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {steps.map((step) => {
              const status = siteResetStepStatus(step, activeStep, removeProducts, {
                publishCommitSha,
                executedSteps,
              });
              const label = siteResetStepLabel(step, { publishCommitSha });
              return (
                <li
                  key={step}
                  className={cn(
                    'flex items-start gap-3 text-sm',
                    status === 'current' && 'font-medium text-[var(--foreground)]',
                    status === 'complete' && 'text-[var(--muted)]',
                    status === 'upcoming' && 'text-[var(--muted)]'
                  )}
                  aria-current={status === 'current' ? 'step' : undefined}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden>
                    {status === 'current' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
                    ) : status === 'complete' ? (
                      <span className="text-base leading-none text-emerald-600 dark:text-emerald-400">✓</span>
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[var(--border)]" />
                    )}
                  </span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>,
    document.body
  );
}