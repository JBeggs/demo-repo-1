import type { SiteResetProgressStep } from '@/lib/server/site-reset-progress';

export const SITE_RESET_UI_STEPS: SiteResetProgressStep[] = [
  'claiming',
  'removing_products',
  'clearing_setup',
  'publishing',
  'waiting_vercel',
];

export function siteResetStepsForUi(removeProducts: boolean): SiteResetProgressStep[] {
  return SITE_RESET_UI_STEPS.filter(
    (step) => step !== 'removing_products' || removeProducts
  );
}

const STEP_LABELS: Record<SiteResetProgressStep, string> = {
  claiming: 'Recording your approved reset',
  removing_products: 'Removing products from your catalog',
  clearing_setup: 'Clearing your site setup',
  publishing: 'Publishing reset configuration to your repository',
  waiting_vercel:
    'Rebuilding your site on Vercel (this usually takes a couple of minutes)',
  complete: 'Your site is ready for fresh setup',
  failed: 'Reset failed',
};

export function siteResetStepLabel(
  step: SiteResetProgressStep,
  opts?: { publishCommitSha?: string | null }
): string {
  const base = STEP_LABELS[step];
  if (step === 'publishing' && opts?.publishCommitSha?.trim()) {
    const short = opts.publishCommitSha.trim().slice(0, 7);
    return `${base} (${short})`;
  }
  return base;
}

export function siteResetStepStatus(
  step: SiteResetProgressStep,
  active: SiteResetProgressStep,
  removeProducts: boolean,
  opts?: {
    publishCommitSha?: string | null;
    executedSteps?: SiteResetProgressStep[] | null;
  }
): 'complete' | 'current' | 'upcoming' {
  const order = siteResetStepsForUi(removeProducts);
  const executed = opts?.executedSteps ?? [];

  if (executed.includes(step)) return 'complete';
  if (step === active && active !== 'failed' && active !== 'complete') return 'current';

  if (active === 'failed' || active === 'complete') {
    return 'upcoming';
  }

  const activeIndex = order.indexOf(active);
  const stepIndex = order.indexOf(step);
  if (activeIndex < 0 || stepIndex < 0) return 'upcoming';
  if (stepIndex < activeIndex && opts?.publishCommitSha && step === 'publishing') {
    return 'complete';
  }
  return 'upcoming';
}