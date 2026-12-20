import { cookies } from 'next/headers';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  AiAllowanceExceededError,
  allowanceExceededBody,
  mintOnboardingAiSessionToken,
  refundAiEdit,
  reserveAiEdit,
  usesBackendOnboardingAi,
  type AiEditReservation,
} from './ai-usage-store';
import type { BackendAiRefundAmounts } from './ai-usage-types';
import { combineAiFailureWithRefund } from './ai-usage-refund-failure';

const ONBOARDING_AI_COOKIE = 'sb_ai_session_token';

export async function getOrCreateOnboardingAiToken(): Promise<string> {
  const jar = await cookies();
  let token = jar.get(ONBOARDING_AI_COOKIE)?.value;
  if (!token) {
    token = await mintOnboardingAiSessionToken();
    jar.set(ONBOARDING_AI_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    });
  }
  return token;
}

export async function onboardingAiUsageKey(): Promise<string> {
  const token = await getOrCreateOnboardingAiToken();
  return usesBackendOnboardingAi() ? `onboarding:${token}` : `session:${token}`;
}

export function ownerAiAuth(owner: {
  accessToken: string;
  companyId: string;
}): OwnerAiAuth {
  return { accessToken: owner.accessToken, companyId: owner.companyId };
}

export async function reserveOwnerAiEdit(
  auth: OwnerAiAuth,
  source: string
): Promise<AiEditReservation> {
  return reserveAiEdit(auth.companyId, auth, source);
}

export async function reserveOnboardingAiEdit(
  _sessionKey: string
): Promise<{ consumptionId: string; backendCommitted?: boolean; onboardingToken?: string }> {
  const token = await getOrCreateOnboardingAiToken();
  const localKey = usesBackendOnboardingAi() ? `onboarding:${token}` : `session:${token}`;
  const result = await reserveAiEdit(localKey, undefined, 'onboarding', token);
  return { ...result, onboardingToken: token };
}

export async function refundReservedAiEdit(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string,
  backendCommitted?: boolean,
  backendRefundAmounts?: BackendAiRefundAmounts,
  onboardingSessionToken?: string,
  requestId?: string
): Promise<void> {
  await refundAiEdit(
    companyOrSessionKey,
    auth,
    consumptionId,
    backendCommitted,
    backendRefundAmounts,
    onboardingSessionToken,
    requestId
  );
}

export async function refundReservedAiReservation(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  reservation: AiEditReservation
): Promise<void> {
  await refundReservedAiEdit(
    companyOrSessionKey,
    auth,
    reservation.consumptionId,
    reservation.backendCommitted,
    reservation.backendRefundAmounts,
    reservation.onboardingSessionToken,
    reservation.requestId
  );
}

/** Try refund after failure; throws only if the refund call itself fails (AI err kept for debug). */
export async function attemptRefundAfterAiFailure(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  reservation: AiEditReservation,
  aiErr: unknown
): Promise<void> {
  try {
    await refundReservedAiReservation(companyOrSessionKey, auth, reservation);
  } catch (refundErr) {
    throw combineAiFailureWithRefund(aiErr, refundErr);
  }
}

/** Refund after a failed AI call; if refund fails, throw with both errors visible in debug. */
export async function refundAfterAiFailureOrRethrow(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  reservation: AiEditReservation,
  aiErr: unknown
): Promise<never> {
  try {
    await refundReservedAiReservation(companyOrSessionKey, auth, reservation);
  } catch (refundErr) {
    throw combineAiFailureWithRefund(aiErr, refundErr);
  }
  throw aiErr;
}

export function isAiAllowanceError(err: unknown): err is AiAllowanceExceededError {
  return err instanceof AiAllowanceExceededError;
}

export function aiAllowanceResponse(err: AiAllowanceExceededError) {
  return Response.json(allowanceExceededBody(err.status), { status: 402 });
}