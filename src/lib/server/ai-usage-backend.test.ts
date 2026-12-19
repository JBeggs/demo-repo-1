import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import {
  backendConsumeAiEdit,
  backendGetAiUsage,
  backendMintOnboardingSession,
  backendConsumeOnboardingAiEdit,
  backendAiCreditsCheckout,
  backendRefundAiEdit,
  type OwnerAiAuth,
} from './ai-usage-backend';
import { AiAllowanceExceededError } from './ai-usage-types';

const auth: OwnerAiAuth = {
  accessToken: 'token',
  companyId: 'cmp-1',
};

const usageSnap = {
  plan: 'free',
  period: '2026-12',
  used: 1,
  monthly_allowance: 10,
  remaining: 9,
  credits: 0,
};

describe('backend AI usage HTTP client (PR #11 contract)', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('GET ai-usage returns flat snapshot', async () => {
    mock.method(global, 'fetch', async () => Response.json(usageSnap));
    const usage = await backendGetAiUsage(auth);
    assert.equal(usage.planId, 'free');
    assert.equal(usage.monthlyUsed, 1);
    assert.equal(usage.monthlyAllowance, 10);
  });

  it('consume POSTs amount and returns snapshot', async () => {
    const calls: unknown[] = [];
    mock.method(global, 'fetch', async (_url: unknown, init?: RequestInit) => {
      calls.push(JSON.parse(String(init?.body)));
      return Response.json({ consumed_from: ['monthly'], ...usageSnap, used: 2, remaining: 8 });
    });
    const result = await backendConsumeAiEdit(auth, 1);
    assert.deepEqual(calls[0], { amount: 1 });
    assert.deepEqual(result.consumed_from, ['monthly']);
    assert.equal(result.used, 2);
  });

  it('consume 402 with code throws AiAllowanceExceededError', async () => {
    mock.method(global, 'fetch', async () =>
      Response.json(
        { error: 'exhausted', code: 'AI_ALLOWANCE_EXCEEDED' },
        { status: 402 }
      )
    );
    await assert.rejects(
      () => backendConsumeAiEdit(auth, 1),
      (err: unknown) => err instanceof AiAllowanceExceededError
    );
  });

  it('onboarding session mints session_token', async () => {
    mock.method(global, 'fetch', async () =>
      Response.json({ session_token: 'signed-token' }, { status: 201 })
    );
    const token = await backendMintOnboardingSession();
    assert.equal(token, 'signed-token');
  });

  it('onboarding consume sends token header and body', async () => {
    let headers: Headers | undefined;
    let body: unknown;
    mock.method(global, 'fetch', async (_url: unknown, init?: RequestInit) => {
      headers = new Headers(init?.headers);
      body = JSON.parse(String(init?.body));
      return Response.json({ consumed_from: ['monthly'], ...usageSnap });
    });
    await backendConsumeOnboardingAiEdit('tok', 1);
    assert.equal(headers?.get('X-Onboarding-AI-Token'), 'tok');
    assert.deepEqual(body, { session_token: 'tok', amount: 1 });
  });

  it('refund POSTs monthly_amount and credits_amount', async () => {
    let posted: unknown;
    mock.method(global, 'fetch', async (url: unknown, init?: RequestInit) => {
      assert.match(String(url), /ai-usage\/refund/);
      posted = JSON.parse(String(init?.body));
      return Response.json(usageSnap);
    });
    await backendRefundAiEdit(auth, { monthly_amount: 1, credits_amount: 0 });
    assert.deepEqual(posted, { monthly_amount: 1, credits_amount: 0 });
  });

  it('credits checkout forwards pack_id and provider', async () => {
    let posted: unknown;
    mock.method(global, 'fetch', async (_url: unknown, init?: RequestInit) => {
      posted = JSON.parse(String(init?.body));
      return Response.json({
        provider: 'yoco',
        checkout_id: 'chk_1',
        checkout_url: 'https://pay.example/checkout',
      });
    });
    const result = await backendAiCreditsCheckout(auth, {
      packId: 'credits_100',
      provider: 'yoco',
    });
    assert.deepEqual(posted, {
      pack_id: 'credits_100',
      provider: 'yoco',
    });
    assert.equal(result.provider, 'yoco');
    if (result.provider === 'yoco') {
      assert.equal(result.checkout_url, 'https://pay.example/checkout');
    }
  });
});