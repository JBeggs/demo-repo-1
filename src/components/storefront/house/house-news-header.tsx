'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Search } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { StoreBrandLogo } from '@/components/storefront/house/store-brand-logo';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { StorefrontAccountNav } from '@/components/storefront/storefront-account-nav';
import { cn } from '@/lib/utils';
import type { StorefrontNavId } from '@/components/storefront/storefront-frame';
import { aboutPageEnabled, policyPageEnabled } from '@/lib/storefront/storefront-site';
import { useTheme } from '@/components/theme/theme-provider';
import { brandLinkColor } from '@/lib/theme/brand-ui';
import { STOREFRONT_TAP_LINK_CLASS } from '@/lib/storefront/storefront-layout';

export function HouseNewsHeader({
  config,
  activeNav,
}: {
  config: SiteConfig;
  activeNav?: StorefrontNavId;
}) {
  const brandColor = config.brandColor || '#B45309';
  const { resolvedDark } = useTheme();
  const navAccent = brandLinkColor(brandColor, resolvedDark);
  const [menuOpen, setMenuOpen] = useState(false);
  const sections = (config.news?.sections || []).slice(0, 5);
  const utility: { href: string; label: string }[] = [{ href: '/contact', label: 'Contact' }];
  if (policyPageEnabled(config, 'faq')) utility.push({ href: '/faq', label: 'FAQ' });
  const showAbout = aboutPageEnabled(config);

  const navItems: { href: string; label: string; id: StorefrontNavId }[] = [
    { href: '/', label: 'Home', id: 'home' },
    { href: '/articles', label: 'All stories', id: 'articles' },
    ...sections.map((s) => ({
      href: `/category/${s.slug}`,
      label: s.name,
      id: 'articles' as const,
    })),
    { href: '/search', label: 'Search', id: 'search' },
  ];
  if (showAbout) navItems.push({ href: '/about', label: 'About', id: 'about' });
  navItems.push({ href: '/contact', label: 'Contact', id: 'contact' });

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="text-white" style={{ backgroundColor: brandColor }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-[10px] sm:text-xs">
          <span className="truncate opacity-90">
            {config.news?.coverageAreas?.trim() || config.tagline || config.name}
          </span>
          <nav className="flex shrink-0 items-center gap-4">
            {utility.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(STOREFRONT_TAP_LINK_CLASS, 'opacity-90 hover:opacity-100')}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:py-4">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <StoreBrandLogo
            src={config.logoUrl}
            name={config.name}
            brandColor={brandColor}
            variant="header"
            className="h-10 w-10 md:h-12 md:w-12"
            monogramClassName="h-10 w-10 md:h-12 md:w-12"
          />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[var(--foreground)] md:text-xl">
              {config.name}
            </p>
            {config.tagline ? (
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)] md:text-xs">
                {config.tagline}
              </p>
            ) : null}
          </div>
        </Link>

        <div className="hidden min-w-0 flex-1 items-center justify-end gap-2 lg:flex">
          <nav className="flex min-w-0 max-w-md shrink flex-wrap items-center justify-end gap-x-3 gap-y-1 xl:max-w-lg">
            {navItems.map((item) => (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                className={cn(
                  STOREFRONT_TAP_LINK_CLASS,
                  'text-sm font-medium transition-colors',
                  activeNav === item.id
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                )}
                style={
                  activeNav === item.id && item.id !== 'search'
                    ? { color: navAccent }
                    : undefined
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <StorefrontAccountNav brandColor={brandColor} className="shrink-0" />
          <ThemeToggle className="shrink-0" />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/search"
            aria-label="Search"
            className="rounded-lg p-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
          >
            <Search className="h-5 w-5" />
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="rounded-lg p-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={`m-${item.href}-${item.label}`}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]',
                  activeNav === item.id && 'bg-[var(--accent-soft)] font-semibold'
                )}
                style={activeNav === item.id ? { color: navAccent } : undefined}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 space-y-3 border-t border-[var(--border)] pt-3">
              <StorefrontAccountNav
                brandColor={brandColor}
                inline
                onNavigate={() => setMenuOpen(false)}
              />
              <ThemeToggle />
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}