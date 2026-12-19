import type { ContactLead, StoreOrder } from '@/lib/store/cart-types';

export const OWNER_STATS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function countRecordsInWindow(
  records: Array<{ createdAt: string }>,
  windowMs: number = OWNER_STATS_WINDOW_MS
): number {
  const cutoff = Date.now() - windowMs;
  return records.filter((r) => {
    const t = Date.parse(r.createdAt);
    return Number.isFinite(t) && t >= cutoff;
  }).length;
}

export function ownerSevenDayCounts(orders: StoreOrder[], leads: ContactLead[]) {
  return {
    orders7d: countRecordsInWindow(orders),
    leads7d: countRecordsInWindow(leads),
  };
}