'use client';

import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { ownerFetch } from '@/lib/owner/owner-fetch';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AiPlanId } from '@/config/ai-allowances';
import { planPublicLabel, formatPlanPriceLine } from '@/config/plan-display';
import {
  SETUP_FEE_ANNUAL_ZAR,
  SETUP_FEE_ZAR,
  planCheckoutPriceBreakdown,
} from '@/config/billing-checkout';
import { formatZarAmount } from '@/config/zar-format';
import { type BillingInterval, planCheckoutEligible } from '@/config/billing-checkout';
import { PlanBillingIntervalToggle } from '@/components/billing/plan-billing-interval-toggle';
import { startOwnerPlanCheckout } from '@/lib/client/plan-checkout-client';
import { fetchOwnerBillingPlan, type OwnerBillingPlan } from '@/lib/client/billing-plan-client';

type UsageResponse = {
  planId: AiPlanId;
  planLabel: string;
  planPriceZar: number;
  monthlyLimit: number;
  monthlyUsed: number;
  monthlyRemaining: number;
  creditBalance: number;
  totalRemaining: number;
  canConsume: boolean;
  creditPacks: { id: string; credits: number; priceZar: number; label: string }[];
  plans: { id: AiPlanId; label: string; monthlyEdits: number; priceZar: number }[];
};

export function AiUsageWidget() {
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState<AiPlanId | null>(null);
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [message, setMessage] = useState<string | null>(null);
  const [siteBilling, setSiteBilling] = useState<OwnerBillingPlan | null>(null);

  const refresh = useCallback(() => {
    void ownerFetch('/api/owner/ai-usage')
      .then((r) => r.json())
      .then((d) => {
        if (
          d &&
          typeof d.monthlyLimit === 'number' &&
          Array.isArray(d.creditPacks) &&
          Array.isArray(d.plans)
        ) {
          setUsage(d as UsageResponse);
          return;
        }
        setUsage(null);
      })
      .catch(() => setUsage(null));
    void fetchOwnerBillingPlan()
      .then((b) => setSiteBilling(b))
      .catch(() => setSiteBilling(null));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function upgradePlan(planId: AiPlanId) {
    if (!planCheckoutEligible(planId)) return;
    setUpgrading(planId);
    setMessage(null);
    try {
      const expected = planCheckoutPriceBreakdown(planId, billingInterval);
      const result = await startOwnerPlanCheckout({
        planId,
        interval: billingInterval,
      });
      if (
        typeof result.plan_recurring_zar === 'number' &&
        result.plan_recurring_zar !== expected.plan_recurring_zar
      ) {
        throw new Error(
          `Backend returned ${result.plan_recurring_zar} for recurring plan price; expected ${expected.plan_recurring_zar}.`
        );
      }
      if (
        typeof result.setup_fee_zar === 'number' &&
        result.setup_fee_zar !== expected.setup_fee_zar
      ) {
        throw new Error(
          `Backend returned ${result.setup_fee_zar} for setup fee; expected ${expected.setup_fee_zar}.`
        );
      }
      window.location.href = result.redirect_url;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Plan checkout failed');
    } finally {
      setUpgrading(null);
    }
  }

  async function buyPack(packId: string) {
    setBuying(packId);
    setMessage(null);
    try {
      const res = await ownerFetch('/api/owner/ai-credits/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId, provider: 'yoco' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Purchase failed');
      if (data.completed) {
        setMessage(data.message || `Added ${data.creditsAdded} credits`);
        refresh();
        return;
      }
      if (data.provider === 'yoco' && data.checkout_url) {
        window.location.href = data.checkout_url;
        return;
      }
      setMessage('Checkout started — complete payment in Yoco.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Purchase failed');
    } finally {
      setBuying(null);
    }
  }

  if (!usage) return null;

  const exhausted = !usage.canConsume;

  return (
    <Card
      id="owner-plan-upgrade"
      className={exhausted ? 'border-amber-500/60 bg-amber-500/5' : undefined}
    >
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          Site plan — {planPublicLabel(usage.planId)}
        </CardTitle>
        <p className="text-xs font-normal text-[var(--muted)]">
          Your site plan sets your monthly AI edit allowance. Credit packs are optional add-ons.
        </p>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {siteBilling?.pending_checkout ? (
          <p
            data-testid="owner-site-plan-pending"
            className="text-xs text-indigo-800 dark:text-indigo-200"
          >
            Payment pending for {planPublicLabel(siteBilling.pending_checkout.plan_id)} (
            {siteBilling.pending_checkout.interval}) — complete Yoco checkout or wait for
            confirmation.
          </p>
        ) : null}
        <div className="grid grid-cols-3 gap-2 text-center">
          <UsageStat label="Used this month" value={`${usage.monthlyUsed} / ${usage.monthlyLimit}`} />
          <UsageStat label="Monthly left" value={String(usage.monthlyRemaining)} />
          <UsageStat label="Credits" value={String(usage.creditBalance)} />
        </div>
        {exhausted && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200">
            You have used your monthly AI allowance. Upgrade your plan or buy credit packs to keep
            editing with Gemini.
          </p>
        )}
        <div data-testid="owner-plan-upgrade-section">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--foreground)]">Upgrade plan (Yoco)</p>
            <PlanBillingIntervalToggle
              value={billingInterval}
              onChange={setBillingInterval}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]" data-testid="owner-upgrade-setup-fee-hint">
            Paid plans include a {formatZarAmount(SETUP_FEE_ZAR)} once-off setup fee (
            {formatZarAmount(SETUP_FEE_ANNUAL_ZAR)} on annual billing, before Yoco checkout).
          </p>
          <div className="mt-2 flex flex-wrap gap-2" data-testid="owner-plan-upgrade-buttons">
            {usage.plans
              .filter((p) => planCheckoutEligible(p.id) && p.id !== usage.planId)
              .map((p) => (
                <Button
                  key={p.id}
                  size="sm"
                  variant="secondary"
                  disabled={upgrading !== null}
                  data-testid={`owner-upgrade-plan-${p.id}`}
                  onClick={() => void upgradePlan(p.id)}
                >
                  {planPublicLabel(p.id)} — {formatPlanPriceLine(p.id, billingInterval, 'en').split(', ')[1]}
                </Button>
              ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {usage.creditPacks.map((pack) => (
            <Button
              key={pack.id}
              size="sm"
              variant="outline"
              disabled={buying === pack.id}
              onClick={() => void buyPack(pack.id)}
              className="gap-1"
            >
              <Zap className="h-3 w-3" />
              {pack.label} — R{pack.priceZar}
            </Button>
          ))}
        </div>
        {message && <p className="text-xs text-[var(--muted)]">{message}</p>}
      </CardContent>
    </Card>
  );
}

function UsageStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-lg font-semibold text-[var(--foreground)]">{value}</p>
      <p className="text-xs text-[var(--muted)]">{label}</p>
    </div>
  );
}
