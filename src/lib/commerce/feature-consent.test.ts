import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyFeatureConsentBulk,
  applyFeatureConsentToConfigFields,
  commerceFromFeatureConsent,
  featureCatalogByPlanSections,
  featureConsentAccepted,
  featureConsentWithSiteDefaults,
  sanitizeFeatureConsentForSiteMode,
  featuresOfferedInOnboarding,
  integrationsFromFeatureConsent,
  nextFeatureConsentPrompt,
  ONBOARDING_PROMPTED_FEATURE_IDS,
  parseFeatureConsentReply,
} from './feature-consent';
import { emptyOnboardingState } from '@/lib/onboarding/types';

describe('feature consent', () => {
  it('parses yes no skip replies', () => {
    assert.equal(parseFeatureConsentReply('Yes'), true);
    assert.equal(parseFeatureConsentReply('No'), false);
    assert.equal(parseFeatureConsentReply('Skip'), false);
    assert.equal(parseFeatureConsentReply('maybe'), null);
    assert.equal(parseFeatureConsentReply('Ja', 'af'), true);
    assert.equal(parseFeatureConsentReply('Yebo', 'zu'), true);
    assert.equal(parseFeatureConsentReply('Hayi', 'xh'), false);
  });

  it('defaults commerce off without consent', () => {
    const commerce = commerceFromFeatureConsent('grow', {});
    assert.equal(commerce.onlineCheckoutEnabled, false);
    assert.equal(commerce.whatsappEmailEnquiriesEnabled, false);
    assert.equal(commerce.courierGuyRates, false);
  });

  it('enables enquiry cart checkout with consent', () => {
    const commerce = commerceFromFeatureConsent('free', {
      whatsapp_email_enquiries: true,
    });
    assert.equal(commerce.whatsappEmailEnquiriesEnabled, true);
    assert.equal(commerce.onlineCheckoutEnabled, false);
  });

  it('enables checkout only with consent and plan', () => {
    const start = commerceFromFeatureConsent('start', { online_card_checkout: true });
    assert.equal(start.onlineCheckoutEnabled, true);
    const free = commerceFromFeatureConsent('free', { online_card_checkout: true });
    assert.equal(free.onlineCheckoutEnabled, false);
  });

  it('enables newsletter provider on all plans with consent', () => {
    for (const planId of ['free', 'start', 'grow'] as const) {
      const integrations = integrationsFromFeatureConsent(planId, { newsletter_signup: true });
      assert.equal(integrations.newsletterProvider, 'backend', planId);
    }
  });

  it('offers only the short onboarding prompt set', () => {
    const state = { ...emptyOnboardingState(), whatYouSell: 'bakery', productsSkipped: true };
    const offered = featuresOfferedInOnboarding(state);
    assert.deepEqual(offered, ONBOARDING_PROMPTED_FEATURE_IDS);
    assert.ok(!offered.includes('storefront_contact_form'));
  });

  it('walks legacy one-by-one feature consent queue in prompt order', () => {
    const state = emptyOnboardingState();
    assert.ok(nextFeatureConsentPrompt({ ...state, whatYouSell: 'bakery' }));
    const answered = {
      ...state,
      whatYouSell: 'bakery',
      featureConsent: { whatsapp_email_enquiries: true },
    };
    assert.equal(nextFeatureConsentPrompt(answered), 'online_card_checkout');
  });

  it('defaults free storefront pages on when unset', () => {
    const resolved = featureConsentWithSiteDefaults(
      { newsletter_signup: true },
      { billingPlanId: 'free', siteMode: 'commerce' }
    );
    assert.equal(resolved.storefront_contact_form, true);
    assert.equal(resolved.storefront_faq_page, true);
    assert.equal(resolved.newsletter_signup, true);
    assert.equal(resolved.online_card_checkout, false);
    assert.equal(resolved.ai_assisted_edits, true);
    assert.equal(resolved.storefront_articles_promo, true);
    assert.equal(resolved.storefront_cookie_notice, true);
  });

  it('keeps explicit onboarding no for paid extras but not free-tier prompts', () => {
    const resolved = featureConsentWithSiteDefaults(
      { newsletter_signup: false, online_card_checkout: false },
      { billingPlanId: 'start', siteMode: 'commerce' }
    );
    assert.equal(resolved.newsletter_signup, false);
    assert.equal(resolved.online_card_checkout, false);
    assert.equal(resolved.whatsapp_email_enquiries, true);
  });

  it('select all and clear all touch only plan-available features', () => {
    const base = featureConsentWithSiteDefaults({}, { billingPlanId: 'free', siteMode: 'commerce' });
    const all = applyFeatureConsentBulk(base, 'free', 'commerce', 'select_available');
    assert.equal(all.ai_assisted_edits, true);
    assert.equal(all.online_card_checkout, false);
    const cleared = applyFeatureConsentBulk(all, 'free', 'commerce', 'clear_available');
    assert.equal(cleared.storefront_contact_form, false);
  });

  it('lists news plan section on commerce sites for locked upgrade display', () => {
    const sections = featureCatalogByPlanSections('commerce');
    const news = sections.find((s) => s.plan === 'news');
    assert.ok(news);
    assert.ok(news.features.some((f) => f.id === 'news_publisher_site'));
  });

  it('rejects news-only feature acceptance on commerce sites', () => {
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'news',
          siteMode: 'commerce',
          featureConsent: { news_publisher_site: true },
        },
        'news_publisher_site'
      ),
      false
    );
  });

  it('rejects commerce-only feature acceptance on news sites', () => {
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'grow',
          siteMode: 'news',
          featureConsent: { online_card_checkout: true },
        },
        'online_card_checkout'
      ),
      false
    );
  });

  it('sanitizes cross-mode consent on save', () => {
    const applied = applyFeatureConsentToConfigFields(
      'grow',
      { news_publisher_site: true, online_card_checkout: true },
      { siteMode: 'commerce' }
    );
    assert.equal(applied.featureConsent.news_publisher_site, false);
    assert.equal(applied.featureConsent.online_card_checkout, true);
  });

  it('sanitizeFeatureConsentForSiteMode clears news flags on commerce', () => {
    const clean = sanitizeFeatureConsentForSiteMode(
      { news_publisher_site: true },
      'commerce'
    );
    assert.equal(clean.news_publisher_site, false);
  });

  it('requires consent and plan for storefront acceptance', () => {
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'free',
          featureConsent: { newsletter_signup: true },
        },
        'newsletter_signup'
      ),
      true
    );
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'grow',
          featureConsent: { newsletter_signup: false },
        },
        'newsletter_signup'
      ),
      false
    );
  });
});