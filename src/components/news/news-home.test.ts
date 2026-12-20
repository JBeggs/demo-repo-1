import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { NewsHomeView } from './news-home';
import { newsDemoArticles, newsDemoConfig } from '@/lib/storefront/news-demo-fixture';

describe('news homepage newsletter', () => {
  it('hides signup without newsletter_signup consent', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(NewsHomeView, {
          config: { ...newsDemoConfig, featureConsent: {} },
          articles: newsDemoArticles,
        })
      )
    );
    assert.ok(!html.includes('Email for updates'));
    assert.ok(!html.includes('Subscribe'));
  });

  it('shows signup when newsletter_signup consent is accepted', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(NewsHomeView, {
          config: {
            ...newsDemoConfig,
            siteMode: 'commerce',
            billingPlanId: 'free',
            featureConsent: { newsletter_signup: true },
          },
          articles: newsDemoArticles,
        })
      )
    );
    assert.ok(html.includes('Email for updates'));
    assert.ok(html.includes('Subscribe'));
  });
});