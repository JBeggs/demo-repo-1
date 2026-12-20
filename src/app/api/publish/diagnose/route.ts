import { NextResponse } from 'next/server';
import { assertCanPublish, PublishAuthError } from '@/lib/server/publish-auth';
import { runVercelDiagnose } from '@/lib/server/vercel';
import { fullRepoSlug } from '@/lib/server/github';
import { VercelPublishError } from '@/lib/server/vercel-errors';
import { apiRouteErrorResponse } from '@/lib/server/api-route-error-response';

const GITHUB_OWNER = () => process.env.GITHUB_OWNER || 'JBeggs';

export async function GET(request: Request) {
  try {
    await assertCanPublish(request);
    const url = new URL(request.url);
    const repoName =
      url.searchParams.get('repoName')?.trim() ||
      url.searchParams.get('githubRepoName')?.trim();

    if (!repoName) {
      return NextResponse.json(
        { error: 'repoName query parameter is required' },
        { status: 400 }
      );
    }

    const companyRepoFullName = fullRepoSlug(GITHUB_OWNER(), repoName);
    const report = await runVercelDiagnose({ companyRepoFullName });

    return NextResponse.json({ success: true, data: report });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return apiRouteErrorResponse(err, {
        status: err.status,
        code: 'publish_auth_failed',
        userMessage: err.message,
      });
    }
    if (err instanceof VercelPublishError) {
      return apiRouteErrorResponse(err, {
        status: err.status,
        code: 'vercel_diagnose_failed',
        userMessage: err.userMessage,
      });
    }
    console.error(err);
    return apiRouteErrorResponse(err, {
      status: 500,
      code: 'publish_diagnose_failed',
      userMessage: 'Diagnose failed',
    });
  }
}