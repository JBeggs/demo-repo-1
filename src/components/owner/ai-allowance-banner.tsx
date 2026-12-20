'use client';

import Link from 'next/link';
import { AI_PLANS } from '@/config/ai-allowances';

export function AiAllowanceBanner({
  usage,
}: {
  usage: {
    monthlyLimit: number;
    monthlyUsed: number;
    creditBalance: number;
    upgradeHint?: string;
  };
}) {
  return (
    <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
      <p className="font-medium">No AI edits remaining</p>
      <p className="mt-1 text-amber-800/90 dark:text-amber-200/90">
        {usage.upgradeHint ||
          `You used ${usage.monthlyUsed} of ${usage.monthlyLimit} monthly edits and have ${usage.creditBalance} credits left.`}
      </p>
      <p className="mt-2 text-xs">
        Upgrade: {Object.values(AI_PLANS)
          .filter((p) => p.priceZar > 0)
          .map((p) => `${p.label} R${p.priceZar}`)
          .join(' · ')}{' '}
        — or buy credits from the dashboard widget.
      </p>
      <Link href="/owner" className="mt-2 inline-block font-medium underline">
        Open owner dashboard
      </Link>
    </div>
  );
}