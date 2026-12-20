import { readFile } from 'fs/promises';
import path from 'path';
import type { SiteConfig } from '@/lib/site-config';
import { parseSiteConfig } from '@/lib/site-config-schema';
import { mergeOwnerOverlayIntoSiteConfig } from '@/lib/site-config-owner-overlay';
import { loadOwnerOverlayFromBackend } from './backend-site-settings';

const BAKED_SITE_CONFIG_PATH = path.join(process.cwd(), 'site-config.json');
const E2E_PLACEHOLDER_SITE_CONFIG_PATH = path.join(
  process.cwd(),
  'e2e/fixtures/site-config-no-images.json'
);

function siteConfigPathOnDisk(): string {
  if (process.env.E2E_PLACEHOLDER_SITE === '1') {
    return E2E_PLACEHOLDER_SITE_CONFIG_PATH;
  }
  return BAKED_SITE_CONFIG_PATH;
}

/** Baked tenant config committed at publish (read-only on Vercel). */
export async function loadBakedSiteConfigFromDisk(): Promise<SiteConfig | null> {
  try {
    const raw = await readFile(siteConfigPathOnDisk(), 'utf8');
    const json = JSON.parse(raw) as { configured?: boolean };
    if (!json.configured) return null;
    return parseSiteConfig(json);
  } catch {
    return null;
  }
}

/** Baked site-config.json overlaid with owner settings from backend `SiteSetting`. */
export async function loadSiteConfigFromDisk(): Promise<SiteConfig | null> {
  const base = await loadBakedSiteConfigFromDisk();
  if (!base) return null;
  const overlay = await loadOwnerOverlayFromBackend(base.companyId);
  const merged = mergeOwnerOverlayIntoSiteConfig(base, overlay);
  if (process.env.E2E_PLACEHOLDER_SITE === '1') {
    return { ...merged, demoStorefrontNoImages: true };
  }
  return merged;
}

export async function readRawSiteConfigJson(): Promise<Record<string, unknown> | null> {
  try {
    const raw = await readFile(siteConfigPathOnDisk(), 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}