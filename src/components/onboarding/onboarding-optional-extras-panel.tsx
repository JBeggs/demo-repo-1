'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import type { AiPlanId } from '@/config/ai-allowances';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import { wizardChoiceCardClass } from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  applyOptionalExtrasSelection,
  offeredOptionalExtras,
  OPTIONAL_EXTRAS_CONTINUE_TOKEN,
  OPTIONAL_EXTRAS_SKIP_TOKEN,
  selectedOptionalExtraIds,
  syncOptionalExtrasSelectionDraft,
} from '@/lib/onboarding/optional-extras';
import {
  planSwitchButtonLabel,
  planUpgradeMessage,
} from '@/lib/onboarding/onboarding-plan-selection';
import type { OnboardingState } from '@/lib/onboarding/types';

export function OnboardingOptionalExtrasPanel({
  state,
  language,
  disabled,
  onSubmit,
  onPlanChange,
  onDraftChange,
}: {
  state: OnboardingState;
  language: string;
  disabled?: boolean;
  onSubmit: (nextState: OnboardingState, outboundToken: string) => void;
  onPlanChange: (planId: AiPlanId) => void;
  onDraftChange: (nextState: OnboardingState) => void;
}) {
  const rows = useMemo(() => offeredOptionalExtras(state), [state]);
  const hydrated = useMemo(() => selectedOptionalExtraIds(state), [state]);
  const [selected, setSelected] = useState<FeatureConsentId[]>(hydrated);
  const [upgrade, setUpgrade] = useState<{
    featureId: FeatureConsentId;
    requiredPlan: AiPlanId;
    body: string;
  } | null>(null);

  useEffect(() => {
    setSelected(hydrated);
  }, [hydrated]);

  const publishDraft = (ids: FeatureConsentId[]) => {
    const next = syncOptionalExtrasSelectionDraft(state, ids);
    onDraftChange(next);
  };

  const toggle = (id: FeatureConsentId, allowed: boolean) => {
    if (!allowed) {
      const current = (state.billingPlanId || 'free') as AiPlanId;
      const msg = planUpgradeMessage(language, id, current);
      setUpgrade({ featureId: id, requiredPlan: msg.requiredPlan, body: msg.body });
      return;
    }
    setSelected((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      publishDraft(next);
      return next;
    });
  };

  const lastRowId = rows[rows.length - 1]?.id;
  const extrasScrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = extrasScrollRef.current;
    if (el) el.scrollTop = 0;
  }, []);

  return (
    <div
      data-testid="onboarding-optional-extras"
      className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-x-hidden border-t border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="min-w-0 shrink-0 px-3 pb-2 pt-3 sm:px-4">
        <p className="text-sm font-medium text-[var(--foreground)] [overflow-wrap:anywhere]">
          {uiString(language, 'optionalExtrasTitle')}
        </p>
        <p className="mt-1 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
          {uiString(language, 'optionalExtrasHint')}
        </p>
      </div>
      {upgrade ? (
        <div
          className="mx-3 mb-2 min-w-0 max-w-full rounded-xl border border-amber-300 bg-amber-50/90 px-3 py-3 dark:border-amber-800 dark:bg-amber-950/40 sm:mx-4 sm:px-4"
          role="alertdialog"
          aria-labelledby="optional-extra-upgrade-body"
        >
          <p
            id="optional-extra-upgrade-body"
            className="text-sm font-medium text-amber-950 [overflow-wrap:anywhere] dark:text-amber-100"
          >
            {upgrade.body}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              data-testid="optional-extra-plan-upgrade-confirm"
              onClick={() => {
                const planId = upgrade.requiredPlan;
                onPlanChange(planId);
                const nextSelected = selected.includes(upgrade.featureId)
                  ? selected
                  : [...selected, upgrade.featureId];
                setSelected(nextSelected);
                publishDraft(nextSelected);
                setUpgrade(null);
              }}
            >
              {planSwitchButtonLabel(language, upgrade.requiredPlan)}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="optional-extra-plan-upgrade-stay"
              onClick={() => setUpgrade(null)}
            >
              {uiString(language, 'planUpgradeStay')}
            </Button>
          </div>
        </div>
      ) : null}
      <div
        ref={extrasScrollRef}
        data-testid="onboarding-optional-extras-scroll"
        className="min-h-[11rem] min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-3 pb-2 sm:px-4"
      >
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          {rows.map((row) => {
            const on = selected.includes(row.id);
            return (
              <button
                key={row.id}
                type="button"
                data-testid={`onboarding-optional-extra-${row.id}`}
                data-optional-extra-last={row.id === lastRowId ? 'true' : undefined}
                disabled={disabled}
                aria-pressed={on}
                onClick={() => toggle(row.id, row.allowed)}
                className={cn(
                  wizardChoiceCardClass(on, disabled),
                  'p-3',
                  !row.allowed &&
                    !on &&
                    'border-dashed border-amber-500/90 bg-amber-50/50 dark:border-amber-600 dark:bg-amber-950/25', // ui-styling-allow
                  !row.allowed && !on && 'opacity-100'
                )}
              >
                {on ? (
                  <span
                    className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                    aria-hidden
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                ) : null}
                <p className="min-w-0 text-sm font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
                  {row.title}
                </p>
                <p className="mt-1 min-w-0 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                  {row.description}
                </p>
                <p
                  className={cn(
                    'mt-1 min-w-0 text-[10px] [overflow-wrap:anywhere]',
                    row.allowed ? 'text-[var(--muted)]' : 'text-amber-950/85 dark:text-amber-100/90'
                  )}
                >
                  {row.planNote}
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <div className="sticky bottom-0 z-10 shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[0_-6px_20px_-10px_rgba(15,23,42,0.15)] dark:shadow-[0_-6px_20px_-10px_rgba(0,0,0,0.55)]">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled}
            onClick={() =>
              onSubmit(applyOptionalExtrasSelection(state, []), OPTIONAL_EXTRAS_SKIP_TOKEN)
            }
          >
            {uiString(language, 'optionalExtrasSkip')}
          </Button>
          <Button
            type="button"
            className="min-h-11"
            data-testid="onboarding-optional-extras-continue"
            disabled={disabled}
            onClick={() =>
              onSubmit(
                applyOptionalExtrasSelection(state, selected),
                OPTIONAL_EXTRAS_CONTINUE_TOKEN
              )
            }
          >
            {uiString(language, 'optionalExtrasContinue')}
          </Button>
        </div>
      </div>
    </div>
  );
}