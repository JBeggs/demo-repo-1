import assert from 'node:assert/strict';
import React from 'react';
import { describe, it } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProductCategorySelect } from './product-category-select';

describe('ProductCategorySelect', () => {
  it('renders category names and No category empty option', () => {
    const html = renderToStaticMarkup(
      React.createElement(ProductCategorySelect, {
        categories: [
          { id: 'id-a', slug: 'a', name: 'Pastries' },
          { id: 'id-b', slug: 'b', name: 'Bread' },
        ],
        value: '',
        onChange: () => {},
        onRefresh: async () => {},
        allowEmpty: true,
        emptyLabel: 'No category',
      })
    );
    assert.match(html, />No category</);
    assert.match(html, />Pastries</);
    assert.match(html, />Bread</);
    assert.match(html, /value="id-a"/);
    assert.doesNotMatch(html, /Category slug/i);
  });
});