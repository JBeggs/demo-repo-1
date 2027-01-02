import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatPlanPriceLine, formatSetupFeeOnceOffLine, planPublicLabel } from './plan-display';
import { formatZarAmount } from './zar-format';

describe('planPublicLabel', () => {
  it('marks News as Beta', () => {
    assert.match(planPublicLabel('news'), /Beta/);
    assert.equal(planPublicLabel('start'), 'Start');
  });

  it('formats ZAR with space thousands separator', () => {
    assert.equal(formatZarAmount(1298), 'R1 298');
    assert.equal(formatZarAmount(449), 'R449');
    assert.match(formatPlanPriceLine('business', 'monthly', 'en'), /R449\/mo/);
    assert.match(formatPlanPriceLine('news', 'monthly', 'en'), /R1 298\/mo/);
  });

  it('setup fee lines for paid and free plans', () => {
    assert.match(formatSetupFeeOnceOffLine('free', 'monthly', 'en'), /R0/);
    assert.match(formatSetupFeeOnceOffLine('start', 'monthly', 'en'), /R1 000/);
    assert.match(formatSetupFeeOnceOffLine('start', 'annual', 'en'), /R800/);
    assert.match(formatSetupFeeOnceOffLine('start', 'annual', 'en'), /20%/);
  });
});