import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ProductLimitError, buildProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { normalizeOwnerProductWrite } from '@/lib/products/owner-product-write-payload';
import { serverCreateProduct, serverListProducts } from '@/lib/server/backend-server';
import { loadBakedSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  billingPlanIdForOwnerCatalog,
  ownerProductCount,
} from '@/lib/server/product-limit-context';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import type { OwnerProductWriteBody } from '@/lib/products/owner-product-write-payload';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const planId = await billingPlanIdForOwnerCatalog();
    const count = await ownerProductCount(owner.accessToken, owner.companyId);
    const snapshot = buildProductLimitSnapshot(planId, count);
    return NextResponse.json({ snapshot });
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
      code: 'product_limits_failed',
      userMessage: 'Could not load product limits',
    });
  }
}

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const body = (await request.json()) as OwnerProductWriteBody;
    const normalized = normalizeOwnerProductWrite(body);
    if ('error' in normalized) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }
    const created = await serverCreateProduct(owner.accessToken, owner.companyId, normalized);
    const products = await serverListProducts(owner.accessToken, owner.companyId);
    const match = products.find((p) => p.id === created.id);
    const baked = await loadBakedSiteConfigFromDisk();
    if (baked?.companySlug) {
      revalidatePath('/shop');
      revalidatePath('/');
    }
    return NextResponse.json({ product: match ?? created }, { status: 201 });
  } catch (err) {
    if (err instanceof ProductLimitError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: err.code,
        userMessage: err.message,
        extra: {
          snapshot: err.block.snapshot,
          upgradePlanId: err.block.upgradePlanId,
          upgradeLimit: err.block.upgradeLimit,
        },
      });
    }
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
  return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'product_create_failed',
      userMessage: 'Could not create product',
    });
  }
}