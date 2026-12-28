'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { OnboardingState } from '@/lib/onboarding/types';
import type { AnswerFixProposal } from '@/lib/onboarding/onboarding-answer-review-types';
import { applyAcceptedAnswerFixes } from '@/lib/onboarding/apply-answer-fix';
import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingApiMeta, OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { useOnboardingShowDebugErrors } from '@/lib/onboarding/use-onboarding-show-debug-errors';
import {
  logOnboardingGenerationFailure,
  onboardingFailureDebug,
} from '@/lib/onboarding/onboarding-generation-client';
import { formatOnboardingDebugErrorLine } from '@/lib/onboarding/onboarding-debug-client';
import { answerReviewText } from '@/lib/i18n/answer-review-copy';
import { formatAnswerReviewProposalValue, isAcceptableAnswerFix } from '@/lib/onboarding/onboarding-answer-review-values';

type ReviewAiStatus = 'none' | 'ok' | 'failed';

export function OnboardingAnswerReviewPanel({
  lang,
  state,
  onChange,
  onContinue,
  onBack,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  onContinue: () => void;
  onBack: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [fatal, setFatal] = useState(false);
  const [fatalDebug, setFatalDebug] = useState<OnboardingClientDebugError | null>(null);
  const [aiStatus, setAiStatus] = useState<ReviewAiStatus>('none');
  const { showDebugErrors, ingestOnboardingApiMeta } = useOnboardingShowDebugErrors();
  const [proposals, setProposals] = useState<AnswerFixProposal[]>([]);
  const [decisions, setDecisions] = useState<Record<string, 'accepted' | 'rejected'>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  const [reloadKey, setReloadKey] = useState(0);
  const showDebugErrorsRef = useRef(showDebugErrors);
  showDebugErrorsRef.current = showDebugErrors;

  const runReview = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setFatal(false);
      setFatalDebug(null);
      setAiStatus('none');
      setProposals([]);
      try {
        const res = await fetch('/api/onboarding/answer-review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: stateRef.current }),
          signal,
        });
        if (signal.aborted) return;
        const data = (await res.json()) as OnboardingApiMeta & {
          proposals?: AnswerFixProposal[];
          aiStatus?: ReviewAiStatus;
          errorCode?: string;
          error?: string;
        };
        ingestOnboardingApiMeta(data);
        if (res.ok && data.proposals) {
          if (data.aiStatus === 'failed') {
            const friendly = data.error || 'Answer review failed. Please try again.';
            logOnboardingGenerationFailure('answer_review', {
              httpStatus: res.status,
              code: data.errorCode,
              message: data.debugError?.message || friendly,
            });
            setFatal(true);
            setFatalDebug(
              onboardingFailureDebug(showDebugErrorsRef.current || Boolean(data.showDebugErrors), {
                ...data,
                httpStatus: res.status,
                error: friendly,
              }) ?? null
            );
            return;
          }
          setProposals(data.proposals);
          setAiStatus(data.aiStatus ?? 'none');
          setFatal(false);
          return;
        }
        const friendly = data.error || 'Answer review failed. Please try again.';
        logOnboardingGenerationFailure('answer_review', {
          httpStatus: res.status,
          code: data.errorCode,
          message: data.debugError?.message || friendly,
        });
        setFatal(true);
        setFatalDebug(
          onboardingFailureDebug(showDebugErrorsRef.current || Boolean(data.showDebugErrors), {
            ...data,
            httpStatus: res.status,
            error: friendly,
          }) ?? null
        );
      } catch (err) {
        if (signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        logOnboardingGenerationFailure('answer_review', {
          code: 'network_error',
          message: err instanceof Error ? err.message : String(err),
        });
        setFatal(true);
        setFatalDebug(
          showDebugErrorsRef.current
            ? {
                step: 'answer_review',
                code: 'network_error',
                message: err instanceof Error ? err.message.slice(0, 200) : 'network_error',
              }
            : null
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [ingestOnboardingApiMeta]
  );

  useEffect(() => {
    const ac = new AbortController();
    void runReview(ac.signal);
    return () => ac.abort();
  }, [reloadKey, runReview]);

  const decide = (id: string, decision: 'accepted' | 'rejected') => {
    setDecisions((d) => ({ ...d, [id]: decision }));
  };

  const acceptAll = () => {
    const next: Record<string, 'accepted' | 'rejected'> = {};
    proposals.filter(isAcceptableAnswerFix).forEach((p) => {
      next[p.id] = 'accepted';
    });
    setDecisions(next);
  };

  const skipToReview = () => {
    onChange({
      ...state,
      answerReview: { proposals: [], decisions: {}, completed: true },
      phase: 'review',
    });
    onContinue();
  };

  const applyAndContinue = () => {
    const updated = applyAcceptedAnswerFixes(state, proposals, decisions);
    onChange({
      ...updated,
      answerReview: { proposals, decisions, completed: true },
      phase: 'review',
    });
    onContinue();
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black/40 backdrop-blur-sm p-4 pt-16">
      <Card
        className="mx-auto max-w-3xl border-[var(--border)] shadow-xl"
        data-testid="onboarding-answer-review-panel"
      >
        <CardHeader>
          <CardTitle className="text-xl">{uiString(lang, 'checkMyAnswers')}</CardTitle>
          <p className="text-sm text-[var(--muted)]">{uiString(lang, 'answerReviewIntro')}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> {uiString(lang, 'answerReviewReviewing')}
            </p>
          )}
          {!loading && fatal && (
            <div className="space-y-2 text-sm text-amber-800 dark:text-amber-200">
              <p>{uiString(lang, 'answerReviewUnavailable')}</p>
              {showDebugErrors && fatalDebug ? (
                <p className="font-mono text-xs text-[var(--muted)]">
                  {formatOnboardingDebugErrorLine(fatalDebug)}
                </p>
              ) : null}
            </div>
          )}
          {!loading && !fatal && proposals.length === 0 && (
            <p className="text-sm text-emerald-700">{uiString(lang, 'answerReviewNoIssues')}</p>
          )}
          {!loading &&
            proposals.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
              >
                <p className="font-medium">{p.fieldLabel}</p>
                <p className="mt-1 text-[var(--muted)]">{p.reason}</p>
                <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase text-[var(--muted)]">
                      {uiString(lang, 'answerReviewCurrent')}
                    </dt>
                    <dd className="break-words">
                      {formatAnswerReviewProposalValue(p.currentValue, p.field) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-[var(--muted)]">
                      {uiString(lang, 'answerReviewSuggested')}
                    </dt>
                    <dd className="break-words">
                      {formatAnswerReviewProposalValue(p.suggestedValue, p.field) || '—'}
                    </dd>
                  </div>
                </dl>
                {isAcceptableAnswerFix(p) ? (
                  <div className="mt-3 flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={decisions[p.id] === 'accepted' ? 'primary' : 'outline'}
                      onClick={() => decide(p.id, 'accepted')}
                    >
                      <Check className="mr-1 h-3 w-3" /> {uiString(lang, 'answerReviewAccept')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={decisions[p.id] === 'rejected' ? 'primary' : 'outline'}
                      onClick={() => decide(p.id, 'rejected')}
                    >
                      <X className="mr-1 h-3 w-3" /> {uiString(lang, 'answerReviewReject')}
                    </Button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[var(--muted)]" data-testid="answer-review-info-only">
                    {answerReviewText(lang, 'infoOnly')}
                  </p>
                )}
              </div>
            ))}
          <div className="flex flex-wrap gap-3 border-t pt-4">
            <Button variant="outline" className="min-h-11" onClick={onBack}>
              {uiString(lang, 'backToChat')}
            </Button>
            {!loading && fatal && (
              <Button type="button" variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
                {uiString(lang, 'answerReviewTryAgain')}
              </Button>
            )}
            {proposals.some(isAcceptableAnswerFix) && !fatal && (
              <Button
                type="button"
                variant="outline"
                onClick={acceptAll}
                data-testid="answer-review-accept-all"
              >
                {uiString(lang, 'answerReviewAcceptAll')}
              </Button>
            )}
            <Button
              type="button"
              className="min-h-11"
              disabled={loading || fatal}
              data-testid="answer-review-continue"
              onClick={() => {
                if (proposals.length === 0) {
                  skipToReview();
                  return;
                }
                applyAndContinue();
              }}
            >
              {uiString(lang, 'answerReviewContinue')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}