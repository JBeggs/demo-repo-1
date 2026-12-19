import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseProductCsv, productCsvTemplate } from './products-csv';

describe('parseProductCsv', () => {
  it('maps columns by header name', () => {
    const csv = `status,sku,name,price,description,category_slug,stock_quantity
active,SKU-1,Widget,12.50,A widget,blue-widgets,5`;
    const parsed = parseProductCsv(csv);
    assert.ok(Array.isArray(parsed));
    if (!Array.isArray(parsed)) return;
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]!.name, 'Widget');
    assert.equal(parsed[0]!.category_slug, 'blue-widgets');
    assert.equal(parsed[0]!.sku, 'SKU-1');
  });

  it('errors when a required header is missing', () => {
    const result = parseProductCsv(
      'name,price,description,category_slug,stock_quantity,sku\nFoo,1,desc,shop,1,SKU1'
    );
    assert.ok(result && 'message' in result);
    if (!result || !('message' in result)) return;
    assert.match(result.message, /status/);
  });

  it('template parses round-trip', () => {
    const parsed = parseProductCsv(productCsvTemplate());
    assert.ok(Array.isArray(parsed));
    if (!Array.isArray(parsed)) return;
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]!.name, 'Sample Product');
  });
});