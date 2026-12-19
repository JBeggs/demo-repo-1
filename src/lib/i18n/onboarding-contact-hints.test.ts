import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  ONBOARDING_ASSISTANT_MESSAGE_KEYS,
  assistantMessage,
} from './onboarding-assistant-copy';
import { uiString, type UiKey } from './onboarding-ui';
import { CONTEXT_FIELD_ORDER, contextPrompt } from '@/lib/onboarding/onboarding-context';

const LANGS = ['en', 'af', 'zu', 'xh'] as const;

/** Digits that look like sample SA mobile numbers in user-facing hints. */
const SAMPLE_PHONE_RE =
  /082\s*123\s*4567|\+27\s*82\s*123\s*4567|12\s*345\s*6789|123\s*4567/;

const CONTACT_UI_KEYS: UiKey[] = [
  'ownerEmailInvalid',
  'contactPhoneInvalid',
  'socialUrlInvalid',
  'ownerEmailExampleTap',
  'contactPhonePrompt',
  'contactIntroPrompt',
  'contactTypeDetailsPrompt',
];

function scanNoSamplePhones(label: string, text: string) {
  assert.ok(
    !SAMPLE_PHONE_RE.test(text),
    `${label} must not include sample phone numbers: ${text}`
  );
}

describe('onboarding contact hint hygiene', () => {
  it('validation and contact UI strings avoid sample phone numbers', () => {
    for (const lang of LANGS) {
      for (const key of CONTACT_UI_KEYS) {
        scanNoSamplePhones(`${lang}.${key}`, uiString(lang, key));
      }
    }
  });

  it('assistant script strings avoid sample phone numbers', () => {
    for (const lang of LANGS) {
      for (const key of ONBOARDING_ASSISTANT_MESSAGE_KEYS) {
        scanNoSamplePhones(`${lang}.${key}`, assistantMessage(lang, key));
      }
    }
  });

  it('context prompts avoid sample phone numbers', () => {
    for (const lang of LANGS) {
      for (const field of CONTEXT_FIELD_ORDER) {
        scanNoSamplePhones(
          `${lang}.context.${field}`,
          contextPrompt(field, lang)
        );
      }
    }
  });

  it('phone invalid hint describes format without a dialable example', () => {
    const en = uiString('en', 'contactPhoneInvalid');
    assert.match(en, /10-digit/i);
    assert.match(en, /\+27/);
    assert.ok(!SAMPLE_PHONE_RE.test(en));
    const af = uiString('af', 'contactPhoneInvalid');
    assert.match(af, /10/);
    assert.match(af, /\+27/);
  });

  it('onboarding i18n sources do not reintroduce 082 123 4567 samples', () => {
    for (const file of [
      'src/lib/i18n/onboarding-ui.ts',
      'src/lib/i18n/onboarding-ui-xh.ts',
      'src/lib/i18n/onboarding-assistant-copy.ts',
    ]) {
      const src = readFileSync(file, 'utf8');
      assert.ok(!SAMPLE_PHONE_RE.test(src), `${file} contains sample phone text`);
    }
  });

});