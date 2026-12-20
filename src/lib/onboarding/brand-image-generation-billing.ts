import type { OnboardingState } from './types';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { uiString } from '@/lib/i18n/onboarding-ui';

/** True when this run should reserve/commit an AI edit and record a paid extra. */
export function brandImageGenerationChargesUsage(
  state: OnboardingState,
  kind: 'logo' | 'banner'
): boolean {
  if (kind === 'logo' && state.logoDescribeRegenerate) return true;
  if (kind === 'banner' && state.bannerDescribeRegenerate) return true;
  if (kind === 'logo' && state.brandImageGenerationCompleted?.logo) return true;
  if (kind === 'banner' && state.brandImageGenerationCompleted?.banner) return true;
  return false;
}

export function brandImageFreeUsageKey(kind: 'logo' | 'banner'): string {
  return `free:${kind}`;
}

export function isBrandImageFreeUsageKey(usageKey: string | undefined): boolean {
  return Boolean(usageKey?.startsWith('free:'));
}

type BrandImageUsageJob = {
  chargesUsage?: boolean;
  usageKey?: string;
};

/** Whether this cursor job should bill / show paid regeneration copy (usageKey wins when chargesUsage is omitted). */
export function brandImageJobChargesUsage(job?: BrandImageUsageJob | null): boolean {
  if (!job) return true;
  if (job.chargesUsage === false) return false;
  if (job.chargesUsage === true) return true;
  if (isBrandImageFreeUsageKey(job.usageKey)) return false;
  return Boolean(job.usageKey?.length);
}

export function brandImageGenerationDoneChargesUsage(params: {
  chargesUsage?: boolean;
  job?: BrandImageUsageJob;
}): boolean {
  if (params.chargesUsage === true || params.chargesUsage === false) {
    return params.chargesUsage;
  }
  return brandImageJobChargesUsage(params.job);
}

export function markBrandImageGenerationCompleted(
  state: OnboardingState,
  kind: 'logo' | 'banner'
): OnboardingState {
  const completed = { ...(state.brandImageGenerationCompleted ?? {}) };
  if (kind === 'logo') completed.logo = true;
  else completed.banner = true;
  return { ...state, brandImageGenerationCompleted: completed };
}

export function brandImageGenerationPricingNote(
  language: string | undefined,
  chargesUsage: boolean
): string {
  const lang = asScriptedChatLang(language);
  return uiString(lang, chargesUsage ? 'brandImagePricingNotePaid' : 'brandImagePricingNoteFree');
}