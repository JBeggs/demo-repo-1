import type { OnboardingState } from '@/lib/onboarding/types';
import type { BrandFaviconPublicPaths } from './brand-favicon';
import { generateBrandFaviconSet } from './brand-favicon';
import type { CommitFile } from './github-single-repo';

/** Matches Riverside Herald-style static brand assets (see LESSONS.md). */
export const BRAND_ASSETS_DIR = 'public/images/brand';
export const BRAND_LOGO_REPO_PATH = `${BRAND_ASSETS_DIR}/logo`;
export const BRAND_BANNER_REPO_PATH = `${BRAND_ASSETS_DIR}/hero-banner`;

export type BrandRepoAssets = {
  files: CommitFile[];
  logoPublicPath?: string;
  bannerPublicPath?: string;
  faviconPublicPaths?: BrandFaviconPublicPaths;
};

function extForMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('svg')) return 'svg';
  return 'png';
}

function parseDataUrl(dataUrl: string): { base64: string; mime: string } | null {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return { mime: m[1], base64: m[2] };
}

async function remoteToBase64(url: string): Promise<{ base64: string; mime: string } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const mime = res.headers.get('content-type') || 'image/png';
    const buf = Buffer.from(await res.arrayBuffer());
    return { base64: buf.toString('base64'), mime };
  } catch {
    return null;
  }
}

async function imageSourceToBase64(
  source: string | undefined
): Promise<{ base64: string; mime: string } | null> {
  if (!source?.trim()) return null;
  if (source.startsWith('data:image')) return parseDataUrl(source);
  if (/^https?:\/\//i.test(source)) return remoteToBase64(source);
  return null;
}

/** Build GitHub commit files and public site paths for logo + hero banner. */
export async function brandAssetsForRepoCommit(
  state: OnboardingState
): Promise<BrandRepoAssets> {
  const files: CommitFile[] = [];
  let logoPublicPath: string | undefined;
  let bannerPublicPath: string | undefined;
  let faviconPublicPaths: BrandFaviconPublicPaths | undefined;

  const logo = await imageSourceToBase64(state.logoDataUrl);
  if (logo) {
    const ext = extForMime(logo.mime);
    const repoPath = `${BRAND_LOGO_REPO_PATH}.${ext}`;
    files.push({
      path: repoPath,
      content: logo.base64,
      encoding: 'base64',
    });
    logoPublicPath = `/${BRAND_ASSETS_DIR.replace(/^public\//, '')}/logo.${ext}`;

    const logoBuffer = Buffer.from(logo.base64, 'base64');
    const favicons = await generateBrandFaviconSet({
      logoBuffer,
      brandColor: state.brandColor || '#2563EB',
      siteName: state.companyName?.trim() || 'Site',
    });
    files.push(...favicons.files);
    faviconPublicPaths = favicons.publicPaths;
  }

  const banner = await imageSourceToBase64(state.bannerDataUrl);
  if (banner) {
    const ext = extForMime(banner.mime);
    const repoPath = `${BRAND_BANNER_REPO_PATH}.${ext}`;
    files.push({
      path: repoPath,
      content: banner.base64,
      encoding: 'base64',
    });
    bannerPublicPath = `/${BRAND_ASSETS_DIR.replace(/^public\//, '')}/hero-banner.${ext}`;
  }

  return { files, logoPublicPath, bannerPublicPath, faviconPublicPaths };
}