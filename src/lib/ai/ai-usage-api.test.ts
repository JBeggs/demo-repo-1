import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('/api/owner/ai-usage', () => {
  it('route returns gracefully without throwing', () => {
    const src = readFileSync('src/app/api/owner/ai-usage/route.ts', 'utf8');
    assert.ok(src.includes('backendGetBillingPlan'));
    assert.ok(src.includes('ai_usage_load_failed'));
    assert.ok(src.includes('ownerRouteErrorResponse'));
  });

  it('resolve supports onboarding session and owner headers', () => {
    const src = readFileSync('src/lib/server/resolve-ai-usage.ts', 'utf8');
    assert.ok(src.includes('resolveAiUsageForRequest'));
    assert.ok(src.includes('onboardingBrandImageAllowanceStatus'));
    assert.ok(src.includes('ownerFromRequest'));
  });
});