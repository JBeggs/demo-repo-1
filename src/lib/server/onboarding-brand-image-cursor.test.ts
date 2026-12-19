import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  pickBrandImageArtifactPaths,
  bytesToDataUrl,
  buildLogoPrompt,
  buildBannerPrompt,
  BRAND_IMAGE_AGENT_NO_GIT_LINE,
} from './onboarding-brand-image-cursor';

describe('onboarding brand image cursor artifacts', () => {
  it('picks numbered logo and banner paths for a file stem', () => {
    const stem = 'karoo-honey-a1b2';
    const items = [
      { path: `artifacts/onboarding-brand/${stem}-logo-2.png` },
      { path: `artifacts/onboarding-brand/${stem}-logo-1.png` },
      { path: `onboarding-brand/${stem}-logo-3.png` },
      { path: `chat-uploads/${stem}-logo-1.png` },
      { path: `artifacts/onboarding-brand/${stem}-banner-1.jpg` },
    ];
    const logos = pickBrandImageArtifactPaths(items, stem, 'logo');
    assert.deepEqual(logos, [
      `artifacts/onboarding-brand/${stem}-logo-1.png`,
      `artifacts/onboarding-brand/${stem}-logo-2.png`,
      `onboarding-brand/${stem}-logo-3.png`,
    ]);
    assert.equal(pickBrandImageArtifactPaths(items, stem, 'logo').includes(`chat-uploads/${stem}-logo-1.png`), false);
    const banners = pickBrandImageArtifactPaths(items, stem, 'banner');
    assert.deepEqual(banners, [`artifacts/onboarding-brand/${stem}-banner-1.jpg`]);
  });

  it('bytesToDataUrl encodes png', () => {
    const url = bytesToDataUrl(Buffer.from('x'), 'image/png');
    assert.match(url, /^data:image\/png;base64,/);
  });

  it('logo and banner prompts forbid Git commits', () => {
    const base = {
      businessName: 'Shop',
      whatYouSell: 'Goods',
      brandColor: '#111',
      fileStem: 'shop-abcd',
      branch: 'main',
    };
    const logo = buildLogoPrompt(base);
    const banner = buildBannerPrompt(base);
    for (const prompt of [logo, banner]) {
      assert.match(prompt, /Do NOT commit, push, or create branches or PRs/);
      assert.ok(!/Optionally mirror copies/i.test(prompt));
      assert.ok(!/Optionally commit copies/i.test(prompt));
      assert.ok(!/Git branch/i.test(prompt));
    }
    assert.ok(logo.includes(BRAND_IMAGE_AGENT_NO_GIT_LINE));
    assert.ok(banner.includes(BRAND_IMAGE_AGENT_NO_GIT_LINE));
    assert.match(logo, /Mobile Shop|Shop/);
    assert.match(logo, /readable lettering/i);
  });
});