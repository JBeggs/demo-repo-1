import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  logoAllowanceExceededMessage,
  userMessageDisplayText,
} from './onboarding-user-message';

describe('onboarding user message display', () => {
  it('shows option labels instead of internal quick-reply tokens', () => {
    assert.equal(
      userMessageDisplayText('Generate logo with AI', 'logo'),
      'Generate logo with AI'
    );
    assert.equal(userMessageDisplayText('__gen_logo__', 'logo'), 'Generate logo with AI');
    assert.equal(userMessageDisplayText('__gen_logo__', 'logo', 'af'), 'Genereer logo met KI');
    assert.equal(userMessageDisplayText('Skip', 'logo'), 'Skip');
    assert.equal(userMessageDisplayText('skip', 'logo'), 'Skip');
  });

  it('formats palette and brand_colors protocol as human-readable labels in any phase', () => {
    const paletteOnLogo = userMessageDisplayText('palette:rose', 'logo');
    const paletteOnColors = userMessageDisplayText('palette:rose', 'brand_colors');
    assert.match(paletteOnLogo, /^Brand colours:/);
    assert.match(paletteOnColors, /^Brand colours:/);
    assert.doesNotMatch(paletteOnLogo, /palette:rose/);
    const applyProtocol = userMessageDisplayText(
      'brand_colors:apply:#4F46E5:#818CF8',
      'contact'
    );
    assert.match(applyProtocol, /^Brand colours:/);
    assert.doesNotMatch(applyProtocol, /brand_colors:apply/);
  });

  it('logo allowance message is friendly and mentions upload/skip', () => {
    const msg = logoAllowanceExceededMessage({
      kind: 'logo',
      monthlyUsed: 10,
      monthlyLimit: 10,
    });
    assert.ok(msg.includes('10 of 10'));
    assert.ok(/upload|skip/i.test(msg));
    assert.ok(!/Upgrade your plan/i.test(msg));
  });
});