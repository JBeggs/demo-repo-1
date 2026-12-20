import type { SiteConfig } from '../site-config';
import {
  baseRepoNameFromCompany,
  legacyBareRepoNameFromCompany,
  legacySiteSlugRepoName,
  repoNameWithSuffix,
} from '../repo-name';
import { getFile, repoExists, renameRepository } from './github';

async function readSiteConfigFromRepo(
  owner: string,
  repoName: string
): Promise<SiteConfig | null> {
  const file = await getFile(owner, repoName, 'site-config.json');
  if (!file?.content) return null;
  try {
    const decoded = Buffer.from(file.content, 'base64').toString('utf8');
    return JSON.parse(decoded) as SiteConfig;
  } catch {
    return null;
  }
}

async function repoOwnedByCompany(
  owner: string,
  repoName: string,
  companyId: string
): Promise<boolean> {
  if (!(await repoExists(owner, repoName))) return false;
  const cfg = await readSiteConfigFromRepo(owner, repoName);
  if (!cfg) return false;
  return cfg.companyId === companyId;
}

async function pickAvailableRepoName(
  owner: string,
  company: { id: string; name: string; slug: string }
): Promise<string> {
  const base = baseRepoNameFromCompany(company);

  if (!(await repoExists(owner, base))) return base;

  const baseCfg = await readSiteConfigFromRepo(owner, base);
  if (baseCfg?.companyId === company.id) return base;

  for (let n = 2; n < 100; n += 1) {
    const candidate = repoNameWithSuffix(base, n);
    if (!(await repoExists(owner, candidate))) return candidate;
    const cfg = await readSiteConfigFromRepo(owner, candidate);
    if (cfg?.companyId === company.id) return candidate;
  }

  throw new Error('Could not find an available GitHub repository name for this company');
}

export type ResolvedCompanyRepo = {
  repoName: string;
  renameFrom: string | null;
  reusedExisting: boolean;
};

export async function resolveCompanyGithubRepo(
  owner: string,
  company: { id: string; slug: string; name: string },
  hints?: { githubRepo?: string; githubRepoName?: string }
): Promise<ResolvedCompanyRepo> {
  const hintedName =
    hints?.githubRepoName ||
    (hints?.githubRepo ? hints.githubRepo.split('/').pop() : null);

  if (hintedName) {
    if (await repoOwnedByCompany(owner, hintedName, company.id)) {
      return { repoName: hintedName, renameFrom: null, reusedExisting: true };
    }
    if (!(await repoExists(owner, hintedName))) {
      return { repoName: hintedName, renameFrom: null, reusedExisting: false };
    }
  }

  const targetName = await pickAvailableRepoName(owner, company);

  const tryRenameLegacy = async (legacyName: string): Promise<ResolvedCompanyRepo | null> => {
    if (!(await repoExists(owner, legacyName))) return null;
    const legacyCfg = await readSiteConfigFromRepo(owner, legacyName);
    if (legacyCfg && legacyCfg.companyId !== company.id) return null;
    if (legacyName !== targetName) {
      return { repoName: targetName, renameFrom: legacyName, reusedExisting: true };
    }
    return { repoName: legacyName, renameFrom: null, reusedExisting: true };
  };

  const fromSitePrefix = await tryRenameLegacy(legacySiteSlugRepoName(company.slug));
  if (fromSitePrefix) return fromSitePrefix;

  const bare = legacyBareRepoNameFromCompany(company);
  if (bare !== targetName) {
    const fromBare = await tryRenameLegacy(bare);
    if (fromBare) return fromBare;
  }

  if (await repoExists(owner, targetName)) {
    return { repoName: targetName, renameFrom: null, reusedExisting: true };
  }
  return { repoName: targetName, renameFrom: null, reusedExisting: false };
}

export async function applyGithubRepoRename(
  owner: string,
  fromRepo: string,
  toRepo: string
): Promise<void> {
  if (fromRepo === toRepo) return;
  await renameRepository(owner, fromRepo, toRepo);
}

export { readSiteConfigFromRepo };