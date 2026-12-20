import type { OnboardingState } from './types';
import { ONBOARDING_BROWSER_IMAGE_PLACEHOLDER } from './onboarding-browser-owned-state';

export type LaunchCredentialSource =
  | 'request_body'
  | 'in_memory'
  | 'persisted'
  | 'server_draft'
  | 'none';

export type LaunchCredentialPresence = {
  present: boolean;
  lengthGt0?: boolean;
  sources: Partial<Record<LaunchCredentialSource, boolean>>;
  effectiveSource: LaunchCredentialSource;
};

export type LaunchProductImageFlags = {
  productCount: number;
  realImageCount: number;
  placeholderImageCount: number;
  draftImagePresent: boolean;
};

export type LaunchProductImageMergeFlags = {
  draftPhotoUnmatched: boolean;
  placeholderProductsAfterMerge: number;
};

export type OnboardingLaunchDiagnosticsFlags = {
  step: string;
  failureReason?: string;
  ownerEmail: LaunchCredentialPresence;
  password: LaunchCredentialPresence;
  accessToken: LaunchCredentialPresence;
  refreshToken: LaunchCredentialPresence;
  products: LaunchProductImageFlags;
  productImageMerge?: LaunchProductImageMergeFlags;
};

export type AnswerReviewAcceptDiagnostics = {
  step: 'answer_review_accept';
  proposalId: string;
  field: string;
  applied: boolean;
  reason?: string;
};

function presence(value: string | undefined): { present: boolean; lengthGt0: boolean } {
  const len = value?.length ?? 0;
  return { present: len > 0, lengthGt0: len > 0 };
}

function emailPresent(value: string | undefined): boolean {
  return Boolean(value?.trim());
}

function sourceFlags(input: {
  requestBody?: string;
  inMemory?: string;
  persisted?: string;
  serverDraft?: string;
}): Partial<Record<LaunchCredentialSource, boolean>> {
  const flags: Partial<Record<LaunchCredentialSource, boolean>> = {};
  if (presence(input.requestBody).present) flags.request_body = true;
  if (presence(input.inMemory).present) flags.in_memory = true;
  if (presence(input.persisted).present) flags.persisted = true;
  if (presence(input.serverDraft).present) flags.server_draft = true;
  return flags;
}

function effectiveCredentialSource(
  mergedPresent: boolean,
  flags: Partial<Record<LaunchCredentialSource, boolean>>
): LaunchCredentialSource {
  if (!mergedPresent) return 'none';
  if (flags.in_memory) return 'in_memory';
  if (flags.request_body) return 'request_body';
  if (flags.persisted) return 'persisted';
  if (flags.server_draft) return 'server_draft';
  return 'none';
}

export function isRealProductImageDataUrl(value: string | undefined): boolean {
  if (!value?.trim()) return false;
  if (value === ONBOARDING_BROWSER_IMAGE_PLACEHOLDER) return false;
  return value.startsWith('data:image') || /^https?:\/\//i.test(value);
}

export function productImageFlags(state: OnboardingState): LaunchProductImageFlags {
  const products = state.products || [];
  let realImageCount = 0;
  let placeholderImageCount = 0;
  for (const p of products) {
    if (isRealProductImageDataUrl(p.imageDataUrl)) realImageCount += 1;
    else placeholderImageCount += 1;
  }
  const draft = state.productDraft?.imageDataUrl;
  return {
    productCount: products.length,
    realImageCount,
    placeholderImageCount,
    draftImagePresent: isRealProductImageDataUrl(draft),
  };
}

export function buildOnboardingLaunchDiagnostics(input: {
  step: string;
  merged: OnboardingState;
  requestBody?: OnboardingState;
  inMemory?: OnboardingState;
  persisted?: OnboardingState;
  serverDraft?: OnboardingState;
  productImageMerge?: LaunchProductImageMergeFlags;
  failureReason?: string;
}): OnboardingLaunchDiagnosticsFlags {
  const rb = input.requestBody;
  const mem = input.inMemory;
  const persisted = input.persisted;
  const draft = input.serverDraft;
  const merged = input.merged;

  const passwordFlags = sourceFlags({
    requestBody: rb?.password,
    inMemory: mem?.password,
    persisted: persisted?.password,
    serverDraft: draft?.password,
  });
  const passwordMerged = presence(merged.password);
  const tokenFlags = sourceFlags({
    requestBody: rb?.accessToken,
    inMemory: mem?.accessToken,
    persisted: persisted?.accessToken,
    serverDraft: draft?.accessToken,
  });
  const refreshFlags = sourceFlags({
    requestBody: rb?.refreshToken,
    inMemory: mem?.refreshToken,
    persisted: persisted?.refreshToken,
    serverDraft: draft?.refreshToken,
  });
  const emailFlags = {
    request_body: emailPresent(rb?.email),
    in_memory: emailPresent(mem?.email),
    persisted: emailPresent(persisted?.email),
    server_draft: emailPresent(draft?.email),
  };

  return {
    step: input.step,
    failureReason: input.failureReason,
    ownerEmail: {
      present: emailPresent(merged.email),
      sources: emailFlags,
      effectiveSource: emailPresent(merged.email)
        ? emailFlags.in_memory
          ? 'in_memory'
          : emailFlags.request_body
            ? 'request_body'
            : emailFlags.persisted
              ? 'persisted'
              : emailFlags.server_draft
                ? 'server_draft'
                : 'none'
        : 'none',
    },
    password: {
      present: passwordMerged.present,
      lengthGt0: passwordMerged.lengthGt0,
      sources: passwordFlags,
      effectiveSource: effectiveCredentialSource(passwordMerged.present, passwordFlags),
    },
    accessToken: {
      present: presence(merged.accessToken).present,
      sources: tokenFlags,
      effectiveSource: effectiveCredentialSource(presence(merged.accessToken).present, tokenFlags),
    },
    refreshToken: {
      present: presence(merged.refreshToken).present,
      sources: refreshFlags,
      effectiveSource: effectiveCredentialSource(
        presence(merged.refreshToken).present,
        refreshFlags
      ),
    },
    products: productImageFlags(merged),
    productImageMerge: input.productImageMerge,
  };
}

