import { notFound } from 'next/navigation';
import { loadBakedSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { HowPricingWorksClient } from './how-pricing-works-client';
import { wtString } from '@/lib/i18n/walkthrough-copy';
import { walkthroughLangFromCookie } from '@/lib/server/walkthrough-lang-cookie';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = (await walkthroughLangFromCookie()) ?? 'en';
  return {
    title: wtString(lang, 'pageTitle'),
    description: 'What the site builder costs: R0 to build and launch, and what each plan adds.',
  };
}

/** Builder-only explainer. A launched customer site never serves it. */
export default async function HowPricingWorksPage() {
  const config = await loadBakedSiteConfigFromDisk();
  if (config) notFound();
  return <HowPricingWorksClient />;
}
