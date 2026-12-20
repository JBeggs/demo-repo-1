import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  featuresOfferedInOnboarding,
  nextFeatureConsentPrompt,
  parseFeatureConsentReply,
} from '@/lib/commerce/feature-consent';
import { emptyOnboardingState } from './types';

describe('onboarding feature consent', () => {
  it('offers commerce features and accepts yes/no', () => {
    const state = {
      ...emptyOnboardingState(),
      whatYouSell: 'widgets',
      productsSkipped: true,
    };
    const offered = featuresOfferedInOnboarding(state);
    assert.ok(offered.includes('whatsapp_email_enquiries'));
    assert.ok(offered.includes('newsletter_signup'));
    const first = nextFeatureConsentPrompt(state);
    assert.equal(first, 'whatsapp_email_enquiries');
    assert.equal(parseFeatureConsentReply('Skip'), false);
    const updated = {
      ...state,
      featureConsent: { whatsapp_email_enquiries: true },
    };
    assert.equal(nextFeatureConsentPrompt(updated), 'online_card_checkout');
  });
});