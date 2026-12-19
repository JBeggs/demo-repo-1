import sharp from 'sharp';
import { pngBuffersToIco } from './png-to-ico';
import { contrastPassesAaBody } from '@/lib/color/contrast';
import { normalizeHex6 } from '@/lib/color/ensure-primary-contrast';
import type { CommitFile } from './github-single-repo';

const WIDE_LOGO_ASPECT = 1.3;

/** Keep in sync with `BRAND_ASSETS_DIR` in brand-assets-repo.ts */
const BRAND_ASSETS_DIR = 'public/images/brand';

export const BRAND_FAVICON_REPO = {
  faviconIco: `${BRAND_ASSETS_DIR}/favicon.ico`,
  icon32: `${BRAND_ASSETS_DIR}/icon.png`,
  apple180: `${BRAND_ASSETS_DIR}/apple-icon.png`,
  icon192: `${BRAND_ASSETS_DIR}/icon-192.png`,
  icon512: `${BRAND_ASSETS_DIR}/icon-512.png`,
  manifest: `${BRAND_ASSETS_DIR}/site.webmanifest`,
} as const;

export type BrandFaviconPublicPaths = {
  faviconUrl: string;
  iconUrl: string;
  appleTouchIconUrl: string;
  icon192Url: string;
  icon512Url: string;
  manifestUrl: string;
};

export type BrandFaviconGenerationResult = {
  files: CommitFile[];
  publicPaths: BrandFaviconPublicPaths;
  icon32Png: Buffer;
};

function repoPathToPublicUrl(repoPath: string): string {
  return `/${repoPath.replace(/^public\//, '')}`;
}

export function businessInitialFromSiteName(siteName: string): string {
  const trimmed = siteName.trim();
  const match = trimmed.match(/[A-Za-z0-9]/);
  return (match ? match[0] : 'S').toUpperCase();
}

function contrastingTextOnBrand(brandHex: string): string {
  const brand = normalizeHex6(brandHex) || '#2563EB';
  if (contrastPassesAaBody('#FFFFFF', brand)) return '#FFFFFF';
  if (contrastPassesAaBody('#111827', brand)) return '#111827';
  return '#FFFFFF';
}

async function squareLogoFromBuffer(
  logoBuffer: Buffer,
  opts: { brandColor: string; siteName: string }
): Promise<Buffer> {
  const meta = await sharp(logoBuffer).metadata();
  const w = meta.width || 1;
  const h = meta.height || 1;
  const aspect = w / h;
  const size = 512;

  if (aspect > WIDE_LOGO_ASPECT) {
    const brand = normalizeHex6(opts.brandColor) || '#2563EB';
    const text = contrastingTextOnBrand(brand);
    const initial = businessInitialFromSiteName(opts.siteName);
    const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${brand}"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" font-size="280" font-family="system-ui,-apple-system,sans-serif" font-weight="600" fill="${text}">${initial}</text>
</svg>`;
    return sharp(Buffer.from(svg)).png().toBuffer();
  }

  const padding = Math.round(size * 0.1);
  const inner = size - padding * 2;
  const resized = await sharp(logoBuffer)
    .rotate()
    .resize(inner, inner, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function resizePng(source: Buffer, dimension: number): Promise<Buffer> {
  return sharp(source)
    .resize(dimension, dimension, { fit: 'cover' })
    .png()
    .toBuffer();
}

/** Server-side favicon set from a logo image buffer (no cwd / tmp persistence). */
export async function generateBrandFaviconSet(params: {
  logoBuffer: Buffer;
  brandColor: string;
  siteName: string;
}): Promise<BrandFaviconGenerationResult> {
  const square = await squareLogoFromBuffer(params.logoBuffer, {
    brandColor: params.brandColor,
    siteName: params.siteName,
  });

  const [png16, png32, png48, png180, png192, png512] = await Promise.all([
    resizePng(square, 16),
    resizePng(square, 32),
    resizePng(square, 48),
    resizePng(square, 180),
    resizePng(square, 192),
    resizePng(square, 512),
  ]);

  const faviconIco = pngBuffersToIco([
    { size: 16, data: png16 },
    { size: 32, data: png32 },
    { size: 48, data: png48 },
  ]);

  const publicPaths: BrandFaviconPublicPaths = {
    faviconUrl: repoPathToPublicUrl(BRAND_FAVICON_REPO.faviconIco),
    iconUrl: repoPathToPublicUrl(BRAND_FAVICON_REPO.icon32),
    appleTouchIconUrl: repoPathToPublicUrl(BRAND_FAVICON_REPO.apple180),
    icon192Url: repoPathToPublicUrl(BRAND_FAVICON_REPO.icon192),
    icon512Url: repoPathToPublicUrl(BRAND_FAVICON_REPO.icon512),
    manifestUrl: repoPathToPublicUrl(BRAND_FAVICON_REPO.manifest),
  };

  const manifestJson = JSON.stringify(
    {
      name: params.siteName,
      short_name: params.siteName.slice(0, 12),
      icons: [
        { src: publicPaths.icon192Url, sizes: '192x192', type: 'image/png' },
        { src: publicPaths.icon512Url, sizes: '512x512', type: 'image/png' },
      ],
      theme_color: normalizeHex6(params.brandColor) || '#2563EB',
      background_color: normalizeHex6(params.brandColor) || '#2563EB',
      display: 'standalone',
    },
    null,
    2
  );

  const files: CommitFile[] = [
    { path: BRAND_FAVICON_REPO.faviconIco, content: faviconIco.toString('base64'), encoding: 'base64' },
    { path: BRAND_FAVICON_REPO.icon32, content: png32.toString('base64'), encoding: 'base64' },
    { path: BRAND_FAVICON_REPO.apple180, content: png180.toString('base64'), encoding: 'base64' },
    { path: BRAND_FAVICON_REPO.icon192, content: png192.toString('base64'), encoding: 'base64' },
    { path: BRAND_FAVICON_REPO.icon512, content: png512.toString('base64'), encoding: 'base64' },
    { path: BRAND_FAVICON_REPO.manifest, content: manifestJson, encoding: 'utf-8' },
  ];

  return { files, publicPaths, icon32Png: png32 };
}

export function isWideLogoAspect(width: number, height: number): boolean {
  if (height <= 0) return false;
  return width / height > WIDE_LOGO_ASPECT;
}