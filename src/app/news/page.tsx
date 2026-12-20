import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { OwnerNewsroomPageClient } from '@/components/news/owner-newsroom-page-client';

export default async function OwnerNewsroomPage() {
  return (
    <StorefrontChildPage activeNav={false} mainClassName="mx-auto max-w-6xl px-4 py-6">
      <OwnerNewsroomPageClient />
    </StorefrontChildPage>
  );
}