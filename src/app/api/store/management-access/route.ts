import { NextResponse } from 'next/server';
import { bearerTokenFromRequest } from '@/lib/server/platform-session';
import { resolveStoreManagementAccess } from '@/lib/server/store-management-access';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function GET(request: Request) {
  const token = bearerTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { error: 'Sign in required' },
      { status: 401 }
    );
  }

  try {
    const result = await resolveStoreManagementAccess(token);
    if (result.status === 'unauthorized') {
      return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    }
    return NextResponse.json({
      canManage: result.canManage,
      email: result.email,
    });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 502,
      code: 'store_management_access_failed',
      message: 'Could not verify store access',
    });
  }
}