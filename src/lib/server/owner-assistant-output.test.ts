import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import {
  OwnerAssistantOutputError,
  ownerChangeSetJsonSchemaText,
  parseOwnerAssistantOutput,
} from './owner-assistant-output';
import { ownerChangeSetSchema } from './owner-change-schema';
import { proposeOwnerChanges } from './owner-ai';
import { OWNER_OPTIONS_HINT } from '@/lib/owner/owner-editor-options';
import type { SiteConfig } from '@/lib/site-config';

const ID_A = '11111111-1111-4111-8111-111111111111';
const ID_B = '22222222-2222-4222-8222-222222222222';

/**
 * Canned model answer reproducing the reported 502 (Brand tab, "Update products to sell golf balls"):
 * no summary, "delete" actions the editor does not have, and no prices anywhere.
 */
const REPORTED_BAD_OUTPUT = JSON.stringify({
  reply: 'I will switch your products to golf balls.',
  changeSet: {
    products: [
      { action: 'delete', id: ID_A, name: 'Old product A', description: 'Old A' },
      { action: 'create', name: 'Golf balls', description: 'Box of 12 golf balls' },
      { action: 'delete', id: ID_B, name: 'Old product B', description: 'Old B' },
    ],
  },
});

const GOOD_OUTPUT = JSON.stringify({
  reply: 'I will remove the two old products and add golf balls at R120.',
  changeSet: {
    summary: 'Sell golf balls',
    products: [
      { action: 'remove', id: ID_A },
      { action: 'remove', id: ID_B },
      {
        action: 'create',
        name: 'Golf balls',
        description: 'Box of 12 golf balls',
        price: '120',
        useDefaultImage: true,
      },
    ],
  },
});

function catchOutputError(content: string): OwnerAssistantOutputError {
  try {
    parseOwnerAssistantOutput(content);
  } catch (err) {
    assert.ok(err instanceof OwnerAssistantOutputError, String(err));
    return err;
  }
  throw new Error('expected the output to be rejected');
}

