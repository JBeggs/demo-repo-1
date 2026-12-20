import { emptyOnboardingState, type OnboardingState } from './types';

/** Minimal onboarding state that phase-resume keeps on the products step. */
function basePastProducts(chatLanguage: string): OnboardingState {
  return {
    ...emptyOnboardingState(),
    billingPlanId: 'free',
    chatLanguage,
    email: 'o@test.com',
    password: 'x',
    companyName: 'Shop',
    whatYouSell: 'Handmade goods',
    description: 'Handmade goods',
    contextSkipped: {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    },
    addressLine: 'Online only',
    contactEmail: 'o@test.com',
    contactPhoneSkipped: true,
    social: {},
    pageContentSkipped: { about: true, contact: true, shop: true },
    productsSkipped: true,
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
  };
}

export function stateAtBrandColorsPhase(chatLanguage: string = 'en'): OnboardingState {
  return {
    ...basePastProducts(chatLanguage),
    phase: 'brand_colors',
  };
}

export function stateAtLayoutPhase(chatLanguage: string = 'en'): OnboardingState {
  return {
    ...basePastProducts(chatLanguage),
    phase: 'layout',
    brandColor: '#4F46E5',
    secondaryColor: '#818CF8',
    brandColorsConfirmed: true,
    brandingStep: undefined,
  };
}

export function stateAtProductsPhase(chatLanguage: string = 'en'): OnboardingState {
  return {
    ...basePastProducts(chatLanguage),
    phase: 'products',
    brandColor: '#4F46E5',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    productsSkipped: false,
    productCollectStep: 'intro',
    products: [],
  };
}