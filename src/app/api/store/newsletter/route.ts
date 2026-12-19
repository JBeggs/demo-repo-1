import { NextResponse } from 'next/server';
import { subscribeNewsletter } from '@/lib/server/newsletter';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config || !featureConsentAccepted(config, 'newsletter_signup')) {
      return NextResponse.json({ error: 'Newsletter sign-up is not enabled on this site' }, { status: 403 });
    }
    const body = (await request.json()) as { email?: string; name?: string };
    if (!body.email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    await subscribeNewsletter({ email: body.email, name: body.name });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'newsletter_subscribe_failed',
      message: 'Subscribe failed',
    });
  }
}