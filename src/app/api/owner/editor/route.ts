import { NextResponse } from 'next/server';
import { loadBakedSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { mergeOwnerOverlayIntoSiteConfig } from '@/lib/site-config-owner-overlay';
import {
  loadOwnerOverlayFromBackend,
  ownerOverlayRouteError,
  saveOwnerOverlayToBackend,
} from '@/lib/server/backend-site-settings';
import { tryMockOwnerContext } from '@/lib/server/publish-auth';
import type { SiteConfigOwnerOverlay } from '@/lib/site-config-owner-overlay';
import { ownerSeoPagesForConfig } from '@/lib/seo/page-seo';
import { parseSiteConfigOwnerOverlay } from '@/lib/site-config-owner-overlay';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const baked = await loadBakedSiteConfigFromDisk();
    if (!baked) return NextResponse.json({ error: 'Config not found' }, { status: 404 });
    const mock = await tryMockOwnerContext(request);
    const accessToken =
      mock?.accessToken ||
      (auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '');
    const companyId = mock?.companyId || request.headers.get('x-company-id');
    if (!companyId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const previousOverlay = (await loadOwnerOverlayFromBackend(companyId, accessToken)) || {};
    const config = mergeOwnerOverlayIntoSiteConfig(baked, previousOverlay);
    const enabledHeroPages = ownerSeoPagesForConfig(config).filter((p) => p !== 'defaults');
    return NextResponse.json({
      name: config.name,
      brandColor: config.brandColor,
      layout: config.layout,
      logoUrl: config.logoUrl,
      siteMode: config.siteMode ?? 'commerce',
      pageHeroes: config.pageHeroes ?? {},
      enabledHeroPages,
      integrations: config.integrations,
      commerce: {
        flatRateShippingZar: config.commerce?.flatRateShippingZar ?? 0,
        collectionEnabled: config.commerce?.collectionEnabled ?? true,
        paymentProviders: config.commerce?.paymentProviders ?? [],
      },
      siteIconsConfigured: Boolean(config.siteIcons?.faviconUrl),
      storefront: config.storefront ?? {},
    });
  } catch (e) {
    const { error, status } = ownerOverlayRouteError(e);
    return ownerRouteErrorResponse(e, {
      status,
      code: 'owner_editor_load_failed',
      userMessage: error,
    });
  }
}

export async function PATCH(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    pageHeroes?: SiteConfigOwnerOverlay['pageHeroes'];
    brand?: SiteConfigOwnerOverlay['brand'];
    integrations?: SiteConfigOwnerOverlay['integrations'];
    commerce?: SiteConfigOwnerOverlay['commerce'];
    storefront?: SiteConfigOwnerOverlay['storefront'];
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const baked = await loadBakedSiteConfigFromDisk();
    if (!baked) return NextResponse.json({ error: 'Config not found' }, { status: 404 });

    const mock = await tryMockOwnerContext(request);
    const accessToken =
      mock?.accessToken ||
      (auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '');
    const companyId = mock?.companyId || request.headers.get('x-company-id');
    if (!companyId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (companyId !== baked.companyId) {
      return NextResponse.json({ error: 'Company mismatch' }, { status: 403 });
    }

    const previousOverlay = (await loadOwnerOverlayFromBackend(companyId, accessToken)) || {};
    const overlay: SiteConfigOwnerOverlay = {
      ...previousOverlay,
      ...(body.pageHeroes ? { pageHeroes: { ...previousOverlay.pageHeroes, ...body.pageHeroes } } : {}),
      ...(body.brand ? { brand: { ...previousOverlay.brand, ...body.brand } } : {}),
      ...(body.integrations
        ? { integrations: { ...previousOverlay.integrations, ...body.integrations } }
        : {}),
      ...(body.commerce ? { commerce: { ...previousOverlay.commerce, ...body.commerce } } : {}),
      ...(body.storefront
        ? { storefront: { ...previousOverlay.storefront, ...body.storefront } }
        : {}),
    };

    const { version } = await saveOwnerOverlayToBackend({
      accessToken,
      companyId,
      overlay,
    });

    const parsed = parseSiteConfigOwnerOverlay(overlay);
    return NextResponse.json({ ok: true, version, overlay: parsed });
  } catch (e) {
    const { error, status } = ownerOverlayRouteError(e);
    return ownerRouteErrorResponse(e, {
      status,
      code: 'owner_editor_save_failed',
      userMessage: error,
    });
  }
}