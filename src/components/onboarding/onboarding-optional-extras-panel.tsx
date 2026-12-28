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
      className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col justify-start overflow-x-hidden border-t border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="min-w-0 shrink-0 px-3 pb-2 pt-2 sm:px-4 sm:pt-3">
        <p className="text-sm font-medium leading-snug text-[var(--terminal-fg)] [overflow-wrap:anywhere]">
          {uiString(language, 'optionalExtrasTitle')}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--terminal-muted)] [overflow-wrap:anywhere]">
          {uiString(language, 'optionalExtrasHint')}
        </p>
      </div>
      {upgrade ? (
        <div
          className="mx-3 mb-2 min-w-0 max-w-full shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-3 sm:mx-4"
          role="alertdialog"
          aria-labelledby="optional-extra-upgrade-body"
        >
          <p
            id="optional-extra-upgrade-body"
            className="text-sm font-medium leading-relaxed text-[var(--terminal-fg)] [overflow-wrap:anywhere]"
          >
            {upgrade.body}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              className="min-h-11"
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
              className="min-h-11"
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
        className="min-h-0 min-w-0 flex-1 justify-start overflow-x-hidden overflow-y-auto overscroll-y-contain px-3 pb-1 sm:px-4"
      >
        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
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
                  'min-h-[4.5rem] gap-0.5 p-3 pr-10',
                  !row.allowed &&
                    !on &&
                    'border-dashed border-[var(--terminal-muted)] bg-[var(--surface)]',
                  !row.allowed && !on && 'opacity-100'
                )}
              >
                {on ? (
                  <span
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                    aria-hidden
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                ) : null}
                <p className="min-w-0 text-left text-sm font-semibold leading-snug text-[var(--terminal-fg)] [overflow-wrap:anywhere]">
                  {row.title}
                </p>
                <p className="min-w-0 text-left text-xs leading-relaxed text-[var(--terminal-muted)] [overflow-wrap:anywhere]">
                  {row.description}
                </p>
                <p
                  className={cn(
                    'mt-0.5 min-w-0 text-left text-[11px] leading-snug [overflow-wrap:anywhere]',
                    row.allowed
                      ? 'text-[var(--terminal-muted)]'
                      : 'text-[var(--terminal-fg)] opacity-80'
                  )}
                >
                  {row.planNote}
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <div
        data-testid="onboarding-optional-extras-actions"
        className="onboarding-optional-extras-actions shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:px-4 sm:py-3"
      >
        <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:flex-wrap">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full min-[400px]:w-auto min-[400px]:flex-1"
            disabled={disabled}
            data-testid="onboarding-optional-extras-skip"
            onClick={() =>
              onSubmit(applyOptionalExtrasSelection(state, []), OPTIONAL_EXTRAS_SKIP_TOKEN)
            }
          >
            {uiString(language, 'optionalExtrasSkip')}
          </Button>
          <Button
            type="button"
            className="min-h-11 w-full min-[400px]:w-auto min-[400px]:flex-1"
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