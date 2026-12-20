import { DEFAULT_AI_PLAN_ID, planMonthlyLimit } from '@/config/ai-allowances';
import { BackendApiError, parseBackendErrorResponse } from './backend-api-error';
import type { CompanyAiUsage } from './ai-usage-types';
import {
  AiAllowanceExceededError,
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  companyUsageFromSnapshot,
  type BackendAiRefundAmounts,
  type BackendAiUsageSnapshot,
} from './ai-usage-types';
import { backendHttpErrorMessage } from './backend-http';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export const AI_ALLOWANCE_EXCEEDED_CODE = 'AI_ALLOWANCE_EXCEEDED';

export function aiUsageBackendEnabled(): boolean {
  return process.env.AI_USAGE_BACKEND === 'true';
}

export type OwnerAiAuth = {
  accessToken: string;
  companyId: string;
};

function exhaustedStatus(companyId: string) {
  const planId = DEFAULT_AI_PLAN_ID;
  const limit = planMonthlyLimit(planId);
  return aiUsageStatus({
    companyId,
    planId,
    periodKey: '',
    monthlyUsed: limit,
    creditBalance: 0,
  });
}

export async function ownerFetch(
  path: string,
  auth: OwnerAiAuth,
  init: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${auth.accessToken}`,
    'X-Company-Id': auth.companyId,
    ...(init.headers as Record<string, string>),
  };
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}

function throwIf402Company(companyId: string, data: unknown): never {
  const body = data as { code?: string; error?: string } & Partial<BackendAiUsageSnapshot>;
  if (body.plan && typeof body.used === 'number') {
    throw new AiAllowanceExceededError(aiUsageStatusFromSnapshot(companyId, body as BackendAiUsageSnapshot));
  }
  throw new AiAllowanceExceededError(exhaustedStatus(companyId));
}

export async function backendGetAiUsageSnapshot(
  auth: OwnerAiAuth
): Promise<BackendAiUsageSnapshot> {
  const res = await ownerFetch('/v1/companies/me/ai-usage/', auth, { method: 'GET' });
  const data = await res.json().catch(() => ({}));
  if (res.status === 402) throwIf402Company(auth.companyId, data);
  if (!res.ok) throw parseBackendErrorResponse(res.status, data);
  return data as BackendAiUsageSnapshot;
}

export async function backendGetAiUsage(auth: OwnerAiAuth): Promise<CompanyAiUsage> {
  const snap = await backendGetAiUsageSnapshot(auth);
  return companyUsageFromSnapshot(auth.companyId, snap);
}

export async function backendConsumeAiEdit(
  auth: OwnerAiAuth,
  amount = 1,
  requestId?: string
): Promise<BackendAiUsageSnapshot> {
  const res = await ownerFetch('/v1/companies/me/ai-usage/consume/', auth, {
    method: 'POST',
    body: JSON.stringify({
      amount,
      ...(requestId ? { request_id: requestId } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 402) throwIf402Company(auth.companyId, data);
  if (!res.ok) throw parseBackendErrorResponse(res.status, data);
  return data as BackendAiUsageSnapshot;
}

export async function backendMintOnboardingSession(): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/v1/onboarding/ai-usage/session/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const data = (await res.json().catch(() => ({}))) as { session_token?: string };
  if (res.status !== 201 || !data.session_token) {
    throw new BackendApiError({
      status: res.status || 502,
      code: 'onboarding_session_failed',
      userMessage: 'Could not start onboarding AI session',
    });
  }
  return data.session_token;
}

const OWNER_AI_REFUND_PATH = '/v1/companies/me/ai-usage/refund/';
const ONBOARDING_AI_REFUND_PATH = '/v1/onboarding/ai-usage/refund/';

export async function backendRefundOnboardingAiEdit(
  sessionToken: string,
  amounts: BackendAiRefundAmounts,
  requestId?: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}${ONBOARDING_AI_REFUND_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Onboarding-AI-Token': sessionToken,
    },
    body: JSON.stringify({
      session_token: sessionToken,
      monthly_amount: amounts.monthly_amount,
      credits_amount: amounts.credits_amount,
      ...(requestId ? { request_id: requestId } : {}),
    }),
  });
  if (!res.ok) {
    await res.json().catch(() => ({}));
    throw new Error(backendHttpErrorMessage(res.status, ONBOARDING_AI_REFUND_PATH));
  }
}

export async function backendRefundAiEdit(
  auth: OwnerAiAuth,
  amounts: BackendAiRefundAmounts,
  requestId?: string
): Promise<void> {
  const res = await ownerFetch(OWNER_AI_REFUND_PATH, auth, {
    method: 'POST',
    body: JSON.stringify({
      monthly_amount: amounts.monthly_amount,
      credits_amount: amounts.credits_amount,
      ...(requestId ? { request_id: requestId } : {}),
    }),
  });
  if (!res.ok) {
    await res.json().catch(() => ({}));
    throw new Error(backendHttpErrorMessage(res.status, OWNER_AI_REFUND_PATH));
  }
}

export async function backendConsumeOnboardingAiEdit(
  sessionToken: string,
  amount = 1,
  requestId?: string
): Promise<BackendAiUsageSnapshot> {
  const res = await fetch(`${API_BASE_URL}/v1/onboarding/ai-usage/consume/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Onboarding-AI-Token': sessionToken,
    },
    body: JSON.stringify({
      session_token: sessionToken,
      amount,
      ...(requestId ? { request_id: requestId } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 402) {
    const body = data as { code?: string } & Partial<BackendAiUsageSnapshot>;
    if (body.plan && typeof body.used === 'number') {
      throw new AiAllowanceExceededError(
        aiUsageStatusFromSnapshot('onboarding', body as BackendAiUsageSnapshot)
      );
    }
    if (body.code === AI_ALLOWANCE_EXCEEDED_CODE) {
      throw new AiAllowanceExceededError(exhaustedStatus('onboarding'));
    }
    throw new AiAllowanceExceededError(exhaustedStatus('onboarding'));
  }
  if (!res.ok) throw parseBackendErrorResponse(res.status, data);
  return data as BackendAiUsageSnapshot;
}

export type PayfastCheckoutPayload = {
  provider: 'payfast';
  action_url: string;
  fields: Record<string, string>;
};

export type YocoCheckoutPayload = {
  provider: 'yoco';
  checkout_id: string;
  checkout_url: string;
};

export type BillingCheckoutPayload = PayfastCheckoutPayload | YocoCheckoutPayload;

export async function backendAiCreditsCheckout(
  auth: OwnerAiAuth,
  body: {
    packId: 'credits_100' | 'credits_500';
    provider: 'yoco' | 'payfast';
    successUrl?: string;
    cancelUrl?: string;
  }
): Promise<BillingCheckoutPayload> {
  const res = await ownerFetch('/v1/billing/ai-credits/checkout/', auth, {
    method: 'POST',
    body: JSON.stringify({
      pack_id: body.packId,
      provider: body.provider,
      success_url: body.successUrl,
      cancel_url: body.cancelUrl,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw parseBackendErrorResponse(res.status, data);
  return data as BillingCheckoutPayload;
}

/** @deprecated Site plans use POST /v1/billing/plan-checkout/ — not ai-plan checkout. */
export async function backendAiPlanCheckout(
  _auth: OwnerAiAuth,
  _body: {
    planId: 'start' | 'grow' | 'business';
    provider: 'yoco' | 'payfast';
    successUrl?: string;
    cancelUrl?: string;
  }
): Promise<BillingCheckoutPayload> {
  throw new Error(
    'Site plan checkout must use POST /v1/billing/plan-checkout/, not /v1/billing/ai-plan/checkout/.'
  );
}