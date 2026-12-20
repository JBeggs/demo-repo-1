'use client';

import Link from 'next/link';
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { StoreBrandLogo } from '@/components/storefront/house/store-brand-logo';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import {
  commerceShopFooterLinks,
  customerServiceLinks,
  newsBrowseFooterLinks,
  newsSectionFooterLinks,
  paymentFooterLine,
  policyPageEnabled,
} from '@/lib/storefront/storefront-site';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';

export function HouseFooter({ config }: { config: SiteConfig }) {
  const brandColor = config.brandColor || '#3B82F6';
  const isNews = config.siteMode === 'news';
  const sectionLinks = isNews ? newsSectionFooterLinks(config) : [];
  const newsBrowseLinks = isNews ? newsBrowseFooterLinks(config) : [];
  const lang = storefrontLang(config);
  const serviceLinks = isNews ? [] : customerServiceLinks(config);
  const paymentLine = isNews ? null : paymentFooterLine(config);
  const social = config.social || {};

  const shopLinks = isNews ? [] : commerceShopFooterLinks(config);

  return (
    <footer className="mt-auto text-white" style={{ backgroundColor: brandColor }}>
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <StoreBrandLogo
                src={config.logoUrl}
                name={config.name}
                variant="footer"
                className="h-10 w-10"
                monogramClassName="h-10 w-10"
              />
              <span className="text-lg font-semibold">{config.name}</span>
            </div>
            <p className="mb-4 text-sm opacity-90">{localizeOnboardingOption(config.description, lang)}</p>
            <div className="flex gap-3">
              {social.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100">
                  <Facebook className="h-5 w-5" />
                </a>
              )}
              {social.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100">
                  <Instagram className="h-5 w-5" />
                </a>
              )}
              {social.linkedin && (
                <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100">
                  <Linkedin className="h-5 w-5" />
                </a>
              )}
            </div>
          </div>

          {isNews ? (
            <>
              <div>
                <h3 className="mb-4 text-lg font-semibold">{sfString(lang, 'footerSections')}</h3>
                <ul className="space-y-2 text-sm opacity-90">
                  {sectionLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-6 items-center py-1 hover:opacity-100"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-4 text-lg font-semibold">{sfString(lang, 'footerNews')}</h3>
                <ul className="space-y-2 text-sm opacity-90">
                  {newsBrowseLinks.map((link) => (
                    <li key={`${link.href}-${link.label}`}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-6 items-center py-1 hover:opacity-100"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="mb-4 text-lg font-semibold">{sfString(lang, 'footerShop')}</h3>
                <ul className="space-y-2 text-sm opacity-90">
                  {shopLinks.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-6 items-center py-1 hover:opacity-100"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-4 text-lg font-semibold">
                  {sfString(lang, 'footerCustomerService')}
                </h3>
                <ul className="space-y-2 text-sm opacity-90">
                  {serviceLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-6 items-center py-1 hover:opacity-100"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div>
            <h3 className="mb-4 text-lg font-semibold">{sfString(lang, 'footerContact')}</h3>
            <div className="space-y-3 text-sm opacity-90">
              {config.contact.addressLine && (
                <p className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  {localizeOnboardingOption(config.contact.addressLine, lang)}
                </p>
              )}
              {config.contact.phone && (
                <p className="flex gap-2">
                  <Phone className="h-4 w-4 shrink-0" />
                  {config.contact.phone}
                </p>
              )}
              {config.contact.email && (
                <p className="flex gap-2">
                  <Mail className="h-4 w-4 shrink-0" />
                  {config.contact.email}
                </p>
              )}
            </div>
            {paymentLine ? (
              <p className="mt-6 text-sm opacity-80">{paymentLine}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest opacity-70">
            <span>{sfString(lang, 'footerTheme')}</span>
            <div className="rounded-md bg-[var(--surface)]/10 p-0.5">
              <ThemeToggle />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-white/15 pt-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm opacity-80">
            © {new Date().getFullYear()} {config.name}
          </p>
          <div className="flex flex-wrap gap-4 text-sm opacity-80">
            {policyPageEnabled(config, 'privacy') && (
              <Link href="/privacy" className="inline-flex min-h-6 items-center py-1 hover:opacity-100">
                {sfString(lang, 'footerPrivacy')}
              </Link>
            )}
            {policyPageEnabled(config, 'terms') && (
              <Link href="/terms" className="inline-flex min-h-6 items-center py-1 hover:opacity-100">
                {sfString(lang, 'footerTerms')}
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}