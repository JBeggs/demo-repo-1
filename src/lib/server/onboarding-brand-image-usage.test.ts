import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { planMonthlyLimit } from '@/config/ai-allowances';
import { localGetCompanyAiUsage } from './ai-usage-local';
import { aiUsageStatus, getCompanyAiUsage, reserveAiEdit } from './ai-usage-store';
import { commitBrandImageGenerationUsage } from './onboarding-brand-image-usage';
import { writeBrandImageJobCache } from './brand-image-job-result-store';

describe('onboarding brand image usage billing', () => {
  const prevBackend = process.env.AI_USAGE_BACKEND;
  const prevMock = process.env.NEXT_PUBLIC_MOCK_API;

  beforeEach(() => {
    delete process.env.AI_USAGE_BACKEND;
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  afterEach(() => {
    if (prevBackend === undefined) delete process.env.AI_USAGE_BACKEND;
    else process.env.AI_USAGE_BACKEND = prevBackend;
    if (prevMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevMock;
  });

  it('peek allowance without consume, then commit increments once', async () => {
    const key = `session:test-commit-${Date.now()}`;
    assert.equal((await localGetCompanyAiUsage(key)).monthlyUsed, 0);
    assert.ok(aiUsageStatus(await getCompanyAiUsage(key)).canConsume);
    assert.equal((await localGetCompanyAiUsage(key)).monthlyUsed, 0);
    await reserveAiEdit(key, undefined, 'onboarding_brand_image');
    assert.equal((await localGetCompanyAiUsage(key)).monthlyUsed, 1);
  });

  it('commitBrandImageGenerationUsage is idempotent for the same cursor job', async () => {
    const key = `session:test-idempotent-${Date.now()}`;
    await reserveAiEdit(key, undefined, 'onboarding_brand_image');
    const skipped = await commitBrandImageGenerationUsage(key, {
      usageKey: key,
      usageCommitted: true,
    });
    assert.equal(skipped.usageCommitted, true);
    const usage = await localGetCompanyAiUsage(key);
    assert.equal(usage.monthlyUsed, 1);
  });

  it('skips billing when job cache records usageCommitted', async () => {
    const key = `session:test-cache-commit-${Date.now()}`;
    const job = {
      agentId: 'agent-race',
      runId: 'run-race',
      kind: 'logo' as const,
      fileStem: 'x',
      modelUsed: 'm',
      startedAt: Date.now(),
      usageKey: key,
    };
    await writeBrandImageJobCache(job, {
      status: 'done',
      updatedAt: new Date().toISOString(),
      imageDataUrls: ['data:image/png;base64,AA'],
      previewUrls: ['data:image/webp;base64,BB'],
      fullUrls: ['/api/x'],
      fullSizes: [{ width: 2560, height: 1024 }],
      setId: 'set-race',
      usageCommitted: true,
    });
    const before = (await localGetCompanyAiUsage(key)).monthlyUsed;
    await commitBrandImageGenerationUsage(key, job);
    assert.equal((await localGetCompanyAiUsage(key)).monthlyUsed, before);
  });

  it('blocks when monthly allowance is exhausted', async () => {
    const key = `session:test-block-${Date.now()}`;
    const limit = planMonthlyLimit('free');
    for (let i = 0; i < limit; i += 1) {
      await reserveAiEdit(key, undefined, 'onboarding_brand_image');
    }
    const status = aiUsageStatus(await getCompanyAiUsage(key));
    assert.equal(status.canConsume, false);
    assert.equal(status.monthlyUsed, limit);
  });
});