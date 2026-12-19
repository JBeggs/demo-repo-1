'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, FileText, Package, Radio, Sparkles, Store } from 'lucide-react';
import {
  OwnerLeadsPanel,
  OwnerOrdersPanel,
  OwnerSettingsPanel,
  OwnerStatsCard,
} from '@/components/owner/owner-commerce-panels';
import { OwnerSeoPanel } from '@/components/owner/owner-seo-panel';
import { AiUsageWidget } from '@/components/owner/ai-usage-widget';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { OwnerAiEditor } from '@/components/owner/owner-ai-editor';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ownerAuthHeaders, ownerFetch } from '@/lib/owner/owner-fetch';
import type { SiteConfig } from '@/lib/site-config';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';
import { PaymentProviderSetupNotice } from '@/components/owner/payment-provider-setup-notice';
import { OwnerBillingReturnBanner } from '@/components/owner/owner-billing-return-banner';
import { SuperuserStartOverControl } from '@/components/dashboard/superuser-start-over-control';
import { StorefrontOwnerNav } from '@/components/storefront/storefront-owner-nav';
import { OwnerSignOutButton } from '@/components/storefront/owner-sign-out-button';
import { ensurePrimaryContrastForWhiteText } from '@/lib/color/ensure-primary-contrast';
import { OwnerSiteClone } from '@/components/owner/owner-site-clone';

type Overview = {
  productCount: number;
  postCount: number;
  configVersion: number;
  publishedAt?: string;
  brandColor: string;
};

type NavId = 'overview' | 'editor' | 'clone' | 'orders' | 'leads' | 'settings' | 'seo';

const VALID_TABS: NavId[] = ['overview', 'editor', 'clone', 'orders', 'leads', 'settings', 'seo'];

function parseOwnerTab(value: string | undefined): NavId {
  if (value && VALID_TABS.includes(value as NavId)) return value as NavId;
  return 'overview';
}

export function OwnerDashboard({
  config,
  language,
  initialTab,
}: {
  config: SiteConfig;
  language: string;
  initialTab?: string;
}) {
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get('tab') ?? initialTab;
  const [nav, setNav] = useState<NavId>(parseOwnerTab(tabFromUrl));
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setNav(parseOwnerTab(searchParams.get('tab') ?? initialTab));
  }, [initialTab, searchParams]);

  const headers = useCallback(() => ownerAuthHeaders(), []);

  useEffect(() => {
    (async () => {
      try {
        const res = await ownerFetch('/api/owner/overview');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load overview');
        setOverview(data);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Overview unavailable');
      }
    })();
  }, [headers]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)]">
      <a
        href="#owner-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--foreground)] focus:shadow focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--accent)]"
      >
        Skip to owner content
      </a>
      <div className="mx-auto max-w-7xl px-4 pt-4">
        <SuperuserStartOverControl />
      </div>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <BrandMark color={config.brandColor} />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                Owner
              </p>
              <h1 className="text-lg font-semibold text-[var(--foreground)]">{config.name}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <OwnerSignOutButton />
            <ThemeToggle />
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-1">
                <Store className="h-4 w-4" />
                <span className="hidden sm:inline">View site</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <Suspense fallback={null}>
        <StorefrontOwnerNav />
      </Suspense>

      <main
        id="owner-main"
        tabIndex={-1}
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
          <PaymentProviderSetupNotice />
          <Suspense fallback={null}>
            <OwnerBillingReturnBanner />
          </Suspense>
          {nav === 'overview' && (
            <>
              {loadError && (
                <p className="text-sm text-amber-600 dark:text-amber-400">{loadError}</p>
              )}
              <OverviewCards overview={overview} config={config} />
              <AiUsageRingLive language={language} size="lg" ownerHeaders={headers} className="mb-2" />
              <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <summary className="cursor-pointer text-sm font-medium text-[var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                  Advanced
                </summary>
                <div className="mt-4">
                  <SiteResetControl chatLanguage={language} />
                </div>
              </details>
              <AiUsageWidget />
              <OwnerStatsCard />
            </>
          )}
          {nav === 'clone' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">Clone a site</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Analyze a public website and launch a Cursor build to adapt it for your brand.
                </p>
              </div>
              <OwnerSiteClone ownerHeaders={headers} />
            </div>
          )}
          {nav === 'orders' && <OwnerOrdersPanel />}
          {nav === 'leads' && <OwnerLeadsPanel />}
          {nav === 'settings' && <OwnerSettingsPanel />}
          {nav === 'seo' && <OwnerSeoPanel />}
          {nav === 'editor' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-[var(--foreground)]">AI site editor</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Update copy, colours, products, and blog posts in plain language.
                  </p>
                </div>
                <AiUsageRingLive language={language} size="md" ownerHeaders={headers} />
              </div>
              <OwnerAiEditor language={language} ownerHeaders={headers} />
            </div>
          )}
      </main>
    </div>
  );
}

function BrandMark({ color }: { color: string }) {
  const { primary } = ensurePrimaryContrastForWhiteText(color);
  return (
    <span
      className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
      style={{ backgroundColor: primary }}
      aria-hidden
    >
      SB
    </span>
  );
}

function OverviewCards({
  overview,
  config,
}: {
  overview: Overview | null;
  config: SiteConfig;
}) {
  const cards = [
    {
      label: 'Products',
      value: overview ? String(overview.productCount) : '—',
      icon: Package,
      hint: 'On your storefront',
    },
    {
      label: 'Blog posts',
      value: overview ? String(overview.postCount) : '—',
      icon: FileText,
      hint: 'Published',
    },
    {
      label: 'Site status',
      value: 'Live',
      icon: Radio,
      hint: config.companySlug,
    },
    {
      label: 'Last deploy',
      value: overview ? `v${overview.configVersion}` : `v${config.version}`,
      icon: Clock,
      hint: overview?.publishedAt
        ? new Date(overview.publishedAt).toLocaleString()
        : 'site-config version',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--muted)]">{c.label}</CardTitle>
            <c.icon className="h-4 w-4 text-[var(--accent)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[var(--foreground)]">{c.value}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{c.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}