import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OWNER_EDITOR_TABS } from './owner-editor-tabs';
import { OWNER_AI_CUSTOM_TABS, ownerEditorAiProfile, ownerTabHasCustomAi } from './owner-editor-ai-profile';

describe('owner editor AI profile', () => {
  it('gives every custom section its own wording and buttons', () => {
    for (const tab of OWNER_AI_CUSTOM_TABS) {
      const p = ownerEditorAiProfile(tab);
      assert.ok(p.chips.length >= 4, tab);
      assert.ok(p.intro.length > 40, tab);
      assert.ok(p.emptyHint && p.placeholder && p.optionsHint, tab);
    }
  });

  it('keeps the shared wording for sections without their own AI section', () => {
    const brand = ownerEditorAiProfile('brand');
    assert.equal(brand.placeholder, 'Ask AI about brand…');
    assert.equal(brand.chips.length, 0);
    assert.equal(ownerTabHasCustomAi('brand'), false);
  });

  it('blog buttons talk about posts, not products, and prefill the unfinished ones', () => {
    const blog = ownerEditorAiProfile('blog');
    const text = JSON.stringify(blog).toLowerCase();
    assert.ok(!text.includes('product'));
    for (const chip of blog.chips) {
      if (chip.mode === 'prefill') assert.ok(chip.text.endsWith(' ') || chip.text.endsWith(': '), chip.label);
    }
    assert.ok(blog.chips.some((c) => /title/i.test(c.label)));
    assert.ok(blog.chips.some((c) => /excerpt/i.test(c.label)));
    assert.ok(blog.chips.some((c) => /tag/i.test(c.label)));
    assert.ok(blog.chips.some((c) => /cover/i.test(c.label)));
  });

  it('only names real editor sections', () => {
    const ids = OWNER_EDITOR_TABS.map((t) => t.id as string);
    for (const tab of OWNER_AI_CUSTOM_TABS) assert.ok(ids.includes(tab));
  });
});
