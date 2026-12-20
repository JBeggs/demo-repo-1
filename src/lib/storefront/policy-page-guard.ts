import { notFound } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { policyPageEnabled, aboutPageEnabled, type StorefrontPolicySlug } from './storefront-site';
import { policyBodyFromConfig } from './policy-placeholders';

export async function loadPolicyPage(slug: StorefrontPolicySlug) {
  const config = await loadSiteConfigFromDisk();
  if (!config || !policyPageEnabled(config, slug)) notFound();
  return { config, body: policyBodyFromConfig(config, slug) };
}

export async function loadAboutPageIfEnabled() {
  const config = await loadSiteConfigFromDisk();
  if (!config || !aboutPageEnabled(config)) notFound();
  return config;
}