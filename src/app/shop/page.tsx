export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { StorefrontPage } from '@/components/storefront/with-storefront';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';
import { Loader2 } from 'lucide-react';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('shop', '/shop');
}

function ShopFallback() {
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" aria-hidden />
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopFallback />}>
      <StorefrontPage view="shop" />
    </Suspense>
  );
}