/**
 * Pixel sizes for onboarding brand images. One place, used by the generation prompt, the
 * server-side packing of candidates and the picker.
 *
 * Banner target 2560x1024 (5:2). Why this size (measured on the launched storefront home hero,
 * which is `object-cover` over a full-width box that is 512 CSS px tall from 768px up and
 * 24rem (about 394px) on phones):
 *   - 1440 wide @1x needs 1440x512, @2x needs 2880x1024
 *   - 1920 wide @1x needs 1920x512, @2x needs 3840x1024
 *   - 2560 wide @1x needs 2560x512, @2x needs 5120x1024
 *   - 390 wide  @2x needs 780x788,  @3x needs 1170x1182
 * 2560 px wide is native at 1x on every desktop width and at 2x up to 1280 CSS px; 1024 px tall
 * is the full 2x height of the desktop hero and covers the phone hero at 2x without upscaling.
 * Nothing in the pipeline resizes the banner: what the image source returns is what is stored,
 * committed and served.
 */
export const BANNER_TARGET_WIDTH = 2560;
export const BANNER_TARGET_HEIGHT = 1024;

/** Picker preview thumbnails: wide enough to be sharp in the wizard card (banner tiles are wide). */
export const LOGO_PREVIEW_MAX_PX = 320;
export const BANNER_PREVIEW_MAX_WIDTH = 1280;

/**
 * The full banner is encoded once, at its own pixel size, as high quality JPEG. A 2560x1024 PNG
 * can exceed the 5 MB upload limit and the 4.5 MB request body limit on Vercel (the banner is
 * sent in the launch request); JPEG at this quality keeps every pixel of resolution.
 */
export const BANNER_FULL_JPEG_QUALITY = 90;

export type ImagePixelSize = { width: number; height: number };

export function bannerMeetsTargetSize(size: ImagePixelSize): boolean {
  return size.width >= BANNER_TARGET_WIDTH && size.height >= BANNER_TARGET_HEIGHT;
}

export function formatPixelSize(size: ImagePixelSize): string {
  return `${size.width}\u00d7${size.height}`;
}

export const BANNER_TARGET_LABEL = `${BANNER_TARGET_WIDTH}\u00d7${BANNER_TARGET_HEIGHT}`;
