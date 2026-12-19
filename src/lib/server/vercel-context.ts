const VERCEL_API = 'https://api.vercel.com';

export type VercelTeamSummary = {
  id: string;
  slug: string;
  name?: string;
};

export type VercelUserSummary = {
  id?: string;
  username?: string;
  email?: string;
  defaultTeamId?: string | null;
};

export type VercelTeamResolution = {
  teamId: string | null;
  teamSlug: string | null;
  source: 'env' | 'defaultTeamId' | 'first-team' | 'personal';
  configuredTeamId: string | null;
  configuredTeamValid: boolean | null;
  user: VercelUserSummary;
  teams: VercelTeamSummary[];
};

let contextPromise: Promise<VercelTeamResolution> | null = null;

function vercelHeaders(): Record<string, string> {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw new Error('VERCEL_TOKEN is not configured');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export function vercelUrl(path: string, teamId: string | null): string {
  if (!teamId) return `${VERCEL_API}${path}`;
  const joiner = path.includes('?') ? '&' : '?';
  return `${VERCEL_API}${path}${joiner}teamId=${encodeURIComponent(teamId)}`;
}

export function resetVercelTeamContextCache(): void {
  contextPromise = null;
}

export function pickTeamFromEnvAndDiscovery(
  configuredId: string | undefined,
  user: VercelUserSummary,
  teams: VercelTeamSummary[]
): Omit<VercelTeamResolution, 'user' | 'teams' | 'configuredTeamId' | 'configuredTeamValid'> & {
  configuredTeamValid: boolean | null;
} {
  const teamById = new Map(teams.map((t) => [t.id, t]));

  if (configuredId) {
    const match = teamById.get(configuredId);
    if (match) {
      return {
        teamId: match.id,
        teamSlug: match.slug,
        source: 'env',
        configuredTeamValid: true,
      };
    }
    return {
      teamId: null,
      teamSlug: null,
      source: 'env',
      configuredTeamValid: false,
    };
  }

  if (user.defaultTeamId && teamById.has(user.defaultTeamId)) {
    const match = teamById.get(user.defaultTeamId)!;
    return {
      teamId: match.id,
      teamSlug: match.slug,
      source: 'defaultTeamId',
      configuredTeamValid: null,
    };
  }

  if (teams.length > 0) {
    return {
      teamId: teams[0].id,
      teamSlug: teams[0].slug,
      source: 'first-team',
      configuredTeamValid: null,
    };
  }

  return {
    teamId: null,
    teamSlug: null,
    source: 'personal',
    configuredTeamValid: null,
  };
}

export async function resolveVercelTeamContext(
  options?: { forceRefresh?: boolean }
): Promise<VercelTeamResolution> {
  if (options?.forceRefresh) contextPromise = null;
  if (!contextPromise) {
    contextPromise = loadVercelTeamContext();
  }
  return contextPromise;
}

async function loadVercelTeamContext(): Promise<VercelTeamResolution> {
  const configuredTeamId = process.env.VERCEL_TEAM_ID?.trim() || null;

  const userRes = await fetch(`${VERCEL_API}/v2/user`, { headers: vercelHeaders() });
  if (!userRes.ok) {
    throw new Error(
      `Vercel token could not load your user profile (${userRes.status}). Check VERCEL_TOKEN.`
    );
  }
  const user = (await userRes.json()) as VercelUserSummary;

  const teamsRes = await fetch(`${VERCEL_API}/v2/teams?limit=50`, { headers: vercelHeaders() });
  if (!teamsRes.ok) {
    throw new Error(`Vercel token could not list teams (${teamsRes.status}).`);
  }
  const teamsPayload = (await teamsRes.json()) as { teams?: VercelTeamSummary[] };
  const teams = teamsPayload.teams ?? [];

  const picked = pickTeamFromEnvAndDiscovery(
    configuredTeamId ?? undefined,
    user,
    teams
  );

  if (configuredTeamId && picked.configuredTeamValid === false) {
    const teamList = teams.map((t) => `${t.slug} (${t.id})`).join(', ') || 'none';
    throw new Error(
      `VERCEL_TEAM_ID is set to "${configuredTeamId}" but that team is not accessible with this token. ` +
        `Teams visible to this token: ${teamList}. Use a team id from that list or unset VERCEL_TEAM_ID to auto-pick.`
    );
  }

  return {
    ...picked,
    configuredTeamId,
    configuredTeamValid: picked.configuredTeamValid,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      defaultTeamId: user.defaultTeamId ?? null,
    },
    teams,
  };
}