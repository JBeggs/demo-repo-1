import type { Metadata } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  return {
    title: siteName ? `${siteName} — Account` : 'Account',
    description: siteName
      ? `Sign in to manage ${siteName}`
      : 'Sign in or create a business account',
  };
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}