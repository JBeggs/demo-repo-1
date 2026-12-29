import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyContextInput,
  CONTEXT_FIELD_ORDER,
  CONTEXT_SKIP,
} from './onboarding-context';
import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-options';
import {
  buildOnboardingProgressMilestones,
  onboardingOverallProgress,
  onboardingProgressForPhase,
  onboardingProgressUnits,
  sectionIdForOnboardingPhase,
} from './onboarding-progress';
import { emptyOnboardingState, type OnboardingPhase, type OnboardingState } from './types';

const ALL_ONBOARDING_PHASES: OnboardingPhase[] = [
  'language',
  'choose_plan',
  'account_email',
  'social_confirm',
  'account_names',
  'account_password',
  'company_name',
  'what_you_sell',
  'business_context',
  'news_coverage',
  'news_sections',
  'news_editors',
  'payments_providers',
  'custom_domain_name',
  'calcom_booking_link',
  'address',
  'contact',
  'social',
  'brand_colors',
  'logo',
  'layout',
  'page_content',
  'products',
  'feature_consent',
  'optional_extras',
  'answer_review',
  'review',
  'open_chat',
  'complete',
];

function pastLaunchBase(): OnboardingState {
  return {
    ...emptyOnboardingState(),
    billingPlanId: 'grow',
    chatLanguage: 'en',
    email: 'o@test.com',
    password: 'secret-password-1',
    firstName: 'Pat',
    lastName: 'Lee',
    companyName: 'Lantern Co',
    whatYouSell: 'Ceramics',
    contextSkipped: Object.fromEntries(CONTEXT_FIELD_ORDER.map((f) => [f, true])),
    addressLine: '1 Main',
    contactEmail: 'o@test.com',
    contactPhoneSkipped: true,
    brandColor: '#111111',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    pageContentSkipped: { about: true, contact: true, shop: true },
    productsSkipped: true,
    optionalExtrasCompleted: true,
  };
}

