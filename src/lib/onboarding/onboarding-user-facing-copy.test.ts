import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { AI_PLANS } from '@/config/ai-allowances';
import { ONBOARDING_PRICING_CATALOG } from '@/config/onboarding-pricing-catalog';
import { newsPlanGentleMention } from '@/lib/i18n/onboarding-pricing-copy';
import { aiUsageUiString } from '@/lib/i18n/ai-usage-ui';
import { uiString } from '@/lib/i18n/onboarding-ui';

const BANNED = [/PROPOSED/i, /\bTODO\b/, /\bconfig\b/i, /__[\w]+__/];

const ONBOARDING_UI_KEYS = [
  'resetExplain',
  'resetConfirmDialog',
  'resetPendingMessage',
  'accountPasswordPrompt',
  'passwordSaved',
  'moreLanguagesNeedAi',
  'productsIntroPrompt',
  'assistantSubtitle',
] as const;

const AI_USAGE_KEYS = [
  'usageCountLabel',
  'tooltipTitle',
  'tooltipReset',
  'tooltipCounts',
  'tooltipCredits',
  'ariaUsage',
] as const;

function scan(label: string, text: string) {
  for (const pattern of BANNED) {
    assert.ok(!pattern.test(text), `${label} must not match ${pattern}: ${text}`);
  }
}

describe('user-facing onboarding copy hygiene', () => {
  it('onboarding UI strings (en/af/zu/xh) have no dev placeholders', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      for (const key of ONBOARDING_UI_KEYS) {
        scan(`onboarding-ui ${lang}.${key}`, uiString(lang, key));
      }
    }
  });

  it('AI usage UI strings have no dev placeholders', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      for (const key of AI_USAGE_KEYS) {
        scan(`ai-usage-ui ${lang}.${key}`, aiUsageUiString(lang, key, { used: 1, limit: 10, credits: 2, date: '1 Jan' }));
      }
    }
  });

  it('pricing catalog gentle mentions are customer-safe', () => {
    for (const entry of Object.values(ONBOARDING_PRICING_CATALOG)) {
      scan(`catalog ${entry.id}`, entry.gentleMention);
      if (entry.id === 'plan_news') {
        assert.ok(entry.gentleMention.includes('1 298'));
        assert.ok(entry.gentleMention.includes('2 500'));
      }
    }
  });

  it('news plan mention is localized (en/af/zu/xh) at final price', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      const mention = newsPlanGentleMention(lang);
      scan(`newsPlan ${lang}`, mention);
      assert.ok(mention.includes('1 298'));
      assert.ok(mention.includes('2 500'));
    }
    assert.equal(AI_PLANS.news.priceZar, 1298);
  });

  it('onboarding UI source has no banned tokens in English string literals', () => {
    const src = readFileSync('src/lib/i18n/onboarding-ui.ts', 'utf8');
    const enBlock = src.split('const af:')[0] ?? src;
    const literals = [...enBlock.matchAll(/'([^'\\]*(?:\\.[^'\\]*)*)'/g)].map((m) => m[1]);
    for (const lit of literals) {
      if (lit.length < 12) continue;
      scan('onboarding-ui en literal', lit);
    }
  });
});