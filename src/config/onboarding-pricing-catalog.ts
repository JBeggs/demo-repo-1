import {
  AI_CREDIT_PACKS,
  AI_PLANS,
  type AiPlanId,
  getCreditPack,
} from './ai-allowances';
import { PLAN_FEATURES } from './plan-features';
import { SETUP_FEE_ZAR, setupFeeZarForPlan } from './billing-checkout';
import { SITE_RESET_PRICING_COPY } from './site-reset';
import { newsPlanGentleMention } from '@/lib/i18n/onboarding-pricing-copy';
import { customDomainPlanIncludesNote } from '@/lib/i18n/custom-domain-pricing-copy';

const start = PLAN_FEATURES.start;
const grow = PLAN_FEATURES.grow;

/** Billable or plan-gated capabilities referenced during onboarding. */
export type OnboardingPricingFeatureId =
  | 'ai_chat_and_edits'
  | 'ai_image_generation'
  | 'plan_start'
  | 'plan_grow'
  | 'plan_business'
  | 'plan_news'
  | 'credit_pack'
  | 'online_payments'
  | 'custom_domain'
  | 'newsletter_booking'
  | 'site_reset_after_launch';

export type PricingCatalogEntry = {
  id: OnboardingPricingFeatureId;
  label: string;
  /** Undefined = no price in repo — mention qualitatively only. */
  priceZarMonthly?: number;
  planId?: AiPlanId;
  creditPackId?: string;
  configured: boolean;
  gentleMention: string;
};

const planMention = (planId: AiPlanId): string => {
  const plan = AI_PLANS[planId];
  const setup =
    setupFeeZarForPlan(planId, 'monthly') > 0
      ? ` R${setupFeeZarForPlan(planId, 'monthly')} once-off setup fee (R${setupFeeZarForPlan(planId, 'annual')} on annual billing).`
      : '';
  return `${plan.label} plan — R${plan.priceZar}/month (${plan.monthlyEdits} AI edits/month).${setup}`;
};

const paidSetupNote = `Paid plans include a R${SETUP_FEE_ZAR} once-off setup fee (R${setupFeeZarForPlan('start', 'annual')} on annual billing). Free plan has no setup fee.`;

/** Prices and allowances from src/config/ai-allowances.ts only. */
export const ONBOARDING_PRICING_CATALOG: Record<OnboardingPricingFeatureId, PricingCatalogEntry> = {
  ai_chat_and_edits: {
    id: 'ai_chat_and_edits',
    label: 'AI assistant edits',
    priceZarMonthly: AI_PLANS.free.priceZar,
    planId: 'free',
    configured: true,
    gentleMention: `You get ${AI_PLANS.free.monthlyEdits} free AI-assisted edits each month on the Free plan. Paid plans add more (Start R${AI_PLANS.start.priceZar}, Grow R${AI_PLANS.grow.priceZar}, Business R${AI_PLANS.business.priceZar} per month). ${paidSetupNote}`,
  },
  ai_image_generation: {
    id: 'ai_image_generation',
    label: 'AI logo & banner images',
    priceZarMonthly: AI_PLANS.free.priceZar,
    planId: 'free',
    configured: true,
    gentleMention: `Each AI image generation uses one of your monthly AI edits (${AI_PLANS.free.monthlyEdits} free on Free). Need more? ${planMention('start')} or buy credit packs from R${AI_CREDIT_PACKS[0].priceZar}.`,
  },
  plan_start: {
    id: 'plan_start',
    label: AI_PLANS.start.label,
    priceZarMonthly: AI_PLANS.start.priceZar,
    planId: 'start',
    configured: true,
    gentleMention: planMention('start'),
  },
  plan_grow: {
    id: 'plan_grow',
    label: AI_PLANS.grow.label,
    priceZarMonthly: AI_PLANS.grow.priceZar,
    planId: 'grow',
    configured: true,
    gentleMention: planMention('grow'),
  },
  plan_business: {
    id: 'plan_business',
    label: AI_PLANS.business.label,
    priceZarMonthly: AI_PLANS.business.priceZar,
    planId: 'business',
    configured: true,
    gentleMention: planMention('business'),
  },
  plan_news: {
    id: 'plan_news',
    label: AI_PLANS.news.label,
    priceZarMonthly: AI_PLANS.news.priceZar,
    planId: 'news',
    configured: true,
    gentleMention: newsPlanGentleMention('en'),
  },
  credit_pack: {
    id: 'credit_pack',
    label: 'Extra AI credits',
    configured: true,
    gentleMention: `Credit packs: ${AI_CREDIT_PACKS.map((p) => `${p.label} R${p.priceZar}`).join(', ')}.`,
  },
  online_payments: {
    id: 'online_payments',
    label: 'Online checkout (Yoco)',
    priceZarMonthly: start.priceZarMonthly,
    planId: 'start',
    configured: true,
    gentleMention: `Online card checkout needs the Start plan — R${start.priceZarMonthly}/month includes your own custom domain and **Yoco** card payments. Free sites use WhatsApp/email enquiries instead. You will create your own Yoco merchant account and add keys after signup (not in this chat).`,
  },
  custom_domain: {
    id: 'custom_domain',
    label: 'Custom domain',
    priceZarMonthly: start.priceZarMonthly,
    planId: 'start',
    configured: true,
    gentleMention: `A custom domain is included on Start — R${start.priceZarMonthly}/month (Free sites use a your-site.vercel.app address until then). ${customDomainPlanIncludesNote('en')}`,
  },
  newsletter_booking: {
    id: 'newsletter_booking',
    label: 'Optional Cal.com & Courier Guy (Grow plan)',
    priceZarMonthly: grow.priceZarMonthly,
    planId: 'grow',
    configured: true,
    gentleMention: `Newsletter sign-up is on every plan when you opt in during setup. Cal.com and Courier Guy are optional add-ons you turn on in setup and connect in settings — they need the Grow plan (R${grow.priceZarMonthly}/month, up to ${grow.maxProducts} products). Nothing is enabled by default.`,
  },
  site_reset_after_launch: {
    id: 'site_reset_after_launch',
    label: 'Site reset after launch',
    configured: true,
    gentleMention: `${SITE_RESET_PRICING_COPY}. Only if you have already launched and want to rebuild design and setup from scratch.`,
  },
};

export function catalogEntry(id: OnboardingPricingFeatureId): PricingCatalogEntry {
  return ONBOARDING_PRICING_CATALOG[id];
}

export function creditPackMention(packId: string): string | null {
  const pack = getCreditPack(packId);
  if (!pack) return null;
  return `${pack.label} — R${pack.priceZar} once-off`;
}

export const FEATURES_NOT_PRICED_IN_REPO: OnboardingPricingFeatureId[] = (
  Object.values(ONBOARDING_PRICING_CATALOG) as PricingCatalogEntry[]
)
  .filter((e) => !e.configured || e.priceZarMonthly === undefined)
  .map((e) => e.id);