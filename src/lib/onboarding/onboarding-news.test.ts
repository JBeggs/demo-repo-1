import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-options';
import { buildNewsSettingsFromState, isNewsSite } from './onboarding-news';
import { AI_PLANS } from '@/config/ai-allowances';
import { CONTEXT_SKIP } from './onboarding-context';

describe('onboarding news site type', () => {
  it('detects news magazine selection', () => {
    const state = { ...emptyOnboardingState(), whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE, siteMode: 'news' as const };
    assert.ok(isNewsSite(state));
    const settings = buildNewsSettingsFromState({
      ...state,
      newsCoverageAreas: 'Hillcrest',
      newsSectionsRaw: 'Local, Sport',
      newsEditorsRaw: 'Sam Naidoo',
    });
    assert.equal(settings?.sections.length, 2);
    assert.equal(settings?.editors[0]?.name, 'Sam Naidoo');
    assert.equal(settings?.coverageAreas, 'Hillcrest');
  });

  it('builds empty news settings without invented defaults', () => {
    const settings = buildNewsSettingsFromState({
      ...emptyOnboardingState(),
      siteMode: 'news',
      whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE,
    });
    assert.equal(settings?.sections.length, 0);
    assert.equal(settings?.editors.length, 0);
    assert.equal(settings?.coverageAreas, undefined);
  });

  it('news_coverage accepts Skip without filling coverage', () => {
    const turn = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: 'Skip', createdAt: 1 }],
      {
        ...emptyOnboardingState(),
        billingPlanId: 'free',
        phase: 'news_coverage',
        siteMode: 'news',
        whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE,
        companyName: 'Valley Voice',
        chatLanguage: 'en',
        email: 'editor@news.co.za',
        password: 'a-secure-password-12',
        contextSkipped: {
          target_customers: true,
          tone: true,
          usp: true,
          service_area: true,
          hours: true,
          social: true,
          cta: true,
        },
      }
    );
    assert.equal(turn.state.phase, 'news_sections');
    assert.equal(turn.state.newsCoverageAreas, undefined);
  });

  it('news plan price is above business tier', () => {
    assert.equal(AI_PLANS.news.priceZar, 1298);
    assert.ok(AI_PLANS.news.priceZar > AI_PLANS.business.priceZar);
    assert.ok(AI_PLANS.news.monthlyEdits > AI_PLANS.business.monthlyEdits);
  });

  it('password confirmation never becomes company name through news flow', () => {
    const passwordMsg = 'Password saved securely';
    let state = {
      ...emptyOnboardingState(),
      billingPlanId: 'free',
      phase: 'account_password' as const,
      chatLanguage: 'en',
      email: 'editor@news.co.za',
      password: 'a-secure-password-12',
    };
    const afterPassword = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: passwordMsg, createdAt: 1 }],
      state
    );
    assert.equal(afterPassword.state.phase, 'company_name');
    assert.equal(afterPassword.state.companyName, undefined);
    assert.ok(!afterPassword.assistantMessage.includes('Password saved securely cover'));

    const afterName = runScriptedOnboardingTurn(
      [
        { id: '1', role: 'user', content: passwordMsg, createdAt: 1 },
        { id: '2', role: 'user', content: 'Valley Voice', createdAt: 2 },
      ],
      afterPassword.state
    );
    assert.equal(afterName.state.companyName, 'Valley Voice');

    const afterNewsType = runScriptedOnboardingTurn(
      [
        { id: '1', role: 'user', content: passwordMsg, createdAt: 1 },
        { id: '2', role: 'user', content: 'Valley Voice', createdAt: 2 },
        { id: '3', role: 'user', content: NEWS_MAGAZINE_BUSINESS_TYPE, createdAt: 3 },
      ],
      afterName.state
    );
    assert.equal(afterNewsType.state.phase, 'business_context');
    const msgs = [
      { id: '1', role: 'user' as const, content: passwordMsg, createdAt: 1 },
      { id: '2', role: 'user' as const, content: 'Valley Voice', createdAt: 2 },
      { id: '3', role: 'user' as const, content: NEWS_MAGAZINE_BUSINESS_TYPE, createdAt: 3 },
    ];
    let ctxState = afterNewsType.state;
    for (let i = 0; i < 12; i += 1) {
      const turn = runScriptedOnboardingTurn(
        [...msgs, { id: `s${i}`, role: 'user', content: CONTEXT_SKIP, createdAt: 10 + i }],
        ctxState
      );
      ctxState = turn.state;
      if (ctxState.phase === 'news_coverage') break;
    }
    assert.equal(ctxState.phase, 'news_coverage');
    assert.match(ctxState.companyName || '', /Valley Voice/);
  });

  it('script enters news coverage after business type pick', () => {
    let state = {
      ...emptyOnboardingState(),
      billingPlanId: 'free',
      phase: 'what_you_sell' as const,
      chatLanguage: 'en',
      companyName: 'Valley Voice',
      email: 'a@b.co',
      password: 'secret123',
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: NEWS_MAGAZINE_BUSINESS_TYPE, createdAt: Date.now() }],
      state
    );
    assert.equal(turn.state.phase, 'business_context');
    assert.ok(turn.state.siteMode === 'news');
  });
});