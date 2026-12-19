import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import {
  businessInitialFromSiteName,
  generateBrandFaviconSet,
  isWideLogoAspect,
} from './brand-favicon';

describe('brand favicon', () => {
  it('detects wide wordmark aspect ratio', () => {
    assert.equal(isWideLogoAspect(400, 100), true);
    assert.equal(isWideLogoAspect(200, 200), false);
    assert.equal(isWideLogoAspect(260, 200), false);
    assert.equal(isWideLogoAspect(261, 200), true);
  });

  it('uses business initial for wide logos', async () => {
    const wide = await sharp({
      create: { width: 400, height: 80, channels: 3, background: { r: 200, g: 200, b: 200 } },
    })
      .png()
      .toBuffer();
    const initial = businessInitialFromSiteName('Riverside Bakery');
    assert.equal(initial, 'R');
    const set = await generateBrandFaviconSet({
      logoBuffer: wide,
      brandColor: '#1D4ED8',
      siteName: 'Riverside Bakery',
    });
    assert.equal(set.files.length, 6);
    assert.ok(set.publicPaths.faviconUrl.endsWith('/favicon.ico'));
    const squareMeta = await sharp(set.icon32Png).metadata();
    assert.equal(squareMeta.width, 32);
    assert.equal(squareMeta.height, 32);
  });

  it('fits square logos with padding', async () => {
    const square = await sharp({
      create: { width: 200, height: 200, channels: 4, background: { r: 10, g: 120, b: 10, alpha: 1 } },
    })
      .png()
      .toBuffer();
    const set = await generateBrandFaviconSet({
      logoBuffer: square,
      brandColor: '#2563EB',
      siteName: 'Demo',
    });
    assert.ok(set.icon32Png.length > 100);
  });
});