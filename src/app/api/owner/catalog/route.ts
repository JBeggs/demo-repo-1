import { NextResponse } from 'next/server';
import { serverListCategories, serverListProducts } from '@/lib/server/backend-server';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
  const products = await serverListProducts(owner.accessToken, owner.companyId);
    const categories = mockApiEnabled()
      ? mockBackend.listOwnerCategories()
      : await serverListCategories(owner.accessToken, owner.companyId);
    return NextResponse.json({ products, categories });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'owner_catalog_failed',
      userMessage: 'Could not load catalog',
    });
  }
}