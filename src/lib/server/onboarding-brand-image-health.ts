import { mockApiEnabled } from './mock-backend';
import { cursorBrandImageAvailable } from './onboarding-brand-image-cursor';
import { brandImageConfigured } from './onboarding-generate-images-shared';

export type BrandImageHealthReport = {
  ok: boolean;
  mockApi: boolean;
  env: {
    CURSOR_API_KEY: boolean;
    AI_API_KEY: boolean;
    AI_IMAGE_MODEL: boolean;
    GITHUB_REPO: boolean;
    CURSOR_BRAND_REPO_URL: boolean;
    CURSOR_BRAND_REPO_BRANCH: boolean;
  };
  capabilities: {
    cursorAgent: boolean;
    brandImageGeneration: boolean;
  };
};

/** Booleans only — never expose secret values. */
export function getBrandImageHealthReport(): BrandImageHealthReport {
  const env = {
    CURSOR_API_KEY: Boolean(process.env.CURSOR_API_KEY?.trim()),
    AI_API_KEY: Boolean(process.env.AI_API_KEY?.trim()),
    AI_IMAGE_MODEL: Boolean(process.env.AI_IMAGE_MODEL?.trim()),
    GITHUB_REPO: Boolean(process.env.GITHUB_REPO?.trim()),
    CURSOR_BRAND_REPO_URL: Boolean(
      process.env.CURSOR_BRAND_REPO_URL?.trim() ||
        process.env.CURSOR_RESEARCH_REPO_URL?.trim()
    ),
    CURSOR_BRAND_REPO_BRANCH: Boolean(
      process.env.CURSOR_BRAND_REPO_BRANCH?.trim() ||
        process.env.CURSOR_RESEARCH_BRANCH?.trim()
    ),
  };
  const mockApi = mockApiEnabled();
  const cursorAgent = cursorBrandImageAvailable();
  const brandImageGeneration = brandImageConfigured();
  return {
    ok: brandImageGeneration,
    mockApi,
    env,
    capabilities: {
      cursorAgent,
      brandImageGeneration,
    },
  };
}