describe('owner assistant output validation', () => {
  it('rejects the reported bad output with a plain sentence, keeping the schema detail separate', () => {
    const err = catchOutputError(REPORTED_BAD_OUTPUT);
    // Plain sentence for the owner: says what was wrong, no JSON, no zod vocabulary.
    assert.match(err.message, /^The assistant's proposed changes were incomplete, so nothing was changed\./);
    assert.match(err.message, /left out the summary/);
    assert.match(err.message, /no price for product 2/);
    assert.match(err.message, /action on product 1 .* does not support/);
    assert.match(err.message, /action on product 3 .* does not support/);
    for (const raw of ['[', '{', 'invalid_type', 'invalid_union', 'Invalid option', 'expected']) {
      assert.equal(err.message.includes(raw), false, `user message must not contain ${raw}`);
    }
    // The real reason is kept for logs and SHOW_DEBUG_ERRORS.
    assert.match(err.detail, /summary: /);
    assert.match(err.detail, /products\[0\]\.action/);
    assert.match(err.detail, /products\[1\]\.price/);
    assert.match(err.detail, /products\[2\]\.action/);
    assert.match(err.detail, /output: \{"reply"/);
  });

  it('accepts the good output: remove two products by id and add one with the owner price', () => {
    const out = parseOwnerAssistantOutput(GOOD_OUTPUT);
    assert.equal(out.changeSet?.summary, 'Sell golf balls');
    assert.deepEqual(
      out.changeSet?.products?.map((p) => p.action),
      ['remove', 'remove', 'create']
    );
    const created = out.changeSet?.products?.[2];
    assert.ok(created && created.action === 'create');
    assert.equal(created.price, '120');
  });

  it('accepts an answer with no change set (the model asks the owner a question)', () => {
    const out = parseOwnerAssistantOutput(
      JSON.stringify({ reply: 'What price should the golf balls have?', changeSet: null })
    );
    assert.equal(out.changeSet, null);
    assert.match(out.reply, /price/);
  });

  it('never invents a price: a create without one becomes a question, an update may omit it', () => {
    const out = parseOwnerAssistantOutput(
      JSON.stringify({
        reply: 'ok',
        changeSet: {
          summary: 's',
          products: [{ action: 'create', name: 'Golf balls', description: 'd', useDefaultImage: true }],
        },
      })
    );
    assert.equal(out.kind, 'needs_info');
    assert.equal(out.changeSet, null);
    assert.match(out.reply, /the price/);
    const update = parseOwnerAssistantOutput(
      JSON.stringify({
        reply: 'ok',
        changeSet: { summary: 's', products: [{ action: 'update', id: ID_A, name: 'Renamed' }] },
      })
    );
    assert.equal(update.changeSet?.products?.[0].action, 'update');
  });

  it('update must say which product and what changes; remove must say which product', () => {
    assert.equal(
      ownerChangeSetSchema.safeParse({ summary: 's', products: [{ action: 'update', name: 'x' }] }).success,
      false
    );
    assert.equal(
      ownerChangeSetSchema.safeParse({ summary: 's', products: [{ action: 'update', id: ID_A }] }).success,
      false
    );
    assert.equal(
      ownerChangeSetSchema.safeParse({ summary: 's', products: [{ action: 'remove' }] }).success,
      false
    );
    const q = parseOwnerAssistantOutput(
      JSON.stringify({ reply: 'ok', changeSet: { summary: 's', products: [{ action: 'remove' }] } })
    );
    assert.equal(q.kind, 'needs_info');
    assert.match(q.reply, /which of your existing products you mean/);
  });

  it('non-JSON and missing reply are plain errors with the raw output in detail only', () => {
    const notJson = catchOutputError('Sure! Here you go: golf balls');
    assert.match(notJson.message, /not valid JSON/);
    assert.match(notJson.detail, /Sure! Here you go/);
    const noReply = catchOutputError(JSON.stringify({ changeSet: null }));
    assert.match(noReply.message, /no reply text/);
    const empty = catchOutputError('');
    assert.match(empty.message, /not valid JSON/);
  });

  it('the schema given to the model requires summary and a price on create, and lists create/update/remove', () => {
    const text = ownerChangeSetJsonSchemaText();
    const schema = JSON.parse(text) as {
      required: string[];
      properties: { products: { items: { oneOf?: unknown[]; anyOf?: unknown[] } } };
    };
    assert.ok(schema.required.includes('summary'));
    const branches = (schema.properties.products.items.oneOf ?? schema.properties.products.items.anyOf) as {
      properties: { action: { const?: string; enum?: string[] } };
      required: string[];
    }[];
    const byAction = new Map(
      branches.map((b) => [b.properties.action.const ?? b.properties.action.enum?.[0], b.required])
    );
    assert.deepEqual([...byAction.keys()].sort(), ['create', 'remove', 'update']);
    assert.ok(byAction.get('create')?.includes('price'));
    assert.ok(byAction.get('update')?.includes('id'));
    assert.deepEqual(byAction.get('remove')?.sort(), ['action', 'id']);
  });
});

describe('proposeOwnerChanges with a canned model (fetch mocked, no real AI call)', () => {
  const prevKey = process.env.AI_API_KEY;
  const prevModel = process.env.AI_MODEL;
  const prevBase = process.env.AI_BASE_URL;
  const config = {
    configured: true,
    companyId: 'cmp-1',
    name: 'Shop',
    preferredLanguage: 'en',
  } as SiteConfig;

  afterEach(() => {
    mock.restoreAll();
    for (const [k, v] of [
      ['AI_API_KEY', prevKey],
      ['AI_MODEL', prevModel],
      ['AI_BASE_URL', prevBase],
    ] as const) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  function canned(content: string) {
    process.env.AI_API_KEY = 'unit-test-invalid-key';
    process.env.AI_MODEL = 'test-model';
    process.env.AI_BASE_URL = 'http://127.0.0.1:9/never-called/';
    const calls: { url: string; body: { messages: { role: string; content: string }[] } }[] = [];
    mock.method(global, 'fetch', async (url: string, init: { body: string }) => {
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      return Response.json({ choices: [{ message: { content } }] });
    });
    return calls;
  }

  const base = {
    message: 'Update products to sell golf balls',
    language: 'en',
    config,
    history: [
      { role: 'user' as const, content: 'I want to see what you can do?' },
      { role: 'assistant' as const, content: 'Here is what I can do.' },
    ],
    products: [
      { id: ID_A, name: 'Old product A' },
      { id: ID_B, name: 'Old product B' },
    ],
  };

  it('the reported bad answer throws the plain output error and refunds the reserved call', async () => {
    canned(REPORTED_BAD_OUTPUT);
    let refunded = 0;
    await assert.rejects(
      proposeOwnerChanges({
        ...base,
        onBeforeGemini: async () => ({ requestId: 'r', consumptionId: 'c', backendCommitted: false }),
        onGeminiFailed: async (_res, err) => {
          refunded += 1;
          throw err;
        },
      }),
      (err: unknown) => err instanceof OwnerAssistantOutputError && /left out the summary/.test(err.message)
    );
    assert.equal(refunded, 1);
  });

  it('the good answer returns a valid change set', async () => {
    const calls = canned(GOOD_OUTPUT);
    const result = await proposeOwnerChanges(base);
    assert.equal(result.changeSet?.summary, 'Sell golf balls');
    assert.equal(result.changeSet?.products?.length, 3);
    assert.equal(calls.length, 1, 'one model call, no retry');
  });

  it('the prompt carries the schema, the no-invented-price rule and the existing product ids', async () => {
    const calls = canned(GOOD_OUTPUT);
    await proposeOwnerChanges(base);
    const system = calls[0].body.messages[0].content;
    assert.match(system, /"summary"/);
    assert.match(system, /never invent a value/);
    assert.match(system, /MUST be a price the owner gave/);
    assert.match(system, /useDefaultImage/);
    assert.match(system, /ONE question in "reply" that lists EVERY missing item/);
    assert.match(system, /action "remove"/);
    assert.ok(system.includes(`${ID_A} — Old product A`));
    assert.ok(system.includes(`${ID_B} — Old product B`));
  });

  it('the options hint appears exactly once whether or not the model already added it', async () => {
    const hintCount = (s: string) => s.split(OWNER_OPTIONS_HINT).length - 1;
    canned(JSON.stringify({ reply: `I can change colours.\n\n${OWNER_OPTIONS_HINT}`, changeSet: null }));
    assert.equal(hintCount((await proposeOwnerChanges(base)).reply), 1);
    mock.restoreAll();
    canned(JSON.stringify({ reply: 'I can change colours.', changeSet: null }));
    assert.equal(hintCount((await proposeOwnerChanges(base)).reply), 1);
  });
});