describe('onboardingOverallProgress', () => {
  it('starts near the beginning of the journey on language', () => {
    const state = { ...emptyOnboardingState(), phase: 'language' as const };
    const progress = onboardingOverallProgress(state, 'en');
    assert.ok(progress.percent >= 0 && progress.percent <= 12);
    assert.match(progress.description, /account/i);
    assert.match(progress.ariaLabel, /percent complete/i);
  });

  it('localizes the brief description', () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'brand_colors' as const,
      chatLanguage: 'af',
      companyName: 'Ko',
      whatYouSell: 'Brood',
      email: 'a@b.co',
      password: 'secret-password-1',
    };
    const progress = onboardingOverallProgress(state, 'af');
    assert.equal(progress.description, 'Handelsmerk');
    assert.match(progress.ariaLabel, /persent voltooi/);
  });

  it('news sites reach higher overall percent at the same phase', () => {
    const shared = {
      ...emptyOnboardingState(),
      phase: 'layout' as const,
      companyName: 'Daily',
      whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE,
      siteMode: 'news' as const,
      email: 'n@d.co',
      password: 'secret-password-1',
      brandColor: '#111111',
      brandColorsConfirmed: true,
    };
    const newsPct = onboardingOverallProgress(shared, 'en').percent;
    const shopPct = onboardingOverallProgress(
      { ...shared, siteMode: undefined, whatYouSell: 'Retail shop' },
      'en'
    ).percent;
    assert.ok(newsPct > shopPct);
  });

  it('social signup stays in a sensible band versus email password step', () => {
    const emailPath = {
      ...emptyOnboardingState(),
      phase: 'account_password' as const,
      chatLanguage: 'en',
      email: 'u@x.co',
      firstName: 'A',
      lastName: 'B',
    };
    const socialPath = {
      ...emptyOnboardingState(),
      phase: 'social_confirm' as const,
      chatLanguage: 'en',
      authMode: 'social' as const,
      socialProfilePending: true,
      email: 'u@x.co',
      firstName: 'Ada',
      lastName: 'Lovelace',
    };
    const emailPct = onboardingOverallProgress(emailPath, 'en').percent;
    const socialPct = onboardingOverallProgress(socialPath, 'en').percent;
    assert.ok(emailPct > 0);
    assert.ok(socialPct > 0);
    assert.ok(socialPct <= emailPct + 8);
  });

  it('advances monotonically through business context answers', () => {
    let state = {
      ...emptyOnboardingState(),
      phase: 'business_context' as const,
      contextCollectField: 'target_customers' as const,
      companyName: 'Lantern',
      whatYouSell: 'Ceramics',
      chatLanguage: 'en',
      email: 'a@b.co',
      password: 'secret-password-1',
    };
    const percents: number[] = [onboardingOverallProgress(state, 'en').percent];
    for (const field of CONTEXT_FIELD_ORDER) {
      const answer =
        field === 'social' || field === 'hours' || field === 'cta' ? CONTEXT_SKIP : `answer-${field}`;
      state = applyContextInput(state, field, answer);
      percents.push(onboardingOverallProgress(state, 'en').percent);
    }
    for (let i = 1; i < percents.length; i += 1) {
      assert.ok(
        percents[i] >= percents[i - 1],
        `percent fell from ${percents[i - 1]} to ${percents[i]} at answer ${i}`
      );
    }
  });

  it('maps every OnboardingPhase into progress milestones', () => {
    for (const phase of ALL_ONBOARDING_PHASES) {
      const state: OnboardingState = {
        ...pastLaunchBase(),
        phase,
        featureConsent: {
          custom_domain: true,
          online_card_checkout: true,
          calcom_bookings: true,
        },
        optionalExtrasSelectedIds: ['custom_domain', 'online_card_checkout', 'calcom_bookings'],
      };
      const milestones = buildOnboardingProgressMilestones(state);
      if (phase === 'feature_consent') {
        assert.ok(milestones.includes('optional_extras'));
        continue;
      }
      if (!milestones.includes(phase) && phase.startsWith('news_')) {
        continue;
      }
      assert.ok(
        milestones.includes(phase) || phase === 'products',
        `expected milestone for ${phase}, got ${milestones.join(',')}`
      );
      const { description } = onboardingOverallProgress(state, 'en');
      assert.ok(description.length > 0);
      const accountPhases = new Set<OnboardingPhase>([
        'language',
        'choose_plan',
        'account_email',
        'social_confirm',
        'account_names',
        'account_password',
      ]);
      if (!accountPhases.has(phase)) {
        assert.notEqual(
          sectionIdForOnboardingPhase(phase),
          'account',
          `${phase} must not resolve to account section`
        );
      }
    }
  });

  it('optional-extra follow-up phases progress monotonically in execution order', () => {
    const consent = {
      custom_domain: true,
      online_card_checkout: true,
      calcom_bookings: true,
    };
    const path: OnboardingState[] = [
      {
        ...pastLaunchBase(),
        phase: 'optional_extras',
        featureConsent: consent,
        optionalExtrasSelectedIds: ['custom_domain', 'online_card_checkout', 'calcom_bookings'],
        optionalExtrasCompleted: false,
      },
      {
        ...pastLaunchBase(),
        phase: 'optional_extras',
        featureConsent: consent,
        optionalExtrasCompleted: true,
      },
      {
        ...pastLaunchBase(),
        phase: 'custom_domain_name',
        featureConsent: consent,
      },
      {
        ...pastLaunchBase(),
        phase: 'calcom_booking_link',
        featureConsent: consent,
        requestedCustomDomain: 'shop.example.com',
      },
      {
        ...pastLaunchBase(),
        phase: 'payments_providers',
        featureConsent: consent,
        requestedCustomDomain: 'shop.example.com',
        calcomBookingUrl: 'https://cal.com/team/demo',
      },
      {
        ...pastLaunchBase(),
        phase: 'open_chat',
        featureConsent: consent,
        paymentProviderChoice: 'yoco',
      },
      {
        ...pastLaunchBase(),
        phase: 'answer_review',
        featureConsent: consent,
        paymentProviderChoice: 'yoco',
      },
      { ...pastLaunchBase(), phase: 'review', featureConsent: consent },
      { ...pastLaunchBase(), phase: 'complete', featureConsent: consent },
    ];

    let prev = -1;
    for (const state of path) {
      const pct = onboardingOverallProgress(state, 'en').percent;
      assert.ok(
        pct >= prev,
        `progress dropped from ${prev} to ${pct} on phase ${state.phase}`
      );
      prev = pct;
    }
  });

  it('collector milestones follow custom_domain → calcom → payments script order', () => {
    const consent = {
      custom_domain: true,
      online_card_checkout: true,
      calcom_bookings: true,
    };
    const state = {
      ...pastLaunchBase(),
      featureConsent: consent,
      optionalExtrasSelectedIds: ['custom_domain', 'online_card_checkout', 'calcom_bookings'],
      optionalExtrasCompleted: true,
      phase: 'optional_extras' as const,
    };
    const milestones = buildOnboardingProgressMilestones(state);
    const extrasIdx = milestones.indexOf('optional_extras');
    const domainIdx = milestones.indexOf('custom_domain_name');
    const calcomIdx = milestones.indexOf('calcom_booking_link');
    const paymentsIdx = milestones.indexOf('payments_providers');
    assert.ok(extrasIdx < domainIdx && domainIdx < calcomIdx && calcomIdx < paymentsIdx);

    const domainPct = onboardingOverallProgress(
      { ...state, phase: 'custom_domain_name' },
      'en'
    ).percent;
    const calcomPct = onboardingOverallProgress(
      { ...state, phase: 'calcom_booking_link', requestedCustomDomain: 'shop.example.com' },
      'en'
    ).percent;
    const paymentsPct = onboardingOverallProgress(
      {
        ...state,
        phase: 'payments_providers',
        requestedCustomDomain: 'shop.example.com',
        calcomBookingUrl: 'https://cal.com/demo',
      },
      'en'
    ).percent;
    assert.ok(domainPct < calcomPct && calcomPct < paymentsPct);
  });

  it('open_chat precedes review in progress units', () => {
    const base = { ...pastLaunchBase(), featureConsent: { custom_domain: true } };
    const chatPct = onboardingOverallProgress({ ...base, phase: 'open_chat' }, 'en').percent;
    const reviewPct = onboardingOverallProgress({ ...base, phase: 'review' }, 'en').percent;
    assert.ok(chatPct < reviewPct);
  });

  it('calcom_booking_link uses booking copy, not account setup', () => {
    const state = {
      ...pastLaunchBase(),
      phase: 'calcom_booking_link' as const,
      featureConsent: { calcom_bookings: true },
    };
    const progress = onboardingOverallProgress(state, 'en');
    assert.match(progress.description, /booking/i);
    assert.ok(onboardingProgressUnits(state).current > onboardingProgressUnits(pastLaunchBase()).current);
  });

  it('review section advances with sub-phase', () => {
    const extras = {
      ...pastLaunchBase(),
      phase: 'optional_extras' as const,
      featureConsent: { custom_domain: true },
      optionalExtrasSelectedIds: ['custom_domain'],
    };
    const review = { ...extras, phase: 'review' as const, optionalExtrasCompleted: true };
    const extrasProgress = onboardingOverallProgress(extras, 'en');
    const reviewProgress = onboardingOverallProgress(review, 'en');
    assert.ok(reviewProgress.percent >= extrasProgress.percent);
    assert.ok(onboardingProgressForPhase(review, 'en').stepInSection >= 1);
  });
});