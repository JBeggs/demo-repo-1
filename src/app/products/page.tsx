import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { OwnerProductsPageClient } from '@/components/storefront/owner-products-page-client';
import { parseProductsPageTab } from '@/lib/products/products-page-tab';

export default async function StorefrontProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab = parseProductsPageTab(tab);
  return (
    <StorefrontChildPage activeNav="shop" mainClassName="mx-auto max-w-5xl px-4 py-6">
      <OwnerProductsPageClient initialTab={initialTab} />
    </StorefrontChildPage>
  );
}