import { NextResponse } from 'next/server';
import { getCommerceSettings } from '@/lib/server/store-commerce';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { effectiveStorefrontCommerce } from '@/lib/commerce/storefront-commerce-effective';

export async function GET() {
  const settings = effectiveStorefrontCommerce(await getCommerceSettings());
  const config = await loadSiteConfigFromDisk();
  return NextResponse.json({
    companyId: config?.companyId ?? null,
    companySlug: config?.companySlug ?? null,
    paymentProviders: settings.paymentProviders,
    flatRateShippingZar: settings.flatRateShippingZar,
    collectionEnabled: settings.collectionEnabled,
    courierGuyRates: settings.courierGuyRates,
    onlineCheckoutEnabled: settings.onlineCheckoutEnabled,
    whatsappEmailEnquiriesEnabled: settings.whatsappEmailEnquiriesEnabled,
    contactPhone: config?.contact?.phone ?? null,
    contactEmail: config?.contact?.email ?? null,
  });
}