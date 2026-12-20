import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { mergeBrandImageDoneIntoState } from './onboarding-brand-image-done-client';
import { resolveBrandPreviewMemoryUrl } from './brand-image-preview-memory';
import { activeBrandImageGenerationKind } from './brand-image-generation';

const THUMB = 'data:image/webp;base64,AAAA';
const FULL = 'data:image/png;base64,BBBB';

describe('mergeBrandImageDoneIntoState', () => {
  it('ends on logo phase with loadable memory previews and no second start', () => {
    const prior = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      chatLanguage: 'en',
      brandingStep: 'logo_describe' as const,
      pendingImageGeneration: 'logo' as const,
      brandImageGenerationStartedAt: Date.now(),
    };
    const merged = mergeBrandImageDoneIntoState('logo', prior, undefined, [THUMB, THUMB, THUMB], [
      FULL,
      FULL,
      FULL,
    ]);
    assert.equal(merged.phase, 'logo');
    assert.equal(merged.brandingStep, 'logo_pick');
    assert.equal(merged.pendingImageGeneration, undefined);
    assert.equal(merged.brandImageCursorJob, undefined);
    assert.equal(merged.generatedLogoCandidates?.length, 3);
    assert.ok(
      merged.generatedLogoCandidates!.every((k) => resolveBrandPreviewMemoryUrl(k).startsWith('data:'))
    );
    assert.equal(activeBrandImageGenerationKind(merged), undefined);
  });
});