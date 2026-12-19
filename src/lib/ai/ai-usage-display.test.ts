import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aiUsagePeriodResetDate,
  aiUsageRingFraction,
  aiUsageRingTone,
  formatAiUsageCountLabel,
} from './ai-usage-display';

describe('AiUsageRing display helpers', () => {
  it('tones at 80% and when full', () => {
    assert.equal(aiUsageRingTone(7, 10), 'green');
    assert.equal(aiUsageRingTone(8, 10), 'amber');
    assert.equal(aiUsageRingTone(10, 10), 'red');
  });

  it('fraction clamps 0–1', () => {
    assert.equal(aiUsageRingFraction(3, 10), 0.3);
    assert.equal(aiUsageRingFraction(15, 10), 1);
  });

  it('formats count label', () => {
    assert.equal(formatAiUsageCountLabel(3, 10), '3 / 10 AI edits');
  });

  it('reset date is first of next month UTC', () => {
    const d = aiUsagePeriodResetDate('2026-11');
    assert.ok(d);
    assert.equal(d!.getUTCFullYear(), 2026);
    assert.equal(d!.getUTCMonth(), 11);
    assert.equal(d!.getUTCDate(), 1);
  });
});