'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  fetchOwnerBillingPlan,
  OwnerBillingPlanFetchError,
  type OwnerBillingPlan,
} from '@/lib/client/billing-plan-client';
import { billingReturnMode } from '@/lib/client/billing-return-query';
import {
  debugErrorFromApi,
  formatOnboardingDebugErrorLine,
} from '@/lib/onboarding/onboarding-debug-client';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';

const POLL_MS = 2500;
/** ~60s — stop spinner if webhook never clears pending_checkout. */
export const BILLING_RETURN_MAX_POLL_ATTEMPTS = 24;

function formatBillingPlanFetchError(data: {
  error?: string;
  showDebugErrors?: boolean;
  debugError?: OnboardingClientDebugError;
}): string {
  const friendly = data.error?.trim() || 'Could not confirm payment';
  const debug = debugErrorFromApi(Boolean(data.showDebugErrors), data);
  if (debug) {
    const line = formatOnboardingDebugErrorLine(debug);
    if (line && line !== friendly) return `${friendly} — ${line}`;
  }
  return friendly;
}

function formatBillingConfirmTimeout(
  snap: OwnerBillingPlan,
  showDebug: boolean
): string {
  const friendly =
    'We could not confirm your payment yet. If you were charged, refresh this page in a minute or contact support.';
  if (!showDebug) return friendly;
  const pending = snap.pending_checkout;
  const detail = pending
    ? `pending_checkout plan=${pending.plan_id} checkout_id=${pending.checkout_id}`
    : 'pending_checkout still set';
  return `${friendly} — ${detail}`;
}

/**
 * After Yoco redirect, poll GET billing/plan until pending_checkout clears (webhook applied).
 */
export function useOwnerBillingReturn(onSettled?: () => void) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [billing, setBilling] = useState<OwnerBillingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [paymentCancelled, setPaymentCancelled] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollAttemptsRef = useRef(0);
  const showDebugRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stripReturnQuery = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('billing_return');
    next.delete('checkout_id');
    next.delete('plan');
    next.delete('mock_checkout');
    const qs = next.toString();
    router.replace(qs ? `/owner?${qs}` : '/owner', { scroll: false });
  }, [router, searchParams]);

  useEffect(() => {
    const mode = billingReturnMode(searchParams);
    if (mode === 'cancel') {
      setPaymentCancelled(true);
      setPolling(false);
      setError(null);
      stripReturnQuery();
      return () => clearTimer();
    }

    if (mode !== 'success') {
      setPolling(false);
      return () => clearTimer();
    }

    const checkoutId = searchParams.get('checkout_id')?.trim() || undefined;
    let cancelled = false;
    pollAttemptsRef.current = 0;

    async function tick() {
      if (cancelled) return;
      setPolling(true);
      setError(null);
      try {
        const snap = await fetchOwnerBillingPlan(checkoutId);
        if (cancelled) return;
        if (snap.showDebugErrors !== undefined) {
          showDebugRef.current = Boolean(snap.showDebugErrors);
        }
        setBilling(snap);
        if (snap.pending_checkout) {
          pollAttemptsRef.current += 1;
          if (pollAttemptsRef.current >= BILLING_RETURN_MAX_POLL_ATTEMPTS) {
            setError(formatBillingConfirmTimeout(snap, showDebugRef.current));
            setPolling(false);
            return;
          }
          timerRef.current = setTimeout(() => void tick(), POLL_MS);
          return;
        }
        setPolling(false);
        onSettled?.();
        stripReturnQuery();
      } catch (e) {
        if (cancelled) return;
        if (e instanceof OwnerBillingPlanFetchError) {
          setError(
            formatBillingPlanFetchError({
              error: e.message,
              showDebugErrors: e.showDebugErrors,
              debugError: e.debugError,
            })
          );
        } else {
          setError(e instanceof Error ? e.message : 'Could not confirm payment');
        }
        setPolling(false);
      }
    }

    void tick();
    return () => {
      cancelled = true;
      clearTimer();
    };
  }, [searchParams, onSettled, stripReturnQuery]);

  return { billing, error, polling, paymentCancelled };
}