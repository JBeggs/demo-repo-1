import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { footerVariantCopy, headerVariantCopy } from './onboarding-layout-variant-copy';

describe('layout variant copy i18n', () => {
  it('has af/zu/xh descriptions for every header and footer id', () => {
    const headerIds = ['balanced', 'centered', 'compact', 'split'] as const;
    const footerIds = ['standard', 'minimal', 'columns'] as const;
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      for (const id of headerIds) {
        const c = headerVariantCopy(lang, id);
        assert.ok(c.label.length > 2);
        assert.ok(c.description.length > 8);
      }
      for (const id of footerIds) {
        const c = footerVariantCopy(lang, id);
        assert.ok(c.label.length > 2);
        assert.ok(c.description.length > 8);
      }
    }
  });
});