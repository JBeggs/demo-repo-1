import { NextResponse } from 'next/server';
import { submitContactLead } from '@/lib/server/store-commerce';
import { sendLeadNotificationEmail } from '@/lib/server/resend-notify';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config || !featureConsentAccepted(config, 'storefront_contact_form')) {
      return NextResponse.json({ error: 'Contact form is not enabled on this site' }, { status: 403 });
    }
    const body = (await request.json()) as { payload?: Record<string, string> };
    const payload = body.payload || {};
    const result = await submitContactLead(payload);
    await sendLeadNotificationEmail(payload).catch(() => undefined);
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return storeApiErrorResponse(e, { status: 500, code: 'contact_failed', message: 'Contact failed' });
  }
}