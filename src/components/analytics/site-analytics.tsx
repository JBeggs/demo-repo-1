'use client';

import Script from 'next/script';

export function SiteAnalytics({
  gaId,
  vercelAnalytics,
}: {
  gaId?: string;
  vercelAnalytics?: boolean;
}) {
  return (
    <>
      {gaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${gaId}');
          `}</Script>
        </>
      ) : null}
      {vercelAnalytics ? (
        <Script id="va" strategy="afterInteractive">{`
          window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
        `}</Script>
      ) : null}
    </>
  );
}