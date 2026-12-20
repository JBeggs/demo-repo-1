import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS } from '@/config/ai-allowances';
import { planFeatures } from '@/config/plan-features';

export type ProductLimitSnapshot = {
  planId: AiPlanId;
  planLabel: string;
  limit: number;
  currentCount: number;
  remaining: number;
  atLimit: boolean;
};

export function productLimitForPlan(planId: AiPlanId): number {
  return planFeatures(planId).maxProducts;
}

export function buildProductLimitSnapshot(
  planId: AiPlanId,
  currentCount: number
): ProductLimitSnapshot {
  const limit = productLimitForPlan(planId);
  const remaining = Math.max(0, limit - currentCount);
  return {
    planId,
    planLabel: AI_PLANS[planId]?.label ?? planFeatures(planId).label,
    limit,
    currentCount,
    remaining,
    atLimit: currentCount >= limit,
  };
}

export type ProductLimitBlock = {
  code: 'product_limit_exceeded';
  message: string;
  snapshot: ProductLimitSnapshot;
  /** Next plan that increases the catalog limit (if any). */
  upgradePlanId?: AiPlanId;
  upgradeLimit?: number;
};

const PLAN_ORDER: AiPlanId[] = ['free', 'start', 'grow', 'business', 'news'];

function suggestedUpgradePlan(planId: AiPlanId): { id: AiPlanId; limit: number } | undefined {
  const idx = PLAN_ORDER.indexOf(planId);
  for (let i = idx + 1; i < PLAN_ORDER.length; i += 1) {
    const next = PLAN_ORDER[i]!;
    const limit = productLimitForPlan(next);
    if (limit > productLimitForPlan(planId)) {
      return { id: next, limit };
    }
  }
  return undefined;
}

export function productLimitUserMessage(snapshot: ProductLimitSnapshot): string {
  const upgrade = suggestedUpgradePlan(snapshot.planId);
  const base = `Your ${snapshot.planLabel} plan includes up to ${snapshot.limit} products (${snapshot.currentCount} in your catalog).`;
  if (!upgrade) {
    return `${base} Remove a product or contact support if you need more capacity.`;
  }
  const upgradeLabel = AI_PLANS[upgrade.id].label;
  return `${base} To add more, upgrade to ${upgradeLabel} (up to ${upgrade.limit} products) when you are ready — no rush.`;
}

export function assertCanAddProducts(
  planId: AiPlanId,
  currentCount: number,
  adding: number
): ProductLimitBlock | null {
  if (adding <= 0) return null;
  const snapshot = buildProductLimitSnapshot(planId, currentCount);
  if (currentCount + adding <= snapshot.limit) return null;
  const upgrade = suggestedUpgradePlan(planId);
  return {
    code: 'product_limit_exceeded',
    message: productLimitUserMessage({
      ...snapshot,
      currentCount: currentCount + adding - adding,
    }),
    snapshot,
    upgradePlanId: upgrade?.id,
    upgradeLimit: upgrade?.limit,
  };
}

export class ProductLimitError extends Error {
  readonly code = 'product_limit_exceeded' as const;
  readonly status = 403;
  readonly block: ProductLimitBlock;

  constructor(block: ProductLimitBlock) {
    super(block.message);
    this.name = 'ProductLimitError';
    this.block = block;
  }
}

export function throwIfCannotAddProducts(
  planId: AiPlanId,
  currentCount: number,
  adding: number
): void {
  const block = assertCanAddProducts(planId, currentCount, adding);
  if (block) throw new ProductLimitError(block);
}