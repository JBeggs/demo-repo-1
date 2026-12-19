import { NextResponse } from 'next/server';
import { assertCanPublish, PublishAuthError } from '@/lib/server/publish-auth';
import {
  getDeployment,
  deploymentLiveUrl,
  isVercelConfigured,
  mockDeploymentStatus,
} from '@/lib/server/vercel';
import { apiRouteErrorResponse } from '@/lib/server/api-route-error-response';

export async function GET(request: Request) {
  try {
    await assertCanPublish(request);
    const url = new URL(request.url);
    const deploymentId = url.searchParams.get('deploymentId');
    const projectName = url.searchParams.get('projectName') || 'site';
    const mock = url.searchParams.get('mock') === 'true';

    if (!deploymentId) {
      return NextResponse.json({ error: 'deploymentId required' }, { status: 400 });
    }

    if (mock || !isVercelConfigured() || deploymentId.startsWith('dpl_mock_')) {
      const status = mockDeploymentStatus(deploymentId);
      return NextResponse.json({
        success: true,
        data: {
          deploymentId,
          readyState: status.readyState,
          liveUrl: status.url,
          building: status.readyState === 'BUILDING',
          ready: status.readyState === 'READY',
        },
      });
    }

    const deployment = await getDeployment(deploymentId);
    const liveUrl = deploymentLiveUrl(deployment, projectName);
    return NextResponse.json({
      success: true,
      data: {
        deploymentId,
        readyState: deployment.readyState,
        liveUrl,
        building: deployment.readyState === 'BUILDING' || deployment.readyState === 'QUEUED',
        ready: deployment.readyState === 'READY',
      },
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return apiRouteErrorResponse(err, {
        status: err.status,
        code: 'publish_auth_failed',
        userMessage: err.message,
      });
    }
    return apiRouteErrorResponse(err, {
      status: 500,
      code: 'publish_status_failed',
      userMessage: 'Status check failed',
    });
  }
}