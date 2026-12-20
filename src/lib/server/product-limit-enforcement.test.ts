import assert from 'node:assert/strict';
import { describe, it, before, after } from 'node:test';
import { mockBackend } from './mock-backend';
import { serverCreateProduct } from './backend-server';
import { ProductLimitError } from '@/lib/commerce/product-limits';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLAN_FEATURES } from '@/config/plan-features';

describe('server product limit enforcement (mock api)', () => {
  const prev = process.env.MOCK_API;
  const cfgPath = join(process.cwd(), 'site-config.json');
  const cfgBackup = readFileSync(cfgPath, 'utf8');

  before(() => {
    process.env.MOCK_API = 'true';
    const cfg = JSON.parse(cfgBackup) as Record<string, unknown>;
    cfg.billingPlanId = 'start';
    writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
  });

  after(() => {
    writeFileSync(cfgPath, cfgBackup);
    if (prev === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prev;
  });

  it('blocks create when mock catalog is at plan cap (site-config billingPlanId)', async () => {
    mockBackend.resetForTests();
    const cap = PLAN_FEATURES.start.maxProducts;
    const token = 'mock-access';
    const companyId = 'mock-company';
    for (let i = 0; i < cap; i += 1) {
      await mockBackend.createProduct({
        name: `P ${i}`,
        description: 'd',
        price: '1',
        image: 'https://example.com/x.png',
        category: 'cat',
      });
    }
    await assert.rejects(
      () =>
        serverCreateProduct(token, companyId, {
          name: 'One more',
          description: 'd',
          price: '1',
          image: 'https://example.com/x.png',
          category: 'cat',
        }),
      (err: unknown) => {
        assert.ok(err instanceof ProductLimitError);
        assert.equal(err.code, 'product_limit_exceeded');
        return true;
      }
    );
  });
});