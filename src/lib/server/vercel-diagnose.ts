import {
  resetVercelTeamContextCache,
  resolveVercelTeamContext,
  vercelUrl,
  type VercelTeamResolution,
} from './vercel-context';

function headers(): Record<string, string> {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw new Error('VERCEL_TOKEN is not configured');
  return { Authorization: `Bearer ${token}` };
}

export type VercelDiagnoseReport = {
  ok: boolean;
  summary: string;
  user: VercelTeamResolution['user'];
  teams: VercelTeamResolution['teams'];
  team: {
    chosenId: string | null;
    chosenSlug: string | null;
    source: string;
    configuredTeamId: string | null;
    configuredTeamValid: boolean | null;
  };
  permissions: {
    canListProjects: boolean;
    listProjectsStatus: number;
    canCreateEmptyProject: boolean;
    createEmptyProjectStatus: number;
    probeProjectId?: string;
    probeProjectDeleted?: boolean;
  };
  github: {
    templateRepo: string;
    companyRepo: string;
    templateVisibleToVercel: boolean | null;
    companyVisibleToVercel: boolean | null;
    linkTemplateStatus: number | null;
    linkCompanyStatus: number | null;
    notes: string[];
  };
  recommendations: string[];
};

async function probeGitRepoVisible(
  teamId: string | null,
  repoFullName: string
): Promise<{ visible: boolean | null; status: number }> {
  const encoded = encodeURIComponent(repoFullName);
  const url = vercelUrl(`/v1/integrations/git/github/repo/${encoded}`, teamId);
  const res = await fetch(url, { headers: headers() });
  if (res.status === 404) return { visible: false, status: 404 };
  if (res.ok) return { visible: true, status: res.status };
  return { visible: null, status: res.status };
}

async function probeLinkRepo(
  teamId: string | null,
  projectId: string,
  repoFullName: string
): Promise<number> {
  const res = await fetch(vercelUrl(`/v10/projects/${projectId}/link`, teamId), {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'github', repo: repoFullName }),
  });
  return res.status;
}

export async function runVercelDiagnose(params: {
  companyRepoFullName: string;
}): Promise<VercelDiagnoseReport> {
  resetVercelTeamContextCache();
  const recommendations: string[] = [];
  const templateRepo = process.env.GITHUB_TEMPLATE_REPO || 'JBeggs/Website-builder';

  let ctx: VercelTeamResolution;
  try {
    ctx = await resolveVercelTeamContext({ forceRefresh: true });
  } catch (err) {
    return {
      ok: false,
      summary: err instanceof Error ? err.message : 'Could not resolve Vercel team',
      user: {},
      teams: [],
      team: {
        chosenId: null,
        chosenSlug: null,
        source: 'personal',
        configuredTeamId: process.env.VERCEL_TEAM_ID || null,
        configuredTeamValid: false,
      },
      permissions: {
        canListProjects: false,
        listProjectsStatus: 0,
        canCreateEmptyProject: false,
        createEmptyProjectStatus: 0,
      },
      github: {
        templateRepo,
        companyRepo: params.companyRepoFullName,
        templateVisibleToVercel: null,
        companyVisibleToVercel: null,
        linkTemplateStatus: null,
        linkCompanyStatus: null,
        notes: [],
      },
      recommendations: [
        'Fix VERCEL_TEAM_ID and VERCEL_TOKEN, then run Check connection again.',
      ],
    };
  }

  if (!ctx.teamId && ctx.teams.length > 0) {
    recommendations.push(
      'No team was selected automatically — set VERCEL_TEAM_ID to one of the listed team ids.'
    );
  }

  const listRes = await fetch(vercelUrl('/v9/projects?limit=1', ctx.teamId), {
    headers: headers(),
  });
  const canListProjects = listRes.ok;
  if (!canListProjects) {
    recommendations.push(
      `Token cannot list projects for team "${ctx.teamSlug || ctx.teamId}" (${listRes.status}). Use a token from a team member with project create access.`
    );
  }

  const probeName = `publish-probe-${Date.now()}`.slice(0, 32);
  const createRes = await fetch(vercelUrl('/v11/projects', ctx.teamId), {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: probeName, framework: 'nextjs' }),
  });
  const canCreateEmptyProject = createRes.ok;
  let probeProjectId: string | undefined;
  if (createRes.ok) {
    const created = (await createRes.json()) as { id: string };
    probeProjectId = created.id;
  } else if (createRes.status === 403) {
    recommendations.push(
      `Create-project returned 403 on team "${ctx.teamSlug || ctx.teamId}". This usually means the token is personal/scoped wrong — set VERCEL_TEAM_ID to your team id and create a token with access to that team.`
    );
  }

  const templateProbe = await probeGitRepoVisible(ctx.teamId, templateRepo);
  const companyProbe = await probeGitRepoVisible(ctx.teamId, params.companyRepoFullName);

  const githubNotes: string[] = [];
  if (templateProbe.visible === false) {
    githubNotes.push(`Template repo ${templateRepo} is not visible to Vercel's GitHub app.`);
    recommendations.push(
      `Grant Vercel's GitHub app access to ${templateRepo} (or All repositories) under GitHub → Settings → Applications.`
    );
  }
  if (companyProbe.visible === false) {
    githubNotes.push(`Company repo ${params.companyRepoFullName} is not visible to Vercel yet.`);
    recommendations.push(
      `After the GitHub repo exists, grant Vercel's GitHub app access to ${params.companyRepoFullName}.`
    );
  }

  let linkTemplateStatus: number | null = null;
  const linkCompanyStatus: number | null = null;
  if (probeProjectId) {
    linkTemplateStatus = await probeLinkRepo(ctx.teamId, probeProjectId, templateRepo);
    if (linkTemplateStatus >= 400) {
      githubNotes.push(`Link test to template repo returned ${linkTemplateStatus}.`);
      recommendations.push(
        `Vercel could not link ${templateRepo} — check GitHub app repository access for Vercel.`
      );
    }
    await fetch(vercelUrl(`/v9/projects/${probeProjectId}`, ctx.teamId), {
      method: 'DELETE',
      headers: headers(),
    });
  }

  const ok =
    canListProjects &&
    canCreateEmptyProject &&
    templateProbe.visible !== false &&
    (companyProbe.visible !== false || companyProbe.visible === null);

  const summary = ok
    ? `Vercel token can create projects on team "${ctx.teamSlug || ctx.teamId || 'personal'}" and see GitHub repos.`
    : recommendations[0] ||
      'Vercel or GitHub connection needs attention — see recommendations below.';

  return {
    ok,
    summary,
    user: ctx.user,
    teams: ctx.teams,
    team: {
      chosenId: ctx.teamId,
      chosenSlug: ctx.teamSlug,
      source: ctx.source,
      configuredTeamId: ctx.configuredTeamId,
      configuredTeamValid: ctx.configuredTeamValid,
    },
    permissions: {
      canListProjects,
      listProjectsStatus: listRes.status,
      canCreateEmptyProject,
      createEmptyProjectStatus: createRes.status,
      probeProjectId,
      probeProjectDeleted: Boolean(probeProjectId),
    },
    github: {
      templateRepo,
      companyRepo: params.companyRepoFullName,
      templateVisibleToVercel: templateProbe.visible,
      companyVisibleToVercel: companyProbe.visible,
      linkTemplateStatus,
      linkCompanyStatus,
      notes: githubNotes,
    },
    recommendations,
  };
}
