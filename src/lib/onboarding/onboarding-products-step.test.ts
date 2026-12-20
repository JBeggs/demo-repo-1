import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import type { ChatMessage } from './types';
import { PRODUCTS_ADD_LATER_OPTION } from './onboarding-products';
import { stateAtProductsPhase } from './onboarding-test-fixtures';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

describe('onboarding products — no suggested defaults', () => {
  it('entering products phase does not seed Starter Bundle or any product', () => {
    const state = stateAtProductsPhase();
    const turn = runScriptedOnboardingTurn([], state);
    assert.equal(turn.state.products.length, 0);
    assert.ok(!turn.assistantMessage.includes('Starter Bundle'));
    assert.ok(!/I suggested a product/i.test(turn.assistantMessage));
  });

  it('add products later skips without creating placeholder products', () => {
    const turn = runScriptedOnboardingTurn([userMsg(PRODUCTS_ADD_LATER_OPTION)], stateAtProductsPhase());
    assert.equal(turn.state.products.length, 0);
    assert.equal(turn.state.productsSkipped, true);
    assert.equal(turn.state.phase, 'optional_extras');
  });

  it('price step offers optional description starter template', () => {
    let state = stateAtProductsPhase();
    state = runScriptedOnboardingTurn([userMsg('Mug')], state).state;
    const afterPrice = runScriptedOnboardingTurn([userMsg('99')], state);
    assert.match(afterPrice.assistantMessage, /Optional starting point/i);
    assert.ok(afterPrice.state.productDraft?.descriptionDraft?.includes('Mug'));
  });

  it('owner-entered product is stored only after full guided input', () => {
    let state = stateAtProductsPhase();
    const steps = [
      userMsg('Lantern Mug'),
      userMsg('120'),
      userMsg('Wheel-thrown ceramic mug with speckled glaze.'),
      userMsg('Use this description'),
      userMsg('Skip'),
      userMsg('Skip'),
      userMsg('Skip'),
    ];
    for (const m of steps) {
      const turn = runScriptedOnboardingTurn([m], state);
      state = turn.state;
    }
    assert.equal(state.products.length, 1);
    assert.equal(state.products[0].name, 'Lantern Mug');
    assert.equal(state.products[0].price, '120');
    assert.ok(state.products[0].description.includes('speckled glaze'));
    assert.equal(state.products[0].confirmed, true);
  });
});