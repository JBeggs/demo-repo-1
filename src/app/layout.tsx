import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemeScript } from '@/components/theme/theme-script';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { mergeSiteMetadataWithIcons } from '@/lib/seo/metadata';
import { storefrontLang } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const DEFAULT_METADATA: Metadata = {
  title: 'SiteBuilder - Website Builder & Social Posting',
  description: 'Build your online store and share content across social platforms',
};

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  if (!config) return DEFAULT_METADATA;
  return mergeSiteMetadataWithIcons(
    {
      title: config.name,
      description: config.description || config.name,
    },
    config
  );
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await loadSiteConfigFromDisk();
  const deployedTenant =
    config?.configured && config.companyId && config.companySlug
      ? { companyId: config.companyId, companySlug: config.companySlug }
      : null;
  const docLang = config ? asScriptedChatLang(storefrontLang(config)) : 'en';

  return (
    <html
      lang={docLang}
      suppressHydrationWarning
      {...(deployedTenant
        ? {
            'data-deployed-company-id': deployedTenant.companyId,
            'data-deployed-company-slug': deployedTenant.companySlug,
          }
        : {})}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
