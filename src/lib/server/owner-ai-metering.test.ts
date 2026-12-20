import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { refundAfterAiFailureOrRethrow, reserveOwnerAiEdit } from './ai-usage-guard';
import { proposeOwnerChanges } from './owner-ai';
import type { OwnerAiAuth } from './ai-usage-backend';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');

async function routeSource(relative: string): Promise<string> {
  return readFile(path.join(repoRoot, relative), 'utf8');
}

describe('owner AI metering routes (item 31)', () => {
  it('apply route does not reserve or refund AI usage', async () => {
    const source = await routeSource('src/app/api/owner/apply/route.ts');
    assert.equal(source.includes('reserveOwnerAiEdit'), false);
    assert.equal(source.includes('reserveAiEdit'), false);
    assert.equal(source.includes('backendConsumeAiEdit'), false);
    assert.equal(source.includes('attemptRefundAfterAiFailure'), false);
  });

  it('SEO save (PATCH) and hero/editor save do not meter AI', async () => {
    const seo = await routeSource('src/app/api/owner/seo/route.ts');
    const editor = await routeSource('src/app/api/owner/editor/route.ts');
    for (const source of [seo, editor]) {
      assert.equal(source.includes('reserveOwnerAiEdit'), false);
      assert.equal(source.includes('reserveAiEdit'), false);
    }
  });

  it('SEO suggest and hero suggest meter once per request only', async () => {
    const seoSuggest = await routeSource('src/app/api/owner/seo/suggest/route.ts');
    const heroSuggest = await routeSource('src/app/api/owner/editor/suggest-hero/route.ts');
    const seoReserves = seoSuggest.match(/await reserveOwnerAiEdit/g)?.length ?? 0;
    const heroReserves = heroSuggest.match(/await reserveOwnerAiEdit/g)?.length ?? 0;
    assert.equal(seoReserves, 2, 'two branches, one reserve per HTTP request each');
    assert.equal(heroReserves, 1);
  });
});

describe('owner assistant + apply flow', () => {
  const prevAiKey = process.env.AI_API_KEY;
  const prevAiModel = process.env.AI_MODEL;
  const prevMock = process.env.MOCK_API;

  afterEach(() => {
    mock.restoreAll();
    if (prevAiKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = prevAiKey;
    if (prevAiModel === undefined) delete process.env.AI_MODEL;
    else process.env.AI_MODEL = prevAiModel;
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
  });

  it('assistant proposal invokes onBeforeGemini once per Gemini call', async () => {
    process.env.MOCK_API = 'true';
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;

    let reserveCount = 0;

    await proposeOwnerChanges({
      message: 'layout modern',
      language: 'en',
      config: {
        configured: true,
        companyId: 'cmp-1',
        name: 'Shop',
        preferredLanguage: 'en',
        layout: 'classic',
      } as import('@/lib/site-config').SiteConfig,
      history: [],
      onBeforeGemini: async () => {
        reserveCount += 1;
        return {
          requestId: 'req-1',
          consumptionId: 'local-1',
          backendCommitted: false,
        };
      },
    });

    assert.equal(reserveCount, 0, 'scripted path without Gemini must not consume');
    assert.equal((await routeSource('src/app/api/owner/apply/route.ts')).includes('reserveOwnerAiEdit'), false);
  });

  it('when Gemini runs, onBeforeGemini runs exactly once for one chat edit', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    process.env.MOCK_API = 'true';

    let reserveCount = 0;
    mock.method(global, 'fetch', async () =>
      Response.json({
        choices: [{ message: { content: JSON.stringify({ reply: 'Done', changeSet: null }) } }],
      })
    );

    await proposeOwnerChanges({
      message: 'refresh the hero title',
      language: 'en',
      config: {
        configured: true,
        companyId: 'cmp-1',
        name: 'Shop',
        preferredLanguage: 'en',
      } as import('@/lib/site-config').SiteConfig,
      history: [],
      onBeforeGemini: async () => {
        reserveCount += 1;
        return {
          requestId: 'req-2',
          consumptionId: 'local-2',
          backendCommitted: false,
        };
      },
    });

    assert.equal(reserveCount, 1, 'one owner chat edit with Gemini = one consume');
  });
});

describe('failed owner AI call refunds with same request_id', () => {
  const prevBackend = process.env.AI_USAGE_BACKEND;
  const prevMock = process.env.MOCK_API;
  const prevPublicMock = process.env.NEXT_PUBLIC_MOCK_API;
  const auth: OwnerAiAuth = { accessToken: 'tok', companyId: 'cmp-1' };

  const usageSnap = {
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

  afterEach(() => {
    mock.restoreAll();
    if (prevBackend === undefined) delete process.env.AI_USAGE_BACKEND;
    else process.env.AI_USAGE_BACKEND = prevBackend;
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPublicMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPublicMock;
  });

  it('one consume and one refund share request_id', async () => {
    process.env.AI_USAGE_BACKEND = 'true';
    delete process.env.MOCK_API;
    delete process.env.NEXT_PUBLIC_MOCK_API;

    const bodies: unknown[] = [];
    mock.method(global, 'fetch', async (url: unknown, init?: RequestInit) => {
      const path = String(url);
      if (path.includes('/ai-usage/consume/')) {
        bodies.push(JSON.parse(String(init?.body)));
        return Response.json(usageSnap);
      }
      if (path.includes('/ai-usage/refund/')) {
        bodies.push(JSON.parse(String(init?.body)));
        return Response.json(usageSnap);
      }
      return Response.json({}, { status: 404 });
    });

    const reservation = await reserveOwnerAiEdit(auth, 'owner_assistant');
    const aiErr = new Error('gemini down');
    await assert.rejects(
      () => refundAfterAiFailureOrRethrow(auth.companyId, auth, reservation, aiErr),
      (e: unknown) => e === aiErr
    );

    assert.equal(bodies.length, 2);
    const consumeBody = bodies[0] as { request_id?: string; amount: number };
    const refundBody = bodies[1] as { request_id?: string; monthly_amount: number };
    assert.equal(consumeBody.amount, 1);
    assert.ok(consumeBody.request_id);
    assert.equal(refundBody.request_id, consumeBody.request_id);
    assert.equal(refundBody.request_id, reservation.requestId);
  });
});