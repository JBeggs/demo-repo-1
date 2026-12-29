'use client';

import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { formatPlanCheckoutSummaryLines } from '@/config/plan-display';
import { asScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export function PlanCheckoutPriceBreakdown({
  planId,
  interval,
  lang,
  testId = 'plan-checkout-price-breakdown',
}: {
  planId: AiPlanId;
  interval: BillingInterval;
  lang: string;
  testId?: string;
}) {
  const scripted: ScriptedChatLang = asScriptedChatLang(lang);
  const { recurring, setup } = formatPlanCheckoutSummaryLines(planId, interval, scripted);
  return (
    <ul className="space-y-1 text-xs text-[var(--muted)]" data-testid={testId}>
      <li data-testid="plan-checkout-recurring">{recurring}</li>
      <li data-testid="plan-checkout-setup-fee">{setup}</li>
    </ul>
  );
}