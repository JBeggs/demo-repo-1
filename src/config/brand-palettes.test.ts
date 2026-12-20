import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BRAND_PALETTES } from './brand-palettes';
import { contrastPassesAaBody } from '@/lib/color/contrast';

describe('brand palettes contrast', () => {
  it('every preset primary passes WCAG AA white text on primary (4.5:1)', () => {
    for (const palette of BRAND_PALETTES) {
      assert.ok(
        contrastPassesAaBody('#FFFFFF', palette.primary),
        `${palette.id} primary ${palette.primary} fails AA`
      );
    }
  });
});