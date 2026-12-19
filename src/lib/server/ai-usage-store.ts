import { randomUUID } from 'node:crypto';
import { mockApiEnabled } from './mock-backend';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  aiUsageBackendEnabled,
  backendConsumeAiEdit,
  backendConsumeOnboardingAiEdit,
  backendGetAiUsage,
  backendMintOnboardingSession,
} from './ai-usage-backend';
import {
  localConsumeOneAiEdit,
  localGetCompanyAiUsage,
  localRefundAiEdit,
  localSaveCompanyAiUsage,
  localAddCredits,
} from './ai-usage-local';
import { assertVercelAiUsageBackend } from './serverless-persistence';
import { backendRefundAiEdit, backendRefundOnboardingAiEdit } from './ai-usage-backend';
import {
  backendRefundAmountsFromConsume,
  type BackendAiRefundAmounts,
} from './ai-usage-types';

export type { CompanyAiUsage, BackendAiUsageSnapshot } from './ai-usage-types';

export type AiEditReservation = {
  /** Idempotency key for backend consume/refund (UUID per AI request). */
  requestId: string;
  consumptionId: string;
  backendCommitted?: boolean;
  backendRefundAmounts?: BackendAiRefundAmounts;
  onboardingSessionToken?: string;
};
export {
  AiAllowanceExceededError,
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  allowanceExceededBody,
  companyUsageFromSnapshot,
} from './ai-usage-types';

export function usesBackendAiUsage(companyId: string, auth?: OwnerAiAuth): auth is OwnerAiAuth {
  return (
    aiUsageBackendEnabled() &&
    !mockApiEnabled() &&
    !companyId.startsWith('onboarding:') &&
    Boolean(auth?.accessToken && auth.companyId)
  );
}

export function usesBackendOnboardingAi(): boolean {
  return aiUsageBackendEnabled() && !mockApiEnabled();
}

export async function getCompanyAiUsage(
  companyId: string,
  auth?: OwnerAiAuth
): Promise<import('./ai-usage-types').CompanyAiUsage> {
  if (usesBackendAiUsage(companyId, auth)) {
    return backendGetAiUsage(auth);
  }
  assertVercelAiUsageBackend();
  return localGetCompanyAiUsage(companyId);
}

export async function saveCompanyAiUsage(
  usage: import('./ai-usage-types').CompanyAiUsage
): Promise<void> {
  if (aiUsageBackendEnabled() && !mockApiEnabled() && !usage.companyId.startsWith('onboarding:')) {
    return;
  }
  return localSaveCompanyAiUsage(usage);
}

/** Consume one edit on the backend (no refund — committed before Gemini). */
export async function reserveAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  _source: string,
  onboardingToken?: string
): Promise<AiEditReservation> {
  const requestId = randomUUID();
  if (usesBackendAiUsage(companyId, auth)) {
    const snap = await backendConsumeAiEdit(auth, 1, requestId);
    return {
      requestId,
      consumptionId: '',
      backendCommitted: true,
      backendRefundAmounts: backendRefundAmountsFromConsume(snap),
    };
  }
  if (usesBackendOnboardingAi() && onboardingToken) {
    const snap = await backendConsumeOnboardingAiEdit(onboardingToken, 1, requestId);
    return {
      requestId,
      consumptionId: '',
      backendCommitted: true,
      backendRefundAmounts: backendRefundAmountsFromConsume(snap),
      onboardingSessionToken: onboardingToken,
    };
  }
  assertVercelAiUsageBackend();
  const result = await localConsumeOneAiEdit(companyId, requestId);
  return { requestId, consumptionId: result.consumptionId, backendCommitted: false };
}

export async function refundAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string,
  backendCommitted?: boolean,
  backendRefundAmounts?: BackendAiRefundAmounts,
  onboardingSessionToken?: string,
  requestId?: string
): Promise<void> {
  if (usesBackendAiUsage(companyId, auth)) {
    if (backendCommitted && backendRefundAmounts) {
      await backendRefundAiEdit(auth, backendRefundAmounts, requestId);
    }
    return;
  }
  if (backendCommitted && backendRefundAmounts) {
    if (usesBackendOnboardingAi()) {
      const token =
        onboardingSessionToken ||
        (companyId.startsWith('onboarding:') ? companyId.slice('onboarding:'.length) : undefined);
      if (!token) {
        throw new Error('Onboarding AI refund requires session token.');
      }
      await backendRefundOnboardingAiEdit(token, backendRefundAmounts, requestId);
    }
    return;
  }
  if (!consumptionId) return;
  await localRefundAiEdit(companyId, consumptionId);
}

export async function mintOnboardingAiSessionToken(): Promise<string> {
  if (usesBackendOnboardingAi()) {
    return backendMintOnboardingSession();
  }
  assertVercelAiUsageBackend();
  return `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function addCredits(companyId: string, credits: number): Promise<void> {
  if (aiUsageBackendEnabled() && !mockApiEnabled()) {
    throw new Error('Credits are added by the billing webhook when AI_USAGE_BACKEND is enabled');
  }
  await localAddCredits(companyId, credits);
}