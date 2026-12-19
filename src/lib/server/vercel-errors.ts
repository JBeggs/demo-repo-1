export class VercelPublishError extends Error {
  userMessage: string;
  status: number;
  constructor(userMessage: string, status = 500, detail?: string) {
    super(detail || userMessage);
    this.name = 'VercelPublishError';
    this.userMessage = userMessage;
    this.status = status;
  }
}

type VercelErrorBody = {
  error?: { code?: string; message?: string; action?: string; resource?: string };
};

export function parseVercelErrorBody(text: string): VercelErrorBody {
  try {
    return JSON.parse(text) as VercelErrorBody;
  } catch {
    return {};
  }
}

export function explainProjectCreateFailure(params: {
  status: number;
  bodyText: string;
  teamSlug: string | null;
  teamId: string | null;
  withGit: boolean;
}): string {
  const parsed = parseVercelErrorBody(params.bodyText);
  const code = parsed.error?.code || '';
  const msg = parsed.error?.message || params.bodyText;

  if (params.status === 403 || code === 'forbidden') {
    const teamLabel = params.teamSlug || params.teamId || 'your personal account';
    if (!params.teamId) {
      return (
        `Vercel refused to create a project on your personal account. ` +
        `This token likely needs a team scope — set VERCEL_TEAM_ID to your team id ` +
        `(or leave it unset so we auto-pick defaultTeamId from GET /v2/user).`
      );
    }
    return (
      `Vercel refused to create a project on team "${teamLabel}". ` +
      `The token may lack permission for that team, or you need a token from a team owner. ` +
      `Raw: ${msg}`
    );
  }

  if (params.withGit && (params.status === 400 || params.status === 403)) {
    return (
      `Vercel could not create a project linked to GitHub in one step. ` +
      `We will retry by creating the project first and linking the repo separately.`
    );
  }

  return `Vercel project create failed (${params.status}): ${msg}`;
}

export function explainGitLinkFailure(repoFullName: string, bodyText: string): string {
  const parsed = parseVercelErrorBody(bodyText);
  const msg = parsed.error?.message || bodyText;
  return (
    `The Vercel project was created, but Vercel's GitHub integration cannot access "${repoFullName}". ` +
    `In GitHub → Settings → Applications → Vercel → Repository access, choose "All repositories" ` +
    `or grant access to ${repoFullName}. In Vercel → Project Settings → Git, connect GitHub if needed. ` +
    `Details: ${msg}`
  );
}