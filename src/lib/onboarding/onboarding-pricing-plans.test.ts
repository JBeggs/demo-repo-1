import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AI_PLANS } from '@/config/ai-allowances';
import { PLAN_FEATURES } from '@/config/plan-features';
import { buildOnboardingPricingPlanCards } from './onboarding-pricing-plans';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import { seedOpeningMessages } from './opening-turn';

describe('onboarding pricing plan cards', () => {
  it('builds five plans from plan-features and ai-allowances', () => {
    const { plans, lead } = buildOnboardingPricingPlanCards('en');
    assert.match(lead, /Free to build and launch/i);
    assert.equal(plans.length, 5);
    assert.match(plans[0].title, /Free/i);
    assert.ok(plans[0].lines.some((l) => /vercel\.app/i.test(l)));
    assert.ok(plans[0].lines.some((l) => /Newsletter/i.test(l)));
    assert.ok(plans[0].lines.some((l) => /setup fee.*R0/i.test(l)));
    assert.ok(plans[1].lines.some((l) => /setup fee.*R1 000/i.test(l)));
    assert.ok(!plans[2].lines.some((l) => /^Newsletter sign-up$/i.test(l)));
    assert.ok(
      plans[1].lines.some((l) => /custom domain|replaces the free/i.test(l)),
      'Start plan should describe custom domain replacing free Vercel URL'
    );
    assert.ok(plans[0].lines.some((l) => l.includes(String(PLAN_FEATURES.free.maxProducts))));
    assert.ok(plans[0].lines.some((l) => l.includes(String(AI_PLANS.free.monthlyEdits))));
    assert.ok(plans[3].title.includes(String(AI_PLANS.business.priceZar)));
    assert.ok(
      !plans[3].lines.some((l) => /sites on one account|werwe op een|akhawunti eyodwa/i.test(l))
    );
    assert.ok(plans[4].title.includes('1 298') || plans[4].title.includes('1298'));
    assert.ok(
      plans[4].lines.some((l) => l.includes(AI_PLANS.news.monthlyEdits.toLocaleString('en-US')))
    );
  });

  it('isiXhosa plan copy is localized', () => {
    const { lead, plans } = buildOnboardingPricingPlanCards('xh');
    assert.match(lead, /Simahla ukwakha/i);
    assert.match(plans[0].title, /Free|Simahla/i);
    assert.ok(plans[2].lines.some((l) => /Opsioneel|Optional|Courier Guy/i.test(l)));
    assert.ok(!plans[2].lines.some((l) => /^Courier Guy shipping rates$/i.test(l)));
  });

  it('language pick embeds plan cards flag without paragraph blurb', () => {
    const messages = [
      ...seedOpeningMessages(),
      { id: 'u1', role: 'user' as const, content: 'isiXhosa', createdAt: 2 },
    ];
    const turn = runScriptedOnboardingTurn(messages, emptyOnboardingState());
    assert.equal(turn.state.phase, 'choose_plan');
    assert.equal(turn.embedPricingPlans, true);
    assert.equal(turn.pricingPlansSelectable, true);
    assert.ok(!/unlock more AI capacity/i.test(turn.assistantMessage));
  });
});