export function launchAuthenticationFailureReason(
  diag: OnboardingLaunchDiagnosticsFlags
): string {
  if (!diag.ownerEmail.present) return 'owner_email_missing';
  const hasPassword = Boolean(diag.password.lengthGt0);
  const hasToken = diag.accessToken.present;
  if (!hasPassword && !hasToken) return 'password_and_token_missing';
  if (!hasPassword && hasToken) return 'password_missing_access_token_present';
  if (hasPassword && !hasToken) return 'password_present_no_session_token';
  return 'credentials_present';
}

export function formatLaunchDiagnosticsForHumans(diag: OnboardingLaunchDiagnosticsFlags): string {
  const pwSources = formatSourceList(diag.password.sources);
  const tokenSources = formatSourceList(diag.accessToken.sources);
  const lines = [
    `step=${diag.step}`,
    diag.failureReason ? `reason=${diag.failureReason}` : undefined,
    `ownerEmail: ${diag.ownerEmail.present ? `present (${diag.ownerEmail.effectiveSource})` : 'missing'}`,
    `password: ${diag.password.lengthGt0 ? `present (${diag.password.effectiveSource})` : `missing${pwSources ? `; saw: ${pwSources}` : ''}`}`,
    `accessToken: ${diag.accessToken.present ? `present (${diag.accessToken.effectiveSource})` : `missing${tokenSources ? `; saw: ${tokenSources}` : ''}`}`,
    `refreshToken: ${diag.refreshToken.present ? `present (${diag.refreshToken.effectiveSource})` : 'missing'}`,
    `products: count=${diag.products.productCount} realImages=${diag.products.realImageCount} placeholders=${diag.products.placeholderImageCount} draftImage=${diag.products.draftImagePresent}`,
    diag.productImageMerge?.draftPhotoUnmatched
      ? `productImageMerge: draft photo could not be matched to a saved product (placeholders after merge=${diag.productImageMerge.placeholderProductsAfterMerge})`
      : undefined,
  ].filter(Boolean);
  return lines.join(' · ');
}

function formatSourceList(sources: Partial<Record<LaunchCredentialSource, boolean>>): string {
  const keys = (Object.keys(sources) as LaunchCredentialSource[]).filter((k) => sources[k]);
  return keys.length ? keys.join(', ') : '';
}

/** One JSON line for Vercel / browser consoles — flags only, no secrets. */
export function logOnboardingLaunchDiagnostics(diag: OnboardingLaunchDiagnosticsFlags): void {
  console.info('[onboarding/launch-diagnostics]', JSON.stringify(diag));
}

export function logAnswerReviewAcceptDiagnostics(diag: AnswerReviewAcceptDiagnostics): void {
  console.info('[onboarding/answer-review-accept]', JSON.stringify(diag));
}

export function logProductImageMergeDiagnostics(flags: LaunchProductImageMergeFlags): void {
  console.info('[onboarding/product-image-merge]', JSON.stringify(flags));
}

export function analyzeProductImageMerge(
  browserState: OnboardingState,
  mergedProducts: OnboardingState['products']
): LaunchProductImageMergeFlags | undefined {
  const draftImage = browserState.productDraft?.imageDataUrl;
  if (!isRealProductImageDataUrl(draftImage)) return undefined;
  const products = mergedProducts || [];
  const placeholderProductsAfterMerge = products.filter(
    (p) => p.imageDataUrl === ONBOARDING_BROWSER_IMAGE_PLACEHOLDER || !p.imageDataUrl?.trim()
  ).length;
  const draftUsed = products.some((p) => p.imageDataUrl === draftImage);
  if (placeholderProductsAfterMerge > 0 && !draftUsed) {
    return { draftPhotoUnmatched: true, placeholderProductsAfterMerge };
  }
  return undefined;
}