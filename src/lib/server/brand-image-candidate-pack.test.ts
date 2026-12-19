import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { packBrandImageCandidatesForClient, thumbnailWebpFromBuffer } from './brand-image-candidate-pack';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('brand image candidate pack', () => {
  it('returns inline data URLs only (no candidate HTTP route)', async () => {
    const packed = await packBrandImageCandidatesForClient({
      kind: 'logo',
      dataUrls: [TINY_PNG, TINY_PNG, TINY_PNG],
    });
    assert.equal(packed.previewUrls.length, 3);
    assert.ok(packed.previewUrls.every((u) => u.startsWith('data:image/webp;base64,')));
    assert.ok(packed.fullUrls.every((u) => u.startsWith('data:image/')));
    assert.ok(!packed.previewUrls.some((u) => u.includes('/api/onboarding')));
  });

  it('packs four large png payloads into compact webp previews', async () => {
    const bigPngBuffer = await sharp({
      create: { width: 1600, height: 1600, channels: 3, background: { r: 80, g: 120, b: 200 } },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    assert.ok(bigPngBuffer.length > 500_000, 'fixture png should be large');
    const bigPng = `data:image/png;base64,${bigPngBuffer.toString('base64')}`;
    const packed = await packBrandImageCandidatesForClient({
      kind: 'logo',
      dataUrls: [bigPng, bigPng, bigPng, bigPng],
    });
    assert.equal(packed.previewUrls.length, 4);
    for (let i = 0; i < 4; i += 1) {
      const thumbB64 = packed.previewUrls[i]!.split(',')[1] || '';
      const thumbBytes = Buffer.from(thumbB64, 'base64').length;
      assert.ok(thumbBytes < 120_000, `preview ${i} should be small`);
    }
  });

  it('thumbnail helper returns webp bytes', async () => {
    const src = Buffer.from(TINY_PNG.split(',')[1], 'base64');
    const thumb = await thumbnailWebpFromBuffer(src);
    assert.ok(thumb.length > 0 && thumb.length < src.length + 5000);
  });
});