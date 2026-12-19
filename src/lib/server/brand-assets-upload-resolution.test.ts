import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { brandAssetsForRepoCommit } from './brand-assets-repo';
import { IMAGE_UPLOAD_MAX_BYTES } from '@/lib/uploads/image-upload-policy';

/** Photo-like upload (gradients + noise + a size label) so it behaves like an owner's photo. */
async function ownerPhoto(width: number, height: number, format: 'jpeg' | 'png'): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  let seed = 11;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = (seed >> 16) % 20;
      const i = (y * width + x) * 3;
      raw[i] = Math.min(255, Math.floor((x / width) * 210) + n);
      raw[i + 1] = Math.min(255, Math.floor((y / height) * 190) + n);
      raw[i + 2] = 80 + n;
    }
  }
  const img = sharp(raw, { raw: { width, height, channels: 3 } });
  return format === 'jpeg' ? img.jpeg({ quality: 92 }).toBuffer() : img.png().toBuffer();
}

async function committed(state: Parameters<typeof brandAssetsForRepoCommit>[0], name: string) {
  const out = await brandAssetsForRepoCommit(state);
  const file = out.files.find((f) => f.path.startsWith(`public/images/brand/${name}.`));
  assert.ok(file, `${name} file is committed`);
  const bytes = Buffer.from(file!.content as string, 'base64');
  const meta = await sharp(bytes).metadata();
  return { path: file!.path, bytes, width: meta.width, height: meta.height, out };
}

describe('owner-uploaded banner and logo keep their full resolution at launch', () => {
  for (const [w, h] of [
    [3000, 1200],
    [4000, 3000],
  ] as const) {
    it(`${w}x${h} JPEG upload is committed byte for byte, same pixel size`, async () => {
      const banner = await ownerPhoto(w, h, 'jpeg');
      const logo = await ownerPhoto(w, h, 'jpeg');
      assert.ok(banner.length < IMAGE_UPLOAD_MAX_BYTES, 'test upload is within the 5 MB limit');
      const state = {
        ...emptyOnboardingState(),
        bannerDataUrl: `data:image/jpeg;base64,${banner.toString('base64')}`,
        logoDataUrl: `data:image/jpeg;base64,${logo.toString('base64')}`,
      };
      const b = await committed(state, 'hero-banner');
      assert.equal(b.path, 'public/images/brand/hero-banner.jpg');
      assert.deepEqual([b.width, b.height], [w, h], 'banner keeps uploaded pixel size');
      assert.ok(b.bytes.equals(banner), 'banner bytes are exactly the uploaded file');
      assert.equal(b.out.bannerPublicPath, '/images/brand/hero-banner.jpg');

      const l = await committed(state, 'logo');
      assert.equal(l.path, 'public/images/brand/logo.jpg');
      assert.deepEqual([l.width, l.height], [w, h], 'logo keeps uploaded pixel size');
      assert.ok(l.bytes.equals(logo), 'logo bytes are exactly the uploaded file');
    });
  }

  it('3000x1200 PNG upload is committed unchanged as PNG', async () => {
    const banner = await ownerPhoto(3000, 1200, 'png');
    const state = {
      ...emptyOnboardingState(),
      bannerDataUrl: `data:image/png;base64,${banner.toString('base64')}`,
    };
    const b = await committed(state, 'hero-banner');
    assert.equal(b.path, 'public/images/brand/hero-banner.png');
    assert.deepEqual([b.width, b.height], [3000, 1200]);
    assert.ok(b.bytes.equals(banner));
  });
});
