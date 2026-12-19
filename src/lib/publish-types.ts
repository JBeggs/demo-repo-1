export type PublishStepId =
  | 'backend'
  | 'repo'
  | 'template_copy'
  | 'branch'
  | 'commit'
  | 'merge'
  | 'vercel_project'
  | 'vercel_env'
  | 'deploy'
  | 'live';

export type PublishStepState = 'pending' | 'running' | 'done' | 'error';

export type PublishStep = {
  id: PublishStepId;
  label: string;
  state: PublishStepState;
  detail?: string;
};

export type PublishJobResult = {
  mock: boolean;
  githubRepoName: string;
  repoFullName: string;
  branch: string;
  commitSha: string;
  vercelProjectId: string;
  vercelProjectName: string;
  deploymentId: string;
  liveUrl: string;
  steps: PublishStep[];
};