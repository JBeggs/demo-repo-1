import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import type { ChatMessage, OnboardingState } from './types';
import { emptyOnboardingState } from './types';
import {
  BANNER_NOTES_USE_SUGGESTION_TOKEN,
  assistantBannerDescribeMessage,
  bannerDescribeQuickReplyLabels,
} from './onboarding-banner-generation-turn';
import {
  formatOwnerBannerNotesForPrompt,
  suggestedBannerGenerationNotes,
} from './logo-generation-notes';
import { buildBannerPrompt } from '@/lib/server/onboarding-brand-image-cursor';

const contextSkipped = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

function stateAtBanner(step: OnboardingState['brandingStep'] = 'banner_intro'): OnboardingState {
  return {
    ...emptyOnboardingState(),
    phase: 'logo',
    chatLanguage: 'en',
    billingPlanId: 'free',
    email: 'owner@test.co.za',
    password: 'secret12',
    companyName: 'Sunrise Bakery',
    whatYouSell: 'Artisan bread',
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    brandColor: '#6366f1',
    brandColorsConfirmed: true,
    contextSkipped: { ...contextSkipped },
    brandingStep: step,
    logoDataUrl: 'data:image/png;base64,abc',
  };
}

describe('banner describe onboarding step', () => {
  it('asks for banner brief before generation', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '__gen_banner__', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, stateAtBanner());
    assert.equal(turn.state.brandingStep, 'banner_describe');
    assert.equal(turn.state.pendingImageGeneration, undefined);
    assert.match(turn.assistantMessage, /banner/i);
    assert.ok(turn.assistantMessage.includes('Sunrise Bakery'));
    assert.ok(turn.quickReplies?.length);
  });

  it('stores typed notes and starts banner generation', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: 'Fresh bread hero, warm morning light', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, stateAtBanner('banner_describe'));
    assert.equal(turn.state.bannerGenerationNotes, 'Fresh bread hero, warm morning light');
    assert.equal(turn.state.pendingImageGeneration, 'banner');
  });

  it('uses suggestion when owner taps use suggested brief', () => {
    const base = stateAtBanner('banner_describe');
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: BANNER_NOTES_USE_SUGGESTION_TOKEN, createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, base);
    assert.equal(turn.state.pendingImageGeneration, 'banner');
    assert.equal(turn.state.bannerGenerationNotes, suggestedBannerGenerationNotes(base));
  });

  it('includes owner brief in banner cursor prompt', () => {
    const prompt = buildBannerPrompt({
      businessName: 'Sunrise',
      whatYouSell: 'Bread',
      brandColor: '#111',
      fileStem: 'sunrise',
      branch: 'main',
      ownerBannerNotes: 'Rustic loaf close-up',
    });
    assert.ok(prompt.includes('Rustic loaf close-up'));
    assert.ok(formatOwnerBannerNotesForPrompt('Rustic loaf close-up').includes('banner brief'));
  });
});

describe('banner describe copy', () => {
  it('message includes suggestion prefix and quick replies', () => {
    const state = stateAtBanner('banner_describe');
    const msg = assistantBannerDescribeMessage(state);
    assert.ok(msg.includes('Suggested starting point'));
    const replies = bannerDescribeQuickReplyLabels('en');
    assert.equal(replies.length, 2);
  });
});