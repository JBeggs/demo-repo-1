import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  estimateBrandImageStartBodyBytes,
  stateForBrandImageStartRequest,
  stateForBrandImageStatusRequest,
} from './onboarding-brand-image-api-state';

describe('brand image API request bodies', () => {
  it('start request omits images and draft bulk', () => {
    const huge = `data:image/png;base64,${'A'.repeat(2_000_000)}`;
    const slim = stateForBrandImageStartRequest({
      ...emptyOnboardingState(),
      phase: 'logo',
      companyName: 'Shop',
      whatYouSell: 'widgets',
      brandColor: '#112233',
      logoGenerationNotes: 'minimal text',
      generatedLogoCandidates: [huge],
      logoDataUrl: huge,
      products: [{ id: '1', name: 'P', slug: 'p', imageDataUrl: huge }],
      pageContent: { about: { body: huge } },
    } as ReturnType<typeof emptyOnboardingState> & { products: { id: string; name: string; slug: string; imageDataUrl: string }[] });
    assert.equal('generatedLogoCandidates' in slim, false);
    assert.equal('products' in slim, false);
    assert.equal(slim.companyName, 'Shop');
    const bytes = estimateBrandImageStartBodyBytes('logo', {
      ...emptyOnboardingState(),
      companyName: 'Shop',
      generatedLogoCandidates: [huge],
    } as Parameters<typeof estimateBrandImageStartBodyBytes>[1]);
    assert.ok(bytes < 8_000, `expected small body, got ${bytes}`);
  });

  it('status request sends only cursor job', () => {
    const huge = `data:image/png;base64,${'A'.repeat(2_000_000)}`;
    const body = stateForBrandImageStatusRequest({
      ...emptyOnboardingState(),
      logoDataUrl: huge,
      brandImageCursorJob: {
        kind: 'logo',
        agentId: 'a1',
        runId: 'r1',
        fileStem: 'shop-abc',
        modelUsed: 'composer-2.5',
        startedAt: 1,
        usageKey: 'k1',
      },
    });
    assert.equal(body.brandImageCursorJob?.agentId, 'a1');
    assert.ok(JSON.stringify(body).length < 500);
  });

  it('start request includes brand image billing flags', () => {
    const slim = stateForBrandImageStartRequest({
      ...emptyOnboardingState(),
      brandImageGenerationCompleted: { logo: true },
      bannerDescribeRegenerate: true,
    });
    assert.deepEqual(slim.brandImageGenerationCompleted, { logo: true });
    assert.equal(slim.bannerDescribeRegenerate, true);
  });

  it('status request preserves chargesUsage on the job', () => {
    const body = stateForBrandImageStatusRequest({
      ...emptyOnboardingState(),
      brandImageCursorJob: {
        kind: 'banner',
        agentId: 'a1',
        runId: 'r1',
        fileStem: 'shop-abc',
        modelUsed: 'composer-2.5',
        startedAt: 1,
        usageKey: 'free:banner',
        chargesUsage: false,
      },
    });
    assert.equal(body.brandImageCursorJob?.chargesUsage, false);
    assert.equal(body.brandImageCursorJob?.usageKey, 'free:banner');
  });
});