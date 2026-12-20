'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export function HouseCommunityBand({ config }: { config: SiteConfig }) {
  const lang = storefrontLang(config);
  const brandColor = config.brandColor || '#3B82F6';
  const secondary = config.secondaryColor || '#1e293b';
  return (
    <section
      className="py-16 text-white"
      style={{
        background: `linear-gradient(120deg, ${brandColor} 0%, ${secondary} 100%)`,
      }}
    >
      <div className="mx-auto max-w-3xl px-4 text-center">
        <h2 className="text-3xl font-bold md:text-4xl">
          {sfString(lang, 'communityTitle', { name: config.name })}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">
          {sfString(lang, 'communitySubtitle')}
        </p>
        <Link
          href={BUILTIN_STOREFRONT_AUTH.customerSignup}
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[var(--surface)] px-8 py-3 text-base font-semibold text-[var(--foreground)]"
        >
          {sfString(lang, 'communityCreateAccount')}
          <ArrowRight className="h-5 w-5" />
        </Link>
      </div>
    </section>
  );
}