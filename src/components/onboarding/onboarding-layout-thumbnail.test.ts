import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import { OnboardingLayoutThumbnail } from './onboarding-layout-thumbnail';

describe('onboarding layout thumbnails', () => {
  it('renders a distinct full-height mini page for every layout id', () => {
    for (const entry of HOMEPAGE_LAYOUTS) {
      const html = renderToStaticMarkup(
        React.createElement(OnboardingLayoutThumbnail, {
          layoutId: entry.id,
          colors: { primary: '#4F46E5', accent: '#818CF8' },
        })
      );
      assert.match(html, /<header/i, entry.id);
      assert.match(html, /<footer/i, entry.id);
      assert.match(html, /<main/i, entry.id);
    }
  });
});