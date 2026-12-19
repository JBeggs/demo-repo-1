import { randomUUID } from 'crypto';
import { assertCanAddProducts, buildProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { productLimitUserMessageLocalized } from '@/lib/i18n/onboarding-assistant-copy';
import { uiString } from '@/lib/i18n/onboarding-ui';
import type { DraftProduct, OnboardingState, ProductCollectStep } from './types';

export const PRODUCTS_ADD_LATER_OPTION = "I'll add products later";
export const PRODUCTS_ADD_ANOTHER_OPTION = 'Add another product';
export const PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION = 'Use this description';

const SERVICE_HINT =
  /service|consult|book|appointment|salon|therapy|coaching|repair|install|design/i;

export function isServiceOffering(state: OnboardingState): boolean {
  const text = `${state.whatYouSell || ''} ${state.description || ''}`;
  return SERVICE_HINT.test(text);
}

export function buildDescriptionDraft(state: OnboardingState, productName: string): string {
  const lang = state.chatLanguage || 'en';
  const topic = state.whatYouSell?.trim() || 'what you offer';
  const key = isServiceOffering(state)
    ? 'productDescriptionDraftService'
    : 'productDescriptionDraftRetail';
  return uiString(lang, key).replace('{product}', productName).replace('{topic}', topic);
}

export function isProductsPhaseComplete(state: OnboardingState): boolean {
  if (state.productsSkipped) return true;
  if (state.productDraft && Object.keys(state.productDraft).length > 0) return false;
  const step = state.productCollectStep;
  if (step && step !== undefined) return false;
  if (state.products.some((p) => p.confirmed && p.name?.trim())) return true;
  return false;
}

export function productsNeedIntro(state: OnboardingState): boolean {
  return !state.productsSkipped && !state.productCollectStep && state.products.length === 0;
}

export function draftProductFromState(state: OnboardingState): NonNullable<OnboardingState['productDraft']> {
  return { ...(state.productDraft || {}) };
}

export function finalizeDraftAsProduct(
  draft: NonNullable<OnboardingState['productDraft']>
): DraftProduct | null {
  if (!draft.name?.trim() || !draft.price?.trim() || !draft.description?.trim()) return null;
  return {
    localId: randomUUID(),
    name: draft.name.trim(),
    price: draft.price.trim(),
    description: draft.description.trim(),
    categoryName: draft.categoryName?.trim() || undefined,
    imageDataUrl: draft.imageDataUrl,
    stockNote: draft.stockNote,
    variantsNote: draft.variantsNote,
    confirmed: true,
  };
}

export function activeProductStep(state: OnboardingState): ProductCollectStep {
  return state.productCollectStep || 'intro';
}


/** Owner-entered products only — used at publish time. */
export function ownerProductsForPublish(state: OnboardingState): DraftProduct[] {
  return state.products.filter((p) => p.confirmed && p.name?.trim());
}

export function onboardingProductLimitMessage(state: OnboardingState): string | null {
  const planId = state.billingPlanId || 'free';
  const count = state.products.filter((p) => p.confirmed && p.name?.trim()).length;
  const block = assertCanAddProducts(planId, count, 1);
  if (!block) return null;
  const snapshot = buildProductLimitSnapshot(planId, count);
  const upgradeLimit = block.upgradeLimit;
  const upgrade =
    block.upgradePlanId && upgradeLimit !== undefined
      ? { id: block.upgradePlanId, limit: upgradeLimit }
      : undefined;
  return productLimitUserMessageLocalized(state.chatLanguage, snapshot, upgrade);
}