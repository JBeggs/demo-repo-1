import sharp from 'sharp';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { createBrandImageCandidateSetId } from './brand-image-candidate-store';
import {
  BANNER_FULL_JPEG_QUALITY,
  BANNER_PREVIEW_MAX_WIDTH,
  LOGO_PREVIEW_MAX_PX,
  type ImagePixelSize,
} from '@/lib/brand-image-spec';

export function parseImageDataUrl(dataUrl: string): { mime: string; buffer: Buffer } {
  const comma = dataUrl.indexOf(',');
  if (comma < 0 || !dataUrl.startsWith('data:')) {
    throw new Error('invalid_image_data_url');
  }
  const header = dataUrl.slice(5, comma);
  const mime = header.replace(/;base64$/i, '');
  if (!mime || !header.endsWith(';base64')) {
    throw new Error('invalid_image_data_url');
  }
  return {
    mime,
    buffer: Buffer.from(dataUrl.slice(comma + 1), 'base64'),
  };
}

/** Preview only. Never used as the stored or launched image. */
export async function thumbnailWebpFromBuffer(
  input: Buffer,
  maxWidth: number = LOGO_PREVIEW_MAX_PX,
  maxHeight: number = LOGO_PREVIEW_MAX_PX
): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize(maxWidth, maxHeight, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
}

/** Same pixels, smaller file: JPEG at the banner's own width and height (no resize). */
export async function bannerFullJpegFromBuffer(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .jpeg({ quality: BANNER_FULL_JPEG_QUALITY, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toBuffer();
}

export async function pixelSizeOfBuffer(input: Buffer): Promise<ImagePixelSize> {
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height) throw new Error('image_size_unreadable');
  const swapped = (meta.orientation ?? 1) >= 5;
  return swapped
    ? { width: meta.height, height: meta.width }
    : { width: meta.width, height: meta.height };
}

function bufferToDataUrl(mime: string, buffer: Buffer): string {
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

/**
 * Instance-independent previews: compact webp thumbs + full data URLs in the done JSON.
 * Client stashes these in memory (never localStorage). No /tmp or candidate HTTP route.
 * `fullSizes` are the pixel sizes of the full images the user will actually get.
 */
export async function packBrandImageCandidatesForClient(params: {
  kind: 'logo' | 'banner';
  dataUrls: string[];
  job?: OnboardingBrandImageCursorJob;
}): Promise<{
  setId: string;
  previewUrls: string[];
  fullUrls: string[];
  fullSizes: ImagePixelSize[];
}> {
  const setId = await createBrandImageCandidateSetId();
  const previewUrls: string[] = [];
  const fullUrls: string[] = [];
  const fullSizes: ImagePixelSize[] = [];
  const banner = params.kind === 'banner';

  for (const dataUrl of params.dataUrls.slice(0, 4)) {
    const { mime, buffer } = parseImageDataUrl(dataUrl);
    const thumb = banner
      ? await thumbnailWebpFromBuffer(buffer, BANNER_PREVIEW_MAX_WIDTH, BANNER_PREVIEW_MAX_WIDTH)
      : await thumbnailWebpFromBuffer(buffer);
    previewUrls.push(bufferToDataUrl('image/webp', thumb));
    if (banner) {
      const jpeg = await bannerFullJpegFromBuffer(buffer);
      fullUrls.push(bufferToDataUrl('image/jpeg', jpeg));
      fullSizes.push(await pixelSizeOfBuffer(jpeg));
    } else {
      fullUrls.push(bufferToDataUrl(mime || 'image/png', buffer));
      fullSizes.push(await pixelSizeOfBuffer(buffer));
    }
  }

  void params.job;

  return { setId, previewUrls, fullUrls, fullSizes };
}
