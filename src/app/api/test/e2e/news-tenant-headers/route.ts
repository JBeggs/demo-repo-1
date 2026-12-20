import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  e2eLastPublishedListTenantHeaders,
  serverListPublishedArticles,
} from '@/lib/server/news-backend';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';

export async function GET() {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  const config = await loadSiteConfigFromDisk();
  if (config?.siteMode === 'news') {
    await serverListPublishedArticles(config.companyId, config.companySlug);
  }
  return NextResponse.json({
    expected: config
      ? { companyId: config.companyId, companySlug: config.companySlug }
      : null,
    lastListHeaders: e2eLastPublishedListTenantHeaders,
  });
}