/**
 * Helpers for launching a Cursor Cloud Agent build from an owner-approved
 * Gemini change brief or site-clone blueprint.
 *
 * Rules:
 * - Zero retries or fallbacks — one clear execution path.
 * - Missing CURSOR_API_KEY or CURSOR_BRAND_REPO_URL throws immediately with the
 *   exact env var name in the error message.
 * - CURSOR_BRAND_REPO_URL falls back to the GITHUB_REPO slug pattern when
 *   CURSOR_BRAND_REPO_URL is absent, identical to brandRepoUrl().
 */

import {
  createCursorCloudAgent,
  fetchCursorAgentRecord,
  type CursorAgentCreateResult,
} from './cursor-cloud-agents';

/** Throws a plain error naming the missing variable — no fallback. */
export function requireCursorEnv(): { apiKey: string; repoUrl: string } {
  const apiKey = process.env.CURSOR_API_KEY?.trim();
  if (!apiKey) throw new Error('CURSOR_API_KEY is not configured');

  const explicit =
    process.env.CURSOR_BRAND_REPO_URL?.trim() ||
    process.env.CURSOR_RESEARCH_REPO_URL?.trim();
  if (explicit) return { apiKey, repoUrl: explicit };

  const slug = process.env.GITHUB_REPO?.trim();
  if (!slug) throw new Error('CURSOR_BRAND_REPO_URL is not configured');
  if (!/^[\w.-]+\/[\w.-]+$/.test(slug))
    throw new Error('CURSOR_BRAND_REPO_URL is not configured');
  return { apiKey, repoUrl: `https://github.com/${slug}` };
}

export type BuildLaunchResult = CursorAgentCreateResult;

/**
 * Launches a Cursor Cloud Agent with `autoCreatePR: true`.
 * Throws loudly if CURSOR_API_KEY or CURSOR_BRAND_REPO_URL is absent.
 */
export async function launchCursorBuild(params: {
  prompt: string;
  startingRef?: string;
}): Promise<BuildLaunchResult> {
  const { repoUrl } = requireCursorEnv(); // throws if env missing
  return createCursorCloudAgent({
    prompt: params.prompt,
    repoUrl,
    startingRef: params.startingRef || 'main',
    autoCreatePR: true,
  });
}

/**
 * Polls the latest agent record (status + PR URL) for a previously launched build.
 * Returns empty strings when CURSOR_API_KEY is absent (read-only status check
 * — does not throw, so the UI can still show the agent ID).
 */
export async function pollCursorBuildStatus(agentId: string): Promise<{
  status: string;
  prUrl: string;
  latestRunId: string;
}> {
  const record = await fetchCursorAgentRecord(agentId);
  return {
    status: record.status ?? '',
    prUrl: record.prUrl ?? '',
    latestRunId: record.latestRunId ?? '',
  };
}
