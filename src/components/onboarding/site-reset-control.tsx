'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import {
  clearOnboardingClientStorage,
  deleteOnboardingProgressRequest,
} from '@/lib/onboarding/onboarding-reset';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  isOwnerSessionExpiredError,
  ownerFetch,
  ownerLoginUrlWithNext,
} from '@/lib/owner/owner-fetch';
import { readOwnerApiCredentials } from '@/lib/owner/owner-auth-tokens';
import type { SiteResetProgressStep } from '@/lib/server/site-reset-progress';
import { SiteResetProgressScreen } from './site-reset-progress-screen';
import { shouldShowResetProgressOverlayForStatus } from '@/lib/site-reset/site-reset-progress-overlay';
import { cn } from '@/lib/utils';

type Phase =
  | 'none'
  | 'pending'
  | 'approved'
  | 'executing'
  | 'complete'
  | 'loading'
  | 'not_launched'
  | 'error';

type ApiDebug = { showDebugErrors?: boolean; debugError?: { message?: string } };

type StatusPayload = {
  phase?: Phase;
  message?: string;
  redirectTo?: string;
  error?: string;
  step?: SiteResetProgressStep;
  removeProducts?: boolean;
  publishCommitSha?: string;
  executedSteps?: SiteResetProgressStep[];
} & ApiDebug;

function debugDetailFrom(data: ApiDebug): string | null {
  return data.showDebugErrors && data.debugError?.message ? data.debugError.message : null;
}

const SESSION_EXPIRED_MESSAGE = 'Your session expired — sign in again.';

function isOwnerUnauthorized(status: number, error?: string): boolean {
  if (status !== 401) return false;
  return (
    !error ||
    error === 'Authentication required' ||
    error === 'Owner authentication required' ||
    error.includes('session expired')
  );
}

function ownerUnauthorizedMessage(error?: string): string {
  if (error && !isOwnerUnauthorized(401, error)) return error;
  return SESSION_EXPIRED_MESSAGE;
}

async function finishOnboardingRedirect(router: ReturnType<typeof useRouter>, redirectTo?: string) {
  clearOnboardingClientStorage();
  try {
    await deleteOnboardingProgressRequest();
  } catch {
    // draft may already be cleared during reset workflow
  }
  router.push(redirectTo || '/');
}

export function SiteResetControl({
  chatLanguage = 'en',
  variant = 'default',
}: {
  chatLanguage?: string;
  /** Monochrome terminal styling for the onboarding chat log panel. */
  variant?: 'default' | 'terminal';
}) {
  const isTerminal = variant === 'terminal';
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [removeProducts, setRemoveProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [debugDetail, setDebugDetail] = useState<string | null>(null);
  const [progressOpen, setProgressOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<SiteResetProgressStep>('claiming');
  const [progressRemoveProducts, setProgressRemoveProducts] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [publishCommitSha, setPublishCommitSha] = useState<string | null>(null);
  const [executedSteps, setExecutedSteps] = useState<SiteResetProgressStep[]>([]);
  const runStartedRef = useRef(false);
  const resetActiveInTabRef = useRef(false);

  const dismissProgressOverlay = useCallback(() => {
    setProgressOpen(false);
    resetActiveInTabRef.current = false;
    runStartedRef.current = false;
  }, []);

  const applyStatus = useCallback(
    async (data: StatusPayload, resOk: boolean, resStatus: number) => {
      const overlayFromStatus = shouldShowResetProgressOverlayForStatus(
        resetActiveInTabRef.current,
        resOk,
        data.phase,
        data.step
      );

      if (!resOk) {
        if (isOwnerUnauthorized(resStatus, data.error)) {
          setSessionExpired(true);
          setMessage(ownerUnauthorizedMessage(data.error));
          setProgressOpen(false);
          return;
        }
        setPhase('error');
        setMessage(data.error || `Backend returned ${resStatus} for /api/onboarding/reset-status.`);
        setDebugDetail(debugDetailFrom(data));
        setProgressError(data.error || null);
        setProgressOpen(overlayFromStatus);
        return;
      }

      setSessionExpired(false);
      if (data.phase === 'not_launched') {
        if (progressOpen) {
          setPhase('complete');
          setProgressOpen(false);
          await finishOnboardingRedirect(router, data.redirectTo || '/');
          return;
        }
        setPhase('not_launched');
        setProgressOpen(false);
        return;
      }
      if (data.phase === 'error') {
        setPhase('error');
        setMessage(data.message || data.error || 'Site reset failed.');
        setDebugDetail(debugDetailFrom(data));
        setProgressError(data.message || data.error || null);
        setActiveStep((data.step as SiteResetProgressStep) || 'failed');
        if (data.publishCommitSha) setPublishCommitSha(data.publishCommitSha);
        if (data.executedSteps) setExecutedSteps(data.executedSteps);
        setProgressOpen(overlayFromStatus);
        return;
      }
      if (data.phase === 'complete') {
        setPhase('complete');
        setProgressOpen(false);
        await finishOnboardingRedirect(router, data.redirectTo);
        return;
      }
      if (data.phase === 'executing') {
        setPhase('executing');
        setProgressOpen(overlayFromStatus || resetActiveInTabRef.current);
        if (data.step === 'failed') {
          setPhase('error');
          setProgressError(data.error || data.message || 'Site reset failed.');
          setDebugDetail(debugDetailFrom(data));
          setProgressOpen(
            shouldShowResetProgressOverlayForStatus(resetActiveInTabRef.current, true, 'error', 'failed')
          );
        } else {
          setProgressError(null);
          setDebugDetail(null);
        }
        if (data.step) setActiveStep(data.step);
        if (data.publishCommitSha) setPublishCommitSha(data.publishCommitSha);
        if (data.executedSteps) setExecutedSteps(data.executedSteps);
        if (typeof data.removeProducts === 'boolean') {
          setProgressRemoveProducts(data.removeProducts);
        }
        return;
      }
      if (data.phase === 'approved') {
        setPhase('approved');
        setProgressOpen(true);
        setProgressError(null);
        setActiveStep('claiming');
        setExecutedSteps([]);
        if (typeof data.removeProducts === 'boolean') {
          setProgressRemoveProducts(data.removeProducts);
        }
        return;
      }
      if (data.phase === 'pending') {
        setPhase('pending');
        setProgressOpen(false);
        setMessage(data.message || uiString(chatLanguage, 'resetPendingMessage'));
        return;
      }
      setPhase(data.phase === 'loading' ? 'none' : (data.phase ?? 'none'));
      setMessage(data.message || null);
      setProgressOpen(false);
    },
    [chatLanguage, router]
  );

  const refreshStatus = useCallback(async () => {
    try {
      const res = await ownerFetch('/api/onboarding/reset-status');
      const data = (await res.json()) as StatusPayload;
      await applyStatus(data, res.ok, res.status);
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        setMessage(SESSION_EXPIRED_MESSAGE);
        setProgressOpen(false);
        return;
      }
      setPhase('error');
      setMessage(e instanceof Error ? e.message : 'Reset status unavailable');
      setProgressError(e instanceof Error ? e.message : 'Reset status unavailable');
      setProgressOpen(resetActiveInTabRef.current);
    }
  }, [applyStatus]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    if (!progressOpen || phase === 'complete' || phase === 'error') return;
    const id = window.setInterval(() => {
      void refreshStatus();
    }, 2000);
    return () => window.clearInterval(id);
  }, [progressOpen, phase, refreshStatus]);

  useEffect(() => {
    if (phase !== 'approved' || runStartedRef.current) return;
    runStartedRef.current = true;
    resetActiveInTabRef.current = true;
    void (async () => {
      setProgressOpen(true);
      setActiveStep('claiming');
      try {
        const res = await ownerFetch('/api/onboarding/reset-run', { method: 'POST' });
        const data = (await res.json()) as StatusPayload & { ok?: boolean };
        if (!res.ok) {
          setPhase('error');
          const errText =
            data.error || `Backend returned ${res.status} for /api/onboarding/reset-run.`;
          setMessage(errText);
          setProgressError(errText);
          setDebugDetail(debugDetailFrom(data));
          setProgressOpen(true);
          return;
        }
        if (data.step) setActiveStep(data.step);
        if (data.executedSteps) setExecutedSteps(data.executedSteps);
        if (data.publishCommitSha) setPublishCommitSha(data.publishCommitSha);
        await refreshStatus();
      } catch (e) {
        const errText = e instanceof Error ? e.message : 'Site reset run failed.';
        setPhase('error');
        setMessage(errText);
        setProgressError(errText);
        setProgressOpen(true);
      }
    })();
  }, [phase, refreshStatus]);

  const requestReset = async () => {
    const confirmText = uiString(chatLanguage, 'resetConfirmDialog').replace(
      '{fee}',
      String(SITE_RESET_FEE_ZAR)
    );
    if (!window.confirm(confirmText)) return;
    resetActiveInTabRef.current = true;
    const creds = readOwnerApiCredentials();
    if (!creds.access || !creds.companyId) {
      setSessionExpired(true);
      setMessage(SESSION_EXPIRED_MESSAGE);
      return;
    }
    setSubmitting(true);
    setSessionExpired(false);
    runStartedRef.current = false;
    try {
      const res = await ownerFetch('/api/onboarding/reset-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ removeProducts }),
      });
      const data = (await res.json()) as { message?: string; error?: string } & ApiDebug;
      setDebugDetail(null);
      if (!res.ok) {
        if (isOwnerUnauthorized(res.status, data.error)) {
          setSessionExpired(true);
          throw new Error(ownerUnauthorizedMessage(data.error));
        }
        setDebugDetail(debugDetailFrom(data));
        throw new Error(
          data.error || `Backend returned ${res.status} for /api/onboarding/reset-request.`
        );
      }
      setPhase('pending');
      setMessage(data.message || uiString(chatLanguage, 'resetPendingMessage'));
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        setMessage(SESSION_EXPIRED_MESSAGE);
      } else {
        setPhase('error');
        setMessage(e instanceof Error ? e.message : 'Request failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (phase === 'not_launched' || phase === 'loading') {
    return null;
  }

  const explain = uiString(chatLanguage, 'resetExplain').replace(
    '{fee}',
    String(SITE_RESET_FEE_ZAR)
  );

  const titleClass = isTerminal
    ? 'font-medium text-[var(--terminal-fg)]'
    : 'font-medium text-amber-950 dark:text-amber-100';
  const bodyClass = isTerminal
    ? 'text-[var(--terminal-muted)]'
    : 'text-amber-900/90 dark:text-amber-200/90';
  const labelClass = isTerminal
    ? 'flex min-h-11 min-w-0 items-center gap-2 text-xs text-[var(--terminal-fg)]'
    : 'flex min-h-11 min-w-0 items-center gap-2 text-amber-950 dark:text-amber-100';
  const resetButtonClass = isTerminal
    ? 'min-h-11 shrink-0 border-[var(--terminal-border)] bg-transparent text-xs text-[var(--terminal-fg)] hover:bg-[var(--terminal-border)]/30'
    : undefined;

  const resetCheckbox = (
    <label className={labelClass}>
      <input
        type="checkbox"
        className="h-4 w-4 shrink-0 accent-[var(--terminal-accent)]"
        checked={removeProducts}
        onChange={(e) => setRemoveProducts(e.target.checked)}
      />
      <span className="min-w-0 break-words">{uiString(chatLanguage, 'resetRemoveProducts')}</span>
    </label>
  );

  const resetButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={resetButtonClass}
      disabled={submitting}
      data-testid="site-reset-request-button"
      onClick={() => void requestReset()}
    >
      {uiString(chatLanguage, 'resetMySite')}
    </Button>
  );

  return (
    <>
      {progressOpen ? (
        <SiteResetProgressScreen
          activeStep={activeStep}
          removeProducts={progressRemoveProducts}
          error={progressError}
          debugDetail={debugDetail}
          publishCommitSha={publishCommitSha}
          executedSteps={executedSteps}
          onDismiss={progressError ? dismissProgressOverlay : undefined}
        />
      ) : null}
      <div
        className={cn(
          'min-w-0 text-sm',
          isTerminal
            ? 'w-full space-y-2'
            : 'rounded-lg border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900 dark:bg-amber-950/30'
        )}
        data-testid={isTerminal ? 'site-reset-control-terminal' : 'site-reset-control'}
      >
        {!isTerminal ? <p className={titleClass}>{uiString(chatLanguage, 'resetMySite')}</p> : null}
        <p className={cn(!isTerminal && 'mt-1', 'break-words text-[11px] leading-snug sm:text-xs', bodyClass)}>
          {explain}
        </p>
        {sessionExpired ? (
          <p className={cn('mt-2', isTerminal ? 'text-[var(--terminal-fg)]' : titleClass)}>
            Your session expired — sign in again.{' '}
            <Link
              href={ownerLoginUrlWithNext()}
              className={cn(
                'font-semibold underline',
                isTerminal && 'text-[var(--terminal-fg)]'
              )}
            >
              Sign in
            </Link>
          </p>
        ) : phase === 'error' && !progressOpen ? (
          <div className="mt-2 space-y-2">
            <div className="space-y-2" role="alert">
              <p
                className={cn(
                  titleClass,
                  isTerminal && 'text-red-600 dark:text-red-400'
                )}
              >
                {message}
              </p>
              {debugDetail ? (
                <p
                  className={cn(
                    'break-words font-mono text-xs',
                    isTerminal ? 'text-[var(--terminal-muted)]' : 'text-amber-900 dark:text-amber-200'
                  )}
                  data-testid="site-reset-debug-error-line"
                >
                  {debugDetail}
                </p>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {resetCheckbox}
              {resetButton}
            </div>
          </div>
        ) : phase === 'pending' ? (
          <p className={cn('mt-2 font-medium', isTerminal ? 'text-[var(--terminal-fg)]' : titleClass)}>
            {message || uiString(chatLanguage, 'resetPendingMessage')}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {message ? (
              <p className={cn('font-medium', isTerminal ? 'text-[var(--terminal-fg)]' : titleClass)}>
                {message}
              </p>
            ) : null}
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {resetCheckbox}
              {resetButton}
            </div>
          </div>
        )}
      </div>
    </>
  );
}