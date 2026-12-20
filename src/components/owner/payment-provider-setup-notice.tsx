'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { ownerFetch } from '@/lib/owner/owner-fetch';

type PendingProvider = {
  provider: 'yoco' | 'payfast';
  signupUrl: string;
};

const PROVIDER_LABEL: Record<PendingProvider['provider'], string> = {
  yoco: 'Yoco',
  payfast: 'PayFast',
};

export function PaymentProviderSetupNotice() {
  const [pending, setPending] = useState<PendingProvider[]>([]);

  useEffect(() => {
    void ownerFetch('/api/owner/overview')
      .then((r) => r.json())
      .then((d) => setPending(d.pendingPaymentSetup || []))
      .catch(() => setPending([]));
  }, []);

  if (!pending.length) return null;

  return (
    <div
      className="rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50"
      role="status"
    >
      <p className="font-semibold">Finish setting up online payments</p>
      <p className="mt-1 text-amber-900/90 dark:text-amber-100/90">
        Online card checkout is on, but this site does not have live gateway keys yet. Customers
        check out via WhatsApp or email until you complete merchant setup. Create and verify your
        own merchant account, then add keys in Commerce settings or ask our team to connect them.
      </p>
      <ul className="mt-3 space-y-2">
        {pending.map((row) => (
          <li key={row.provider}>
            <a
              href={row.signupUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-amber-950 underline underline-offset-2 hover:text-amber-800 dark:text-amber-50 dark:hover:text-white"
            >
              Finish setting up {PROVIDER_LABEL[row.provider]}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}