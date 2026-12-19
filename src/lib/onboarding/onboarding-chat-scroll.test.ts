import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CHAT_SCROLL_NEAR_BOTTOM_PX,
  isChatNearBottom,
  scrollChatContainerToBottom,
  shouldAutoScrollChatOnMessages,
} from './onboarding-chat-scroll';

describe('onboarding chat scroll', () => {
  it('detects near bottom within threshold', () => {
    const el = { scrollHeight: 1000, clientHeight: 400, scrollTop: 500 };
    assert.equal(isChatNearBottom(el), true);
    assert.equal(
      isChatNearBottom({ ...el, scrollTop: 1000 - 400 - CHAT_SCROLL_NEAR_BOTTOM_PX - 1 }),
      false
    );
  });

  it('auto-scrolls only when message count increases and user was near bottom', () => {
    assert.equal(shouldAutoScrollChatOnMessages(3, 4, true), true);
    assert.equal(shouldAutoScrollChatOnMessages(3, 4, false), false);
    assert.equal(shouldAutoScrollChatOnMessages(3, 3, true), false);
    assert.equal(shouldAutoScrollChatOnMessages(3, 2, true), false);
  });

  it('scrollChatContainerToBottom sets scrollTop on the container element', () => {
    let scrollTop = 0;
    const el = {
      scrollHeight: 900,
      clientHeight: 300,
      get scrollTop() {
        return scrollTop;
      },
      set scrollTop(v: number) {
        scrollTop = v;
      },
      scrollTo(opts: { top: number }) {
        scrollTop = opts.top;
      },
    } as unknown as HTMLElement;
    scrollChatContainerToBottom(el, 'auto');
    assert.equal(scrollTop, 600);
  });
});