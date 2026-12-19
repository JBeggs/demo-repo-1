import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { paymentsProviderPromptLocalized } from '@/lib/i18n/onboarding-assistant-copy';

const LANGS = ['en', 'af', 'zu', 'xh'] as const;

describe('onboarding payment provider reminders', () => {
  for (const lang of LANGS) {
    it(`${lang}: mentions own merchant account before keys`, () => {
      const text = paymentsProviderPromptLocalized(lang).toLowerCase();
      assert.ok(text.includes('yoco'));
      assert.ok(!text.includes('payfast'));
      assert.ok(/merchant|handelaar|akhawunti/i.test(text));
      assert.ok(/whatsapp|e-?pos|imeyili/i.test(text));
    });
  }
});