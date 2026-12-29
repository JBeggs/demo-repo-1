import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WALKTHROUGH_COPY_EN, wtString, type WalkthroughKey } from './walkthrough-copy';
import {
  HOSTING_FEE_ZAR_ANNUAL,
  HOSTING_FEE_ZAR_MONTHLY,
  walkthroughBill,
  walkthroughMonthlyBill,
  walkthroughPlanFacts,
} from '@/config/walkthrough-pricing';
import { SETUP_FEE_ANNUAL_ZAR, SETUP_FEE_ZAR } from '@/config/billing-checkout';
import { AI_PLANS } from '@/config/ai-allowances';
import { PLAN_FEATURES } from '@/config/plan-features';

const KEYS = Object.keys(WALKTHROUGH_COPY_EN) as WalkthroughKey[];
const PLACEHOLDER = /\{[a-zA-Z]+\}/g;

describe('walkthrough copy', () => {
  for (const lang of ['af', 'zu', 'xh'] as const) {
    it(`${lang}: every key is translated (no English value)`, () => {
      for (const key of KEYS) {
        assert.notEqual(wtString(lang, key), WALKTHROUGH_COPY_EN[key], `${lang}.${key} is English`);
      }
    });
    it(`${lang}: keeps the same placeholders as English`, () => {
      for (const key of KEYS) {
        const en = (WALKTHROUGH_COPY_EN[key].match(PLACEHOLDER) || []).sort();
        const tr = (wtString(lang, key).match(PLACEHOLDER) || []).sort();
        assert.deepEqual(tr, en, `${lang}.${key} placeholders`);
      }
    });
  }
  it('fills placeholders', () => {
    assert.equal(wtString('en', 'stepOf', { n: 2, total: 4 }), 'Step 2 of 4');
  });
});

describe('walkthrough pricing', () => {
  it('hosting: R49 a month, R490 a year', () => {
    assert.equal(HOSTING_FEE_ZAR_MONTHLY, 49);
    assert.equal(HOSTING_FEE_ZAR_ANNUAL, 490);
  });
  it('Free = R0 plan + hosting; paid plans include hosting', () => {
    assert.deepEqual(walkthroughMonthlyBill('free'), {
      planMonthlyZar: 0,
      hostingMonthlyZar: 49,
      totalMonthlyZar: 49,
      totalAnnualZar: 490,
    });
    const start = walkthroughMonthlyBill('start');
    assert.equal(start.planMonthlyZar, AI_PLANS.start.priceZar);
    assert.equal(start.hostingMonthlyZar, 0);
    assert.equal(start.totalAnnualZar, AI_PLANS.start.priceZar * 10);
  });
  it('setup fee is separate from recurring totals', () => {
    const free = walkthroughBill('free', 'monthly');
    assert.equal(free.setupFeeOnceOffZar, 0);
    assert.equal(free.totalRecurringMonthlyZar, 49);
    const startMonthly = walkthroughBill('start', 'monthly');
    assert.equal(startMonthly.setupFeeOnceOffZar, SETUP_FEE_ZAR);
    assert.equal(startMonthly.totalRecurringMonthlyZar, AI_PLANS.start.priceZar);
    const startAnnual = walkthroughBill('start', 'annual');
    assert.equal(startAnnual.setupFeeOnceOffZar, SETUP_FEE_ANNUAL_ZAR);
    assert.equal(startAnnual.totalRecurringAnnualZar, AI_PLANS.start.priceZar * 10);
  });
  it('plan facts match the wizard plan cards sources', () => {
    for (const id of ['free', 'start', 'grow', 'news'] as const) {
      const f = walkthroughPlanFacts(id);
      assert.equal(f.maxProducts, PLAN_FEATURES[id].maxProducts);
      assert.equal(f.monthlyAiEdits, AI_PLANS[id].monthlyEdits);
      assert.equal(f.cardCheckout, PLAN_FEATURES[id].onlineCheckout);
    }
  });
});
