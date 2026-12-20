import { StorefrontPage } from '@/components/storefront/with-storefront';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('contact', '/contact');
}

export default function ContactPage() {
  return <StorefrontPage view="contact" />;
}