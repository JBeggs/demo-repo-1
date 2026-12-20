import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  brandImageCursorJobIsStale,
  brandImageJobBlocksNewStart,
  shouldClearBrandImageJobBeforeStart,
  stripBrandImageFlightForLocalStorage,
} from './brand-image-job-client';
import { BRAND_IMAGE_GENERATION_TIMEOUT_MS } from './brand-image-generation';

describe('brand image job client', () => {
  const job = {
    kind: 'logo' as const,
    agentId: 'a',
    runId: 'r',
    fileStem: 'x',
    modelUsed: 'm',
    startedAt: 1_000,
    usageKey: 'k',
  };

  it('detects stale cursor jobs', () => {
    const now = 1_000 + BRAND_IMAGE_GENERATION_TIMEOUT_MS + 20_000;
    assert.ok(brandImageCursorJobIsStale(job, now));
    assert.ok(!brandImageCursorJobIsStale({ ...job, startedAt: now - 1000 }, now));
  });

  it('clears stale or mismatched jobs before start', () => {
    assert.ok(
      shouldClearBrandImageJobBeforeStart('logo', {
        ...job,
        startedAt: Date.now() - BRAND_IMAGE_GENERATION_TIMEOUT_MS - 60_000,
      })
    );
    assert.ok(shouldClearBrandImageJobBeforeStart('logo', { ...job, kind: 'banner' }));
    assert.equal(
      shouldClearBrandImageJobBeforeStart('logo', { ...job, startedAt: Date.now() }),
      false
    );
  });

  it('does not block new start when job is stale', () => {
    const stale = {
      ...job,
      startedAt: Date.now() - BRAND_IMAGE_GENERATION_TIMEOUT_MS - 60_000,
    };
    assert.equal(brandImageJobBlocksNewStart('logo', stale), false);
    assert.equal(brandImageJobBlocksNewStart('logo', { ...job, startedAt: Date.now() }), true);
    assert.equal(brandImageJobBlocksNewStart('banner', { ...job, startedAt: Date.now() }), false);
  });

  it('strips in-flight fields for localStorage', () => {
    const raw = {
      ...emptyOnboardingState(),
      pendingImageGeneration: 'logo' as const,
      brandImageGenerationStartedAt: 9,
      brandImageCursorJob: job,
      companyName: 'Shop',
    };
    const slim = stripBrandImageFlightForLocalStorage(raw);
    assert.equal(slim.companyName, 'Shop');
    assert.equal('brandImageCursorJob' in slim, false);
    assert.equal(slim.pendingImageGeneration, undefined);
  });
});