import type { OnboardingState } from './types';
import type { ProductDraftFields } from './types';
import { mergeOnboardingBrandImagesIntoState } from './onboarding-brand-image-merge';
import {
  analyzeProductImageMerge,
  logProductImageMergeDiagnostics,
} from './onboarding-launch-diagnostics';

export const ONBOARDING_BROWSER_IMAGE_PLACEHOLDER = '[stored-in-browser]';

function isBrowserImagePlaceholder(value: string | undefined): boolean {
  return !value?.trim() || value === ONBOARDING_BROWSER_IMAGE_PLACEHOLDER;
}

function mergeProductDraftImage(
  browser: ProductDraftFields | undefined,
  server: ProductDraftFields | undefined
): ProductDraftFields | undefined {
  if (!server) return browser;
  if (
    browser?.imageDataUrl &&
    isBrowserImagePlaceholder(server.imageDataUrl)
  ) {
    return { ...server, imageDataUrl: browser.imageDataUrl };
  }
  return server;
}

function mergeProductListImages(
  browserProducts: OnboardingState['products'],
  serverProducts: OnboardingState['products'],
  browserDraftImage?: string
): OnboardingState['products'] {
  const byId = new Map(browserProducts.map((p) => [p.localId, p]));
  return serverProducts.map((sp) => {
    const bp = byId.get(sp.localId);
    if (bp?.imageDataUrl && isBrowserImagePlaceholder(sp.imageDataUrl)) {
      return { ...sp, imageDataUrl: bp.imageDataUrl };
    }
    if (
      !bp &&
      sp.imageDataUrl === ONBOARDING_BROWSER_IMAGE_PLACEHOLDER &&
      browserDraftImage &&
      !isBrowserImagePlaceholder(browserDraftImage)
    ) {
      return { ...sp, imageDataUrl: browserDraftImage };
    }
    return sp;
  });
}

/**
 * Apply server/chat state updates while keeping secrets and blobs that only exist in the browser.
 * The server never re-supplies password, tokens, or product image data URLs after sanitization.
 */
export function mergeOnboardingStatePreservingBrowserFields(
  browserState: OnboardingState,
  serverState: OnboardingState
): OnboardingState {
  const merged = mergeOnboardingBrandImagesIntoState(serverState, browserState);
  const products = mergeProductListImages(
    browserState.products,
    merged.products,
    browserState.productDraft?.imageDataUrl
  );
  const productImageMerge = analyzeProductImageMerge(browserState, products);
  if (productImageMerge?.draftPhotoUnmatched) {
    logProductImageMergeDiagnostics(productImageMerge);
  }
  return {
    ...merged,
    password: browserState.password,
    accessToken: browserState.accessToken,
    refreshToken: browserState.refreshToken,
    products,
    productDraft: mergeProductDraftImage(browserState.productDraft, merged.productDraft),
  };
}