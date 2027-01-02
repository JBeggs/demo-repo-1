import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planCheckoutPriceBreakdown } from '@/config/billing-checkout';
import {
  assertPlanCheckoutQuoteMatchesExpected,
  parsePlanCheckoutQuoteFields,
  validatePlanCheckoutQuoteAgainstExpected,
} from './plan-checkout-quote';

describe('plan checkout quote validation', () => {
  const startMonthly = planCheckoutPriceBreakdown('start', 'monthly');
  const startAnnual = planCheckoutPriceBreakdown('start', 'annual');

  it('first paid checkout monthly: setup_fee 1000, not already paid', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 99,
      setup_fee_zar: 1000,
      setup_fee_already_paid: false,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(validatePlanCheckoutQuoteAgainstExpected(parsed.quote, startMonthly), null);
    assert.doesNotThrow(() =>
      assertPlanCheckoutQuoteMatchesExpected(parsed.quote, startMonthly)
    );
  });

  it('first paid checkout annual: setup_fee 800, not already paid', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 990,
      setup_fee_zar: 800,
      setup_fee_already_paid: false,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(validatePlanCheckoutQuoteAgainstExpected(parsed.quote, startAnnual), null);
  });

  it('subsequent upgrade: setup_fee 0 when already paid', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 249,
      setup_fee_zar: 0,
      setup_fee_already_paid: true,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const growMonthly = planCheckoutPriceBreakdown('grow', 'monthly');
    assert.equal(validatePlanCheckoutQuoteAgainstExpected(parsed.quote, growMonthly), null);
    assert.doesNotThrow(() =>
      assertPlanCheckoutQuoteMatchesExpected(parsed.quote, growMonthly)
    );
  });

  it('rejects plan_amount_zar mismatch (no silent accept)', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 1,
      setup_fee_zar: 1000,
      setup_fee_already_paid: false,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.match(
      validatePlanCheckoutQuoteAgainstExpected(parsed.quote, startMonthly)!,
      /expected 99/
    );
  });

  it('rejects setup_fee_already_paid with non-zero setup_fee_zar', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 99,
      setup_fee_zar: 1000,
      setup_fee_already_paid: true,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.match(
      validatePlanCheckoutQuoteAgainstExpected(parsed.quote, startMonthly)!,
      /expected 0/
    );
  });

  it('rejects setup_fee 0 when not marked already paid', () => {
    const parsed = parsePlanCheckoutQuoteFields({
      plan_amount_zar: 99,
      setup_fee_zar: 0,
      setup_fee_already_paid: false,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.match(
      validatePlanCheckoutQuoteAgainstExpected(parsed.quote, startMonthly)!,
      /expected 1000/
    );
  });

  it('parse fails when plan_amount_zar is missing', () => {
    const parsed = parsePlanCheckoutQuoteFields({ setup_fee_zar: 1000 });
    assert.equal(parsed.ok, false);
    if (parsed.ok) return;
    assert.match(parsed.error, /plan_amount_zar/);
  });
});