import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError, tryMockOwnerContext } from '@/lib/server/publish-auth';
import {
  serverListOwnerArticles,
  serverListProducts,
  serverGetCompany,
} from '@/lib/server/backend-server';
import { getCommerceSettings } from '@/lib/server/store-commerce';
import {
  providersNeedingMerchantSetup,
  signupUrlForProvider,
} from '@/lib/commerce/payment-provider-credentials';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function GET(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    }

    const mock = await tryMockOwnerContext(request);
    let accessToken: string;
    let companyId: string;
    if (mock) {
      accessToken = mock.accessToken;
      companyId = mock.companyId;
    } else {
      const { owner } = await assertCanMutateSite(request);
      if (!owner) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      }
      accessToken = owner.accessToken;
      companyId = owner.companyId;
    }

    const company = await serverGetCompany(accessToken, companyId);
    const [products, articles] = await Promise.all([
      serverListProducts(accessToken, companyId),
      serverListOwnerArticles(accessToken, companyId),
    ]);
    const productCount = products.length;
    const postCount = articles.filter((a) => a.status === 'published').length;

    const commerce = await getCommerceSettings();
    const pendingProviders = providersNeedingMerchantSetup(
      commerce.paymentProviders,
      commerce.onlineCheckoutEnabled
    );

    return NextResponse.json({
      siteName: config.name,
      companySlug: config.companySlug,
      configured: true,
      brandColor: config.brandColor,
      configVersion: config.version,
      publishedAt: config.publishedAt,
      deployId: config.deployId,
      productCount,
      postCount,
      companyEmail: company.email,
      pendingPaymentSetup: pendingProviders.map((provider) => ({
        provider,
        signupUrl: signupUrlForProvider(provider),
      })),
    });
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
      code: 'overview_failed',
      userMessage: 'Overview failed',
    });
  }
}