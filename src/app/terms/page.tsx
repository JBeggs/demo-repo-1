export const dynamic = 'force-dynamic';

import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { STOREFRONT_MAIN_PADDED_CLASS } from '@/lib/storefront/storefront-layout';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('terms', '/terms');
}
import { PolicyMarkdown } from '@/components/storefront/house/policy-markdown';
import { PolicyPageHero } from '@/components/storefront/house/policy-page-hero';
import { loadPolicyPage } from '@/lib/storefront/policy-page-guard';

export default async function TermsPage() {
  const { body } = await loadPolicyPage('terms');
  return (
    <StorefrontChildPage activeNav={false} mainClassName={STOREFRONT_MAIN_PADDED_CLASS}>
      <PolicyPageHero pageId="terms" />
      <PolicyMarkdown body={body} />
    </StorefrontChildPage>
  );
}