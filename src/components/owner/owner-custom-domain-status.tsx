'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Owner-facing copy for custom domain fulfillment (AdminTask manual DNS — no auto Vercel).
 */
export function OwnerCustomDomainStatusCard({ domain }: { domain?: string | null }) {
  const title = domain?.trim()
    ? `Custom domain — ${domain.trim()}`
    : 'Custom domain setup';
  return (
    <Card data-testid="owner-custom-domain-status">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-[var(--muted)]">
        <p>
          Status moves <strong className="text-[var(--foreground)]">requested / paid</strong> →{' '}
          <strong className="text-[var(--foreground)]">in progress</strong> →{' '}
          <strong className="text-[var(--foreground)]">live</strong> as our team completes DNS on
          Vercel (manual — we never auto-create Vercel domains from checkout).
        </p>
        <p>
          When status is <strong className="text-[var(--foreground)]">in progress</strong>, we email
          DNS records to add at your registrar. Point the domain only after we confirm the Vercel
          project is ready.
        </p>
      </CardContent>
    </Card>
  );
}