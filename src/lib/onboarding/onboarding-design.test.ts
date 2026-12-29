import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyContextInput,
  isBusinessContextComplete,
  CONTEXT_SKIP,
  CONTEXT_FIELD_ORDER,
  contextFieldFilled,
} from './onboarding-context';
import {
  applyPageHeroDraft,
  draftPageHero,
  isPageContentComplete,
  PAGE_CONTENT_WRITE,
} from './onboarding-page-content';
import { onboardingProgressForPhase } from './onboarding-progress';
import { emptyOnboardingState } from './types';
import { parseLayoutChoice } from '@/config/store-layout-catalog';
import { contrastRatio } from '@/lib/color/contrast';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';

describe('onboarding design refresh', () => {
  it('collects business context with skip', () => {
    let state: import('./types').OnboardingState = {
      ...emptyOnboardingState(),
      phase: 'business_context',
      contextCollectField: 'target_customers',
      companyName: 'Lantern Co',
      whatYouSell: 'Ceramics',
    };
    state = applyContextInput(state, 'target_customers', 'Gift shoppers in Cape Town');
    state = applyContextInput(state, 'tone', CONTEXT_SKIP);
    assert.equal(state.targetCustomers?.includes('Cape Town'), true);
    assert.equal(state.contextSkipped?.tone, true);
  });

  it('drafts page copy without AI allowance', () => {
    const state = {
      ...emptyOnboardingState(),
      companyName: 'Lantern Co',
      whatYouSell: 'Handmade ceramics',
      targetCustomers: 'design lovers',
      primaryCta: 'Shop online',
    };
    const about = draftPageHero(state, 'about');
    assert.ok(about.intro?.includes('ceramics'));
    const withDraft = applyPageHeroDraft(state, 'about');
    assert.ok(withDraft.pageContent?.about?.heading?.includes('Lantern'));
  });

  it('business_context progress steps follow answered count', () => {
    let state: import('./types').OnboardingState = {
      ...emptyOnboardingState(),
      phase: 'business_context',
      contextCollectField: 'target_customers',
      companyName: 'Lantern Co',
      whatYouSell: 'Ceramics',
      chatLanguage: 'en',
    };
    assert.equal(onboardingProgressForPhase(state, 'en').stepInSection, 3);
    for (const field of CONTEXT_FIELD_ORDER) {
      state = applyContextInput(
        state,
        field,
        field === 'social' ? CONTEXT_SKIP : `answer-${field}`
      );
      const filled = CONTEXT_FIELD_ORDER.filter((f) => contextFieldFilled(state, f)).length;
      const lastContextStep = 2 + CONTEXT_FIELD_ORDER.length;
      assert.equal(
        onboardingProgressForPhase(state, 'en').stepInSection,
        Math.min(3 + filled, lastContextStep)
      );
    }
  });

  it('progress reports step sections', () => {
    const p = onboardingProgressForPhase({
      ...emptyOnboardingState(),
      phase: 'brand_colors',
      chatLanguage: 'en',
      companyName: 'X',
      whatYouSell: 'Y',
      email: 'a@b.co',
      password: 'long-enough-password',
    });
    assert.ok(p.stepInSection >= 1);
    assert.ok(p.stepsInSection >= p.stepInSection);
    assert.ok(p.sectionLabel);
  });

  it('parses layout choices including grid and story', () => {
    assert.equal(parseLayoutChoice('Grid showcase layout'), 'grid');
    assert.equal(parseLayoutChoice('story'), 'story');
  });

  it('contrast ratio helper is sane', () => {
    const ratio = contrastRatio('#FFFFFF', '#000000');
    assert.ok(ratio && ratio > 10);
  });

  it('script enters business_context after business type', () => {
    let state = {
      ...emptyOnboardingState(),
      billingPlanId: 'free',
      phase: 'what_you_sell' as const,
      chatLanguage: 'en',
      email: 'j@x.co',
      password: 'password-1234',
      companyName: 'Test Co',
    };
    const turn = runScriptedOnboardingTurn(
      [
        { id: '1', role: 'user', content: 'Bakery & food', createdAt: 1 },
      ],
      state
    );
    assert.equal(turn.state.phase, 'business_context');
  });

  it('write it for me page content advances copy', () => {
    const state = {
      ...emptyOnboardingState(),
      billingPlanId: 'free',
      phase: 'page_content' as const,
      chatLanguage: 'en',
      companyName: 'Test Co',
      whatYouSell: 'Bread',
      email: 'j@x.co',
      password: 'password-1234',
      brandColor: '#4F46E5',
      brandColorsConfirmed: true,
      layout: 'modern' as const,
      layoutConfirmed: true,
      contactEmail: 'j@x.co',
      contactPhoneSkipped: true,
      addressLine: '1 Main Rd',
      productsSkipped: true,
      pageContentCollect: 'about' as const,
      contextSkipped: {
        target_customers: true,
        tone: true,
        usp: true,
        service_area: true,
        hours: true,
        social: true,
        cta: true,
      },
    };
    const write = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: PAGE_CONTENT_WRITE, createdAt: 1 }],
      state
    );
    assert.equal(write.state.pageContentWriteAwaitingKey, 'about');
    assert.equal(write.state.phase, 'page_content');

    const drafted = runScriptedOnboardingTurn(
      [
        { id: '1', role: 'user', content: PAGE_CONTENT_WRITE, createdAt: 1 },
        { id: '2', role: 'user', content: 'Family bakery since 1998', createdAt: 2 },
      ],
      write.state
    );
    assert.ok(drafted.state.pageContent?.about?.intro);
    assert.equal(drafted.state.phase, 'page_content');
    assert.equal(drafted.state.pageContentCollect, 'contact');
  });
});