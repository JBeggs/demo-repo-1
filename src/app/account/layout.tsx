import Link from 'next/link';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const config = await loadSiteConfigFromDisk();
  const lang = config ? storefrontLang(config) : 'en';
  return (
    <StorefrontProviders lang={lang}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <header className="border-b border-[var(--border)] px-4 py-4">
          <div className="mx-auto flex max-w-3xl items-center justify-between">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)]"
            >
              {sfString(lang, 'backToStore')}
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
      </div>
    </StorefrontProviders>
  );
}
