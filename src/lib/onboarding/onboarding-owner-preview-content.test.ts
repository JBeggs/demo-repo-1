import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { onboardingOwnerPreviewContent } from './onboarding-owner-preview-content';

describe('onboardingOwnerPreviewContent', () => {
  it('maps company, hero, products, and logo from state', () => {
    const state = {
      ...emptyOnboardingState(),
      companyName: 'Harbor Cafe',
      whatYouSell: 'Coffee',
      logoDataUrl: 'data:image/png;base64,abc',
      primaryCta: 'Book a table',
      pageContent: { shop: { heading: 'Welcome aboard', intro: 'River views.' } },
      products: [{ localId: '1', name: 'Latte', price: '35', description: '', confirmed: true }],
    };
    const content = onboardingOwnerPreviewContent(state);
    assert.equal(content.companyName, 'Harbor Cafe');
    assert.equal(content.heroHeading, 'Welcome aboard');
    assert.equal(content.heroIntro, 'River views.');
    assert.equal(content.primaryCta, 'Book a table');
    assert.equal(content.products?.[0]?.name, 'Latte');
    assert.equal(content.logoDataUrl, state.logoDataUrl);
  });
});