import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brandAssetsForRepoCommit, BRAND_ASSETS_DIR } from './brand-assets-repo';
import type { OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';

const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('brand assets repo commit', () => {
  it('maps logo and banner to public/images/brand paths', async () => {
    const state: OnboardingState = {
      ...emptyOnboardingState(),
      logoDataUrl: tinyPng,
      bannerDataUrl: tinyPng,
    };
    const out = await brandAssetsForRepoCommit(state);
    assert.equal(out.files.length, 8);
    assert.ok(out.files[0].path.startsWith(`${BRAND_ASSETS_DIR}/`));
    assert.equal(out.logoPublicPath, '/images/brand/logo.png');
    assert.equal(out.bannerPublicPath, '/images/brand/hero-banner.png');
    assert.equal(out.faviconPublicPaths?.iconUrl, '/images/brand/icon.png');
    assert.equal(out.files[0].encoding, 'base64');
  });
});