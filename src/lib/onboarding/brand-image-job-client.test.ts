import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  brandImageCursorJobIsStale,
  brandImageJobBlocksNewStart,
  shouldClearBrandImageJobBeforeStart,
  stripBrandImageFlightForLocalStorage,
} from './brand-image-job-client';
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

  it('treats jobs as stale only when startedAt is missing', () => {
    assert.equal(brandImageCursorJobIsStale(undefined), true);
    assert.equal(brandImageCursorJobIsStale(job), false);
    assert.equal(brandImageCursorJobIsStale({ ...job, startedAt: 0 }), true);
  });

  it('clears mismatched jobs before start (not by age)', () => {
    assert.ok(shouldClearBrandImageJobBeforeStart('logo', { ...job, kind: 'banner' }));
    assert.equal(shouldClearBrandImageJobBeforeStart('logo', { ...job, startedAt: Date.now() }), false);
    const oldStart = { ...job, startedAt: Date.now() - 24 * 60 * 60 * 1000 };
    assert.equal(shouldClearBrandImageJobBeforeStart('logo', oldStart), false);
  });

  it('blocks new start only for non-stale same-kind jobs', () => {
    assert.equal(brandImageJobBlocksNewStart('logo', { ...job, startedAt: undefined as unknown as number }), false);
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