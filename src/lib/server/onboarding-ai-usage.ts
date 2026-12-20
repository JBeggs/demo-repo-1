import type { AiUsageStatus } from './ai-usage-types';
import { reserveAiEdit, type AiEditReservation } from './ai-usage-store';
import {
  getOrCreateOnboardingAiToken,
  refundAfterAiFailureOrRethrow,
  refundReservedAiReservation,
} from './ai-usage-guard';
import { onboardingBrandImageAllowanceStatus } from './onboarding-ai-usage-status';

export type OnboardingImageEditReservation =
  | { allowed: true; status: AiUsageStatus; usageKey: string }
  | { allowed: false; status: AiUsageStatus; usageKey: string };

/** Check allowance only — logo/banner consume on successful generation. */
export async function assertOnboardingBrandImageEditAllowed(): Promise<OnboardingImageEditReservation> {
  const { usageKey, status } = await onboardingBrandImageAllowanceStatus();
  if (!status.canConsume) {
    return { allowed: false, status, usageKey };
  }
  return { allowed: true, status, usageKey };
}

/** Commit one edit after images were produced (idempotent per generation attempt). */
export async function commitOnboardingBrandImageEdit(
  usageKey: string
): Promise<AiEditReservation> {
  const token = await getOrCreateOnboardingAiToken();
  return reserveAiEdit(usageKey, undefined, 'onboarding_brand_image', token);
}

export async function refundOnboardingBrandImageEdit(
  usageKey: string,
  reservation: AiEditReservation
): Promise<void> {
  if (!reservation.backendCommitted && !reservation.consumptionId) return;
  await refundReservedAiReservation(usageKey, undefined, reservation);
}

export async function refundOnboardingBrandImageEditAfterFailure(
  usageKey: string,
  reservation: AiEditReservation,
  aiErr: unknown
): Promise<never> {
  return refundAfterAiFailureOrRethrow(usageKey, undefined, reservation, aiErr);
}

export async function ensureOnboardingAiSessionToken(): Promise<string> {
  return getOrCreateOnboardingAiToken();
}