import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sfString, STOREFRONT_UI_EN, type SfKey } from './storefront-ui';

const KEYS = Object.keys(STOREFRONT_UI_EN) as SfKey[];

/** Shop name and other owner content may stay Latin in rendered output; skip pure-placeholder EN rows. */
function enIsShopNamePlaceholderOnly(value: string): boolean {
  const trimmed = value.trim();
  if (/^\{name\}$/.test(trimmed)) return true;
  if (/^\{shop\}$/.test(trimmed)) return true;
  return false;
}

describe('storefront-ui zu copy', () => {
  it('sfString(zu, key) does not return the English table value', () => {
    for (const key of KEYS) {
      const en = STOREFRONT_UI_EN[key];
      if (enIsShopNamePlaceholderOnly(en)) continue;
      const zu = sfString('zu', key);
      assert.notEqual(
        zu,
        en,
        `Expected zu translation for ${key}, got English: ${en}`
      );
    }
  });

  it('interpolates shop name without substituting English UI sentences', () => {
    const zu = sfString('zu', 'communityTitle', { name: 'River Market' });
    assert.ok(zu.includes('River Market'));
    assert.notEqual(zu, STOREFRONT_UI_EN.communityTitle);
  });
});