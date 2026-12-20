import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { CustomerLoginForm } from '@/components/storefront/customer-login-form';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  const lang = config ? storefrontLang(config) : 'en';
  return {
    title: siteName ? `${sfString(lang, 'signInButton')} — ${siteName}` : sfString(lang, 'signInButton'),
    description: siteName
      ? `${sfString(lang, 'signInButton')} ${siteName}`
      : sfString(lang, 'signInButton'),
  };
}

export default async function LoginPage() {
  const config = await loadSiteConfigFromDisk();
  const lang = config ? storefrontLang(config) : 'en';

  return (
    <StorefrontProviders lang={lang}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <header className="border-b border-[var(--border)] px-4 py-4">
          <div className="mx-auto flex max-w-3xl items-center justify-between">
            <Link
              href="/"
              className="inline-flex min-h-6 min-w-6 items-center text-sm font-medium text-[var(--accent)]"
            >
              {sfString(lang, 'backToStore')}
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-10">
          <Suspense fallback={<p className="text-sm text-[var(--muted)]">{sfString(lang, 'loadingEllipsis')}</p>}>
            <CustomerLoginForm />
          </Suspense>
        </main>
      </div>
    </StorefrontProviders>
  );
}