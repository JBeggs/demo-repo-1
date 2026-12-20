import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import {
  BANNER_TARGET_HEIGHT,
  BANNER_TARGET_WIDTH,
  BANNER_TARGET_LABEL,
  bannerMeetsTargetSize,
} from '@/lib/brand-image-spec';
import { IMAGE_UPLOAD_MAX_BYTES } from '@/lib/uploads/image-upload-policy';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import {
  parseImageDataUrl,
  packBrandImageCandidatesForClient,
} from './brand-image-candidate-pack';
import { brandAssetsForRepoCommit } from './brand-assets-repo';
import { buildBannerPrompt } from './onboarding-brand-image-cursor';
import {
  brandImageCandidateFullSize,
  fetchBrandImageCandidateDataUrl,
  rememberBrandImageCandidateSizes,
  rememberBrandImageCandidateUrlPairs,
} from '@/lib/onboarding/onboarding-brand-image-candidate-client';
import { stashBrandPreviewMemoryKeys } from '@/lib/onboarding/brand-image-preview-memory';

/** A photo-like image (smooth gradients plus noise) so compression behaves like a real banner. */
async function mockGeneratedPng(width: number, height: number): Promise<string> {
  const raw = Buffer.alloc(width * height * 3);
  let seed = 7;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed >> 16) % 24;
      const i = (y * width + x) * 3;
      raw[i] = Math.min(255, Math.floor((x / width) * 200) + noise);
      raw[i + 1] = Math.min(255, Math.floor((y / height) * 180) + noise);
      raw[i + 2] = Math.min(255, 90 + noise);
    }
  }
  const png = await sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

async function sizeOf(dataUrl: string) {
  const { buffer } = parseImageDataUrl(dataUrl);
  const meta = await sharp(buffer).metadata();
  return { width: meta.width, height: meta.height, format: meta.format, bytes: buffer.length };
}

describe('banner resolution', () => {
  it('target is 2560x1024 and the generation prompt asks for exactly that size', () => {
    assert.equal(BANNER_TARGET_WIDTH, 2560);
    assert.equal(BANNER_TARGET_HEIGHT, 1024);
    const prompt = buildBannerPrompt({
      businessName: 'Harbor Cafe',
      whatYouSell: 'Coffee',
      brandColor: '#0d9488',
      fileStem: 'harbor-abcd',
      branch: 'main',
    });
    assert.match(prompt, new RegExp(BANNER_TARGET_LABEL));
    assert.match(prompt, /do not generate a smaller image/i);
    assert.doesNotMatch(prompt, /1536/);
    assert.ok(bannerMeetsTargetSize({ width: 2560, height: 1024 }));
    assert.ok(!bannerMeetsTargetSize({ width: 1536, height: 512 }));
  });

  it('packs a target-size banner without changing its pixel size (full image and reported size)', async () => {
    const generated = await mockGeneratedPng(BANNER_TARGET_WIDTH, BANNER_TARGET_HEIGHT);
    const original = await sizeOf(generated);
    assert.deepEqual([original.width, original.height], [2560, 1024]);

    const packed = await packBrandImageCandidatesForClient({ kind: 'banner', dataUrls: [generated] });
    assert.deepEqual(packed.fullSizes, [{ width: 2560, height: 1024 }]);
    const full = await sizeOf(packed.fullUrls[0]);
    assert.deepEqual([full.width, full.height], [2560, 1024], 'full image keeps 2560x1024');
    assert.equal(full.format, 'jpeg');
    assert.ok(full.bytes < IMAGE_UPLOAD_MAX_BYTES, 'full banner fits the 5 MB upload limit');
    assert.ok(full.bytes < original.bytes, 'jpeg is smaller than the png it came from');

    const preview = await sizeOf(packed.previewUrls[0]);
    assert.equal(preview.format, 'webp');
    assert.equal(preview.width, 1280, 'banner preview is sharp enough for the wide picker tile');
    assert.equal(preview.height, 512);
  });

  it('never upscales a smaller banner: it keeps its own size and reports it', async () => {
    const small = await mockGeneratedPng(1536, 512);
    const packed = await packBrandImageCandidatesForClient({ kind: 'banner', dataUrls: [small] });
    assert.deepEqual(packed.fullSizes, [{ width: 1536, height: 512 }]);
    const full = await sizeOf(packed.fullUrls[0]);
    assert.deepEqual([full.width, full.height], [1536, 512]);
  });

  it('logos are passed through byte for byte; only the preview is a thumbnail', async () => {
    const logo = await mockGeneratedPng(512, 512);
    const packed = await packBrandImageCandidatesForClient({ kind: 'logo', dataUrls: [logo] });
    assert.equal(packed.fullUrls[0], logo);
    assert.deepEqual(packed.fullSizes, [{ width: 512, height: 512 }]);
    const preview = await sizeOf(packed.previewUrls[0]);
    assert.equal(preview.width, 320);
  });

  it('launch commits the picked banner at full resolution, unchanged', async () => {
    const generated = await mockGeneratedPng(BANNER_TARGET_WIDTH, BANNER_TARGET_HEIGHT);
    const packed = await packBrandImageCandidatesForClient({ kind: 'banner', dataUrls: [generated] });
    const state = { ...emptyOnboardingState(), bannerDataUrl: packed.fullUrls[0] };
    const out = await brandAssetsForRepoCommit(state);
    const file = out.files.find((f) => f.path === 'public/images/brand/hero-banner.jpg');
    assert.ok(file, 'hero-banner.jpg is committed');
    assert.equal(out.bannerPublicPath, '/images/brand/hero-banner.jpg');
    assert.equal(file!.encoding, 'base64');
    const committed = Buffer.from(file!.content as string, 'base64');
    const original = parseImageDataUrl(packed.fullUrls[0]).buffer;
    assert.ok(committed.equals(original), 'committed bytes are exactly the picked image');
    const meta = await sharp(committed).metadata();
    assert.deepEqual([meta.width, meta.height], [2560, 1024]);
  });

  it('picking a candidate resolves to the full image, never the preview thumbnail', async () => {
    const generated = await mockGeneratedPng(BANNER_TARGET_WIDTH, BANNER_TARGET_HEIGHT);
    const packed = await packBrandImageCandidatesForClient({ kind: 'banner', dataUrls: [generated] });
    const previewKeys = stashBrandPreviewMemoryKeys(packed.previewUrls);
    const fullKeys = stashBrandPreviewMemoryKeys(packed.fullUrls);
    rememberBrandImageCandidateUrlPairs(previewKeys, fullKeys);
    rememberBrandImageCandidateSizes(previewKeys, packed.fullSizes);

    assert.deepEqual(brandImageCandidateFullSize(previewKeys[0]), { width: 2560, height: 1024 });
    const picked = await fetchBrandImageCandidateDataUrl(previewKeys[0]);
    assert.equal(picked, packed.fullUrls[0]);
    const meta = await sizeOf(picked);
    assert.deepEqual([meta.width, meta.height], [2560, 1024]);
  });
});
