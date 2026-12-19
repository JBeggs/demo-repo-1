import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { featureConsentExplanation } from './feature-consent-copy';

const LANGS = ['en', 'af', 'zu', 'xh'] as const;

describe('feature consent copy', () => {
  for (const lang of LANGS) {
    it(`${lang}: online checkout mentions own merchant account and team connect`, () => {
      const { body } = featureConsentExplanation(lang, 'online_card_checkout');
      const lower = body.toLowerCase();
      assert.ok(lower.includes('yoco'));
      assert.ok(!lower.includes('payfast'));
      assert.ok(/merchant|handelaar|akhawunti/i.test(body));
      assert.ok(/team|span|thimu|iqela/i.test(body));
      assert.ok(/paste|plak|namathisele|ncamathisela/i.test(body));
    });
  }
});