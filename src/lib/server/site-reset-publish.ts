import { writeFile } from 'fs/promises';
import path from 'path';
import {
  isGithubRepoConfigured,
  mockPublishFiles,
  publishFilesToMainRepo,
} from './github-single-repo';
import { mockApiEnabled } from './mock-backend';
import { SiteResetExecutionError } from './site-reset-execution-error';

export const SITE_RESET_VERCEL_WAIT_TIMEOUT_MS = 12 * 60 * 1000;

export function siteResetGithubNotConfiguredUserMessage(): string {
  return 'Cannot publish the reset to your site repository from this server. Ask your host to enable GitHub publishing, then try again.';
}

export function siteResetGithubNotConfiguredDebugMessage(): string {
  return 'GITHUB_TOKEN and/or GITHUB_REPO is not configured on this deployment.';
}

export function siteResetPublishFailedUserMessage(): string {
  return 'Publishing the reset to your repository failed. Try again in a few minutes or contact support.';
}

export function siteResetVercelWaitTimeoutUserMessage(): string {
  return 'The rebuild is taking longer than expected. Check your hosting dashboard for the deployment, or try this reset again.';
}

export function siteResetVercelWaitTimedOut(
  progress: { waitingVercelSince?: number; updatedAt: number },
  nowMs = Date.now()
): boolean {
  const since = progress.waitingVercelSince ?? progress.updatedAt;
  return nowMs - since > SITE_RESET_VERCEL_WAIT_TIMEOUT_MS;
}

export async function publishSiteResetConfigToRepository(configJson: string): Promise<{
  commitSha: string;
  mergedSha: string;
  branch: string;
}> {
  if (!isGithubRepoConfigured()) {
    throw new SiteResetExecutionError(
      siteResetGithubNotConfiguredUserMessage(),
      siteResetGithubNotConfiguredDebugMessage()
    );
  }

  try {
    if (mockApiEnabled()) {
      const configPath = path.join(process.cwd(), 'site-config.json');
      await writeFile(configPath, configJson, 'utf8');
      const mock = await mockPublishFiles();
      return {
        commitSha: mock.commitSha,
        mergedSha: mock.mergedSha,
        branch: mock.branch,
      };
    }
    const published = await publishFilesToMainRepo({
      message: 'chore: paid site reset — return to onboarding',
      files: [{ path: 'site-config.json', content: configJson }],
    });
    return {
      commitSha: published.commitSha,
      mergedSha: published.mergedSha,
      branch: published.branch,
    };
  } catch (err) {
    const debug = err instanceof Error ? err.message : String(err);
    throw new SiteResetExecutionError(siteResetPublishFailedUserMessage(), debug);
  }
}