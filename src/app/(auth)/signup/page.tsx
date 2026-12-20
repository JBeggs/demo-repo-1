import type { Metadata } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { SignupClient } from './signup-client';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  return {
    title: siteName ? `Create account — ${siteName}` : 'Create account',
    description: 'Register a new business account',
  };
}

export default function SignupPage() {
  return <SignupClient />;
}