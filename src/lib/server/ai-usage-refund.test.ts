import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import {
  backendRefundAmountsFromConsume,
  type BackendAiUsageSnapshot,
} from './ai-usage-types';
import { refundAiEdit, reserveAiEdit } from './ai-usage-store';
import type { OwnerAiAuth } from './ai-usage-backend';
import { AI_REFUND_FAILURE_APPEND, combineAiFailureWithRefund } from './ai-usage-refund-failure';
import { debugInputFromThrown } from './http-debug-from-thrown';

const auth: OwnerAiAuth = { accessToken: 'tok', companyId: 'cmp-1' };

const usageSnap: BackendAiUsageSnapshot = {
  plan: 'free',
  period: '2026-12',
  used: 2,
  monthly_allowance: 10,
  remaining: 8,
  credits: 0,
  consumed_from: ['monthly'],
  monthly_amount: 1,
  credits_amount: 0,
};

describe('backendRefundAmountsFromConsume', () => {
  it('uses monthly_amount and credits_amount from consume body', () => {
    assert.deepEqual(
      backendRefundAmountsFromConsume({
        ...usageSnap,
        monthly_amount: 0,
        credits_amount: 2,
      }),
      { monthly_amount: 0, credits_amount: 2 }
    );
  });

  it('derives amounts from consumed_from when explicit fields absent', () => {
    const { monthly_amount, credits_amount, ...rest } = usageSnap;
    assert.deepEqual(backendRefundAmountsFromConsume({ ...rest, consumed_from: ['credits'] }), {
      monthly_amount: 0,
      credits_amount: 1,
    });
  });
});

describe('refundAiEdit after backend consume', () => {
  const prevBackend = process.env.AI_USAGE_BACKEND;
  const prevMock = process.env.MOCK_API;
  const prevPublicMock = process.env.NEXT_PUBLIC_MOCK_API;

  afterEach(() => {
    mock.restoreAll();
    if (prevBackend === undefined) delete process.env.AI_USAGE_BACKEND;
    else process.env.AI_USAGE_BACKEND = prevBackend;
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPublicMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPublicMock;
  });

  it('posts refund with consume amounts when AI fails after backendCommitted', async () => {
    process.env.AI_USAGE_BACKEND = 'true';
    delete process.env.MOCK_API;
    delete process.env.NEXT_PUBLIC_MOCK_API;

    const urls: string[] = [];
    const bodies: unknown[] = [];
    mock.method(global, 'fetch', async (url: unknown, init?: RequestInit) => {
      const path = String(url);
      urls.push(path);
      if (path.includes('/ai-usage/consume/') || path.includes('/ai-usage/refund/')) {
        bodies.push(JSON.parse(String(init?.body)));
        return Response.json(usageSnap);
      }
      return Response.json({}, { status: 404 });
    });

    const reserved = await reserveAiEdit(auth.companyId, auth, 'owner_seo_suggest');
    assert.equal(reserved.backendCommitted, true);
    assert.deepEqual(reserved.backendRefundAmounts, { monthly_amount: 1, credits_amount: 0 });

    await refundAiEdit(
      auth.companyId,
      auth,
      reserved.consumptionId,
      reserved.backendCommitted,
      reserved.backendRefundAmounts,
      undefined,
      reserved.requestId
    );

    assert.equal(urls.filter((u) => u.includes('/refund/')).length, 1);
    assert.equal(bodies.length, 2);
    const consumeBody = bodies[0] as { request_id?: string };
    const refundBody = bodies[1] as {
      monthly_amount: number;
      credits_amount: number;
      request_id?: string;
    };
    assert.ok(consumeBody.request_id);
    assert.equal(refundBody.monthly_amount, 1);
    assert.equal(refundBody.credits_amount, 0);
    assert.equal(refundBody.request_id, consumeBody.request_id);
    assert.equal(refundBody.request_id, reserved.requestId);
  });

  it('posts onboarding refund with session token when backendCommitted without owner auth', async () => {
    process.env.AI_USAGE_BACKEND = 'true';
    delete process.env.MOCK_API;
    delete process.env.NEXT_PUBLIC_MOCK_API;

    const urls: string[] = [];
    const bodies: unknown[] = [];
    mock.method(global, 'fetch', async (url: unknown, init?: RequestInit) => {
      const path = String(url);
      urls.push(path);
      if (path.includes('/onboarding/ai-usage/refund/')) {
        bodies.push(JSON.parse(String(init?.body)));
        return Response.json(usageSnap);
      }
      return Response.json({}, { status: 404 });
    });

    await refundAiEdit(
      'onboarding:sess-abc',
      undefined,
      '',
      true,
      { monthly_amount: 1, credits_amount: 0 },
      'sess-abc'
    );

    assert.equal(urls.filter((u) => u.includes('/onboarding/ai-usage/refund/')).length, 1);
    assert.deepEqual(bodies[0], {
      session_token: 'sess-abc',
      monthly_amount: 1,
      credits_amount: 0,
    });
  });

  it('does not call refund endpoint on successful reserve in mock local mode', async () => {
    process.env.AI_USAGE_BACKEND = 'true';
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';

    let refundCalls = 0;
    mock.method(global, 'fetch', async (url: unknown) => {
      if (String(url).includes('/refund/')) refundCalls += 1;
      return Response.json({});
    });

    const reserved = await reserveAiEdit(auth.companyId, auth, 'owner_seo_suggest');
    assert.equal(reserved.backendCommitted, false);
    assert.ok(reserved.consumptionId);
    assert.equal(refundCalls, 0);
  });
});

describe('combineAiFailureWithRefund debug', () => {
  it('appends refund Backend returned message for debugError', () => {
    const aiErr = new Error('AI provider returned 502 upstream');
    const refundErr = new Error('Backend returned 404 for /v1/companies/me/ai-usage/refund/.');
    const combined = combineAiFailureWithRefund(aiErr, refundErr);
    assert.ok(combined[AI_REFUND_FAILURE_APPEND]?.includes('404'));
    const debug = debugInputFromThrown(combined, {
      httpStatus: 502,
      code: 'seo_failed',
    });
    assert.match(debug.message || '', /404/);
    assert.match(debug.message || '', /502|AI provider/);
  });
});