import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { parseOwnerAssistantOutput, OwnerAssistantOutputError } from './owner-assistant-output';
import { collectOwnerMissingItems } from './owner-assistant-missing';
import { ownerChangeSetSchema } from './owner-change-schema';
import { proposeOwnerChanges } from './owner-ai';
import {
  changeSetSavesProduct,
  ownerAssistantCopy,
  ownerKeepOrReplaceSentence,
  ownerMissingQuestion,
  ownerProductSeoFollowUp,
} from '@/lib/i18n/owner-assistant-copy';
import type { SiteConfig } from '@/lib/site-config';

const ID_A = '11111111-1111-4111-8111-111111111111';
const ID_B = '22222222-2222-4222-8222-222222222222';
const ctx = { language: 'en', askKeepOrReplaceIfCreating: true };

function out(changeSet: unknown, reply = 'ok') {
  return JSON.stringify({ reply, changeSet });
}

describe('incomplete changes become one question built by the app', () => {
  it('golf balls with only a name: exact question, everything missing at once, no change set', () => {
    const r = parseOwnerAssistantOutput(
      out({ summary: 'Add golf balls', products: [{ action: 'create', name: 'Golf balls' }] }, 'Done, adding golf balls!'),
      ctx
    );
    assert.equal(r.kind, 'needs_info');
    assert.equal(r.changeSet, null);
    assert.equal(
      r.reply,
      [
        'To add “Golf balls” I need:',
        '• the price (in rand)',
        '• a short description',
        '• a photo link (https://…), or tell me to use a placeholder image for now; you can upload a photo later under Products',
        '',
        'You already have products in your shop. Should I keep them and add this alongside them, or remove the existing products?',
        '',
        'Please answer all of these in one message and I will prepare the change. I will not guess any of them.',
      ].join('\n')
    );
    assert.equal(r.reply.includes('Done, adding'), false, 'the model reply is dropped');
  });

  it('lists every incomplete product and blog post in the same message', () => {
    const r = parseOwnerAssistantOutput(
      out({
        summary: 's',
        products: [
          { action: 'create', name: 'Golf balls', price: '120' },
          { action: 'create', description: 'Red mugs', useDefaultImage: true },
          { action: 'update', id: ID_A },
          { action: 'remove' },
        ],
        articles: [{ action: 'create', title: 'Welcome' }],
      }),
      { language: 'en', catalog: [{ id: ID_A, name: 'Old mug' }] }
    );
    assert.equal(r.kind, 'needs_info');
    assert.match(r.reply, /To add “Golf balls” I need:\n• a short description\n• a photo link/);
    assert.match(r.reply, /To add this product I need:\n• the product name\n• the price \(in rand\)\n/);
    assert.match(r.reply, /To change “Old mug” I need:\n• what to change/);
    assert.match(r.reply, /To remove a product I need:\n• which of your existing products/);
    assert.match(r.reply, /To add the blog post “Welcome” I need:\n• the text of the post/);
    assert.equal(r.reply.includes('alongside'), false, 'no keep/replace question unless asked for');
    assert.equal(r.reply.split('I will not guess').length, 2, 'one footer, one message');
  });

  it('blog post without title and text asks for both', () => {
    const r = parseOwnerAssistantOutput(out({ summary: 's', articles: [{ action: 'create' }] }));
    assert.equal(r.kind, 'needs_info');
    assert.match(r.reply, /To add this blog post I need:\n• the title\n• the text of the post/);
  });

  it('a placeholder image counts as a photo answer; a photo link too', () => {
    const base = { action: 'create', name: 'A', description: 'd', price: '1' };
    assert.equal(
      parseOwnerAssistantOutput(out({ summary: 's', products: [{ ...base, useDefaultImage: true }] })).kind,
      'proposal'
    );
    assert.equal(
      parseOwnerAssistantOutput(out({ summary: 's', products: [{ ...base, imageUrl: 'https://x.test/a.jpg' }] })).kind,
      'proposal'
    );
    assert.equal(ownerChangeSetSchema.safeParse({ summary: 's', products: [base] }).success, false);
  });

  it('collects the required fields per item from the raw output', () => {
    const items = collectOwnerMissingItems({
      products: [{ action: 'create' }, { action: 'update', id: ID_A, price: '5' }, { action: 'delete' }],
    });
    assert.deepEqual(items, [
      {
        kind: 'productCreate',
        label: undefined,
        fields: ['productName', 'productPrice', 'productDescription', 'productImage'],
      },
    ]);
  });

  it('malformed output is still an error with detail, even next to missing fields', () => {
    const cases: [string, unknown][] = [
      ['unknown action', { summary: 's', products: [{ action: 'delete', id: ID_A }, { action: 'create', name: 'x' }] }],
      ['price present but a number', { summary: 's', products: [{ action: 'create', name: 'a', description: 'd', price: 99, useDefaultImage: true }] }],
      ['bad id', { summary: 's', products: [{ action: 'remove', id: 'abc' }] }],
      ['photo link is not a link', { summary: 's', products: [{ action: 'create', name: 'a', description: 'd', price: '1', imageUrl: 'nope' }] }],
      ['bad colour next to a missing price', { summary: 's', siteConfig: { brandColor: 'blue' }, products: [{ action: 'create', name: 'x' }] }],
    ];
    for (const [label, changeSet] of cases) {
      assert.throws(
        () => parseOwnerAssistantOutput(out(changeSet), ctx),
        (e: unknown) => e instanceof OwnerAssistantOutputError && e.detail.length > 0 && !e.message.includes('{'),
        label
      );
    }
    assert.throws(() => parseOwnerAssistantOutput('not json', ctx), OwnerAssistantOutputError);
  });

  it('missing model summary alone is still an error; next to missing fields it is moot', () => {
    assert.throws(
      () =>
        parseOwnerAssistantOutput(
          out({ products: [{ action: 'create', name: 'a', description: 'd', price: '1', useDefaultImage: true }] })
        ),
      OwnerAssistantOutputError
    );
    const r = parseOwnerAssistantOutput(out({ products: [{ action: 'create', name: 'a' }] }));
    assert.equal(r.kind, 'needs_info');
  });
});

describe('app-written text in en/af/zu/xh', () => {
  const LANGS = ['en', 'af', 'zu', 'xh'] as const;
  const BANNED_ENGLISH =
    /\b(the|and|you|your|please|need|photo|price|description|title|product|products|open|edit|section|placeholder|existing|which|change|name|text|upload|answer|message|guess|alongside|keep|remove|shop|already)\b/i;

  function allStrings(lang: string): string[] {
    const c = ownerAssistantCopy(lang);
    return [
      ...Object.values(c.fields),
      c.productCreateNamed('X'),
      c.productCreate,
      c.productUpdateNamed('X'),
      c.productUpdate,
      c.productRemove,
      c.articleNamed('X'),
      c.article,
      c.keepOrReplace,
      c.footer,
      c.seoFollowUp,
      c.seoButton,
    ];
  }

  it('af, zu and xh strings are translated, not English, and differ from English', () => {
    const en = allStrings('en');
    for (const lang of ['af', 'zu', 'xh']) {
      const strings = allStrings(lang);
      strings.forEach((s, i) => {
        assert.notEqual(s, en[i], `${lang}[${i}] is the English string`);
        const withoutPlaceholderName = s.replace(/“X”/g, '').replace(/https:\/\/…/g, '').replace(/SEO/g, '');
        assert.equal(BANNED_ENGLISH.test(withoutPlaceholderName), false, `${lang}[${i}] leaks English: ${s}`);
      });
    }
  });

  it('the question is built in the owner language for every language', () => {
    const items = [{ kind: 'productCreate' as const, label: 'Golf', fields: ['productPrice' as const] }];
    const qs = LANGS.map((l) => ownerMissingQuestion(l, items, { askKeepOrReplace: true }));
    assert.equal(new Set(qs).size, 4);
    assert.match(qs[1], /^Om “Golf” by te voeg/);
    assert.match(qs[2], /^Ukuze ngengeze “Golf” ngidinga lokhu:/);
    assert.match(qs[3], /^Ukongeza “Golf” ndifuna oku:/);
    for (const q of qs) assert.ok(q.includes('“Golf”') && q.split('\n\n').length === 3);
  });

  it('product SEO follow-up exists in all four languages and names the SEO section', () => {
    for (const lang of LANGS) {
      const f = ownerProductSeoFollowUp(lang);
      assert.match(f.text, /SEO/);
      assert.ok(f.button.length > 3);
    }
    assert.notEqual(ownerProductSeoFollowUp('af').text, ownerProductSeoFollowUp('en').text);
  });

  it('only a created or updated product triggers the SEO follow-up', () => {
    assert.equal(changeSetSavesProduct({ products: [{ action: 'create' }] }), true);
    assert.equal(changeSetSavesProduct({ products: [{ action: 'remove' }, { action: 'update' }] }), true);
    assert.equal(changeSetSavesProduct({ products: [{ action: 'remove' }] }), false);
    assert.equal(changeSetSavesProduct({}), false);
    assert.equal(changeSetSavesProduct(null), false);
  });
});

describe('a conversation: the answers plus history make a complete change set (canned model, no real AI call)', () => {
  const prev = { k: process.env.AI_API_KEY, m: process.env.AI_MODEL, b: process.env.AI_BASE_URL };
  afterEach(() => {
    mock.restoreAll();
    for (const [key, v] of [
      ['AI_API_KEY', prev.k],
      ['AI_MODEL', prev.m],
      ['AI_BASE_URL', prev.b],
    ] as const) {
      if (v === undefined) delete process.env[key];
      else process.env[key] = v;
    }
  });

  const config = { configured: true, companyId: 'c', name: 'Shop', preferredLanguage: 'en' } as SiteConfig;
  const products = [{ id: ID_A, name: 'Old mug' }];

  function cannedSequence(answers: string[]) {
    process.env.AI_API_KEY = 'unit-test-invalid-key';
    process.env.AI_MODEL = 'test-model';
    process.env.AI_BASE_URL = 'http://127.0.0.1:9/never-called/';
    const sent: { messages: { role: string; content: string }[] }[] = [];
    let i = 0;
    mock.method(global, 'fetch', async (_u: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      const content = answers[i++];
      assert.ok(content !== undefined, 'more model calls than canned answers');
      return Response.json({ choices: [{ message: { content } }] });
    });
    return sent;
  }

  it('turn 1 asks, turn 2 (partial answer) asks only what is left, turn 3 gives a valid change set', async () => {
    const sent = cannedSequence([
      out({ summary: 's', products: [{ action: 'create', name: 'Golf balls' }] }),
      out({ summary: 's', products: [{ action: 'create', name: 'Golf balls', price: '120', description: 'Box of 12' }] }),
      out({
        summary: 'Add golf balls',
        products: [
          { action: 'create', name: 'Golf balls', price: '120', description: 'Box of 12', useDefaultImage: true },
        ],
      }),
    ]);
    const history: { role: 'user' | 'assistant'; content: string }[] = [];
    const turn = async (message: string) => {
      const r = await proposeOwnerChanges({ message, language: 'en', config, history: [...history], products });
      history.push({ role: 'user', content: message }, { role: 'assistant', content: r.reply });
      return r;
    };

    const t1 = await turn('Update products to sell golf balls');
    assert.equal(t1.needsInfo, true);
    assert.equal(t1.changeSet, null);
    assert.match(t1.reply, /the price[\s\S]*a short description[\s\S]*a photo link/);
    assert.ok(t1.reply.includes(ownerKeepOrReplaceSentence('en')), 'ambiguity asked in the same message');

    const t2 = await turn('R120, a box of 12 golf balls. Keep my other products.');
    assert.equal(t2.needsInfo, true);
    assert.match(t2.reply, /To add “Golf balls” I need:\n• a photo link/);
    assert.equal(t2.reply.includes('the price'), false, 'does not ask again for what was given');
    assert.equal(t2.reply.includes(ownerKeepOrReplaceSentence('en')), false, 'ambiguity not asked twice');

    const t3 = await turn('Use a placeholder image for now');
    assert.equal(t3.needsInfo, false);
    const created = t3.changeSet?.products?.[0];
    assert.ok(created && created.action === 'create');
    assert.equal(created.price, '120');
    assert.equal(created.useDefaultImage, true);

    assert.equal(sent.length, 3, 'one model call per turn, never a retry');
    // The model saw the whole conversation, including the app-built question.
    const lastMessages = sent[2].messages.map((m) => m.content).join('\n');
    assert.ok(lastMessages.includes('Update products to sell golf balls'));
    assert.ok(lastMessages.includes('To add “Golf balls” I need:'));
    assert.ok(lastMessages.includes('R120, a box of 12 golf balls'));
  });

  it('the question follows the owner language and does not refund (the model answered validly)', async () => {
    cannedSequence([out({ summary: 's', products: [{ action: 'create', name: 'Golf' }] })]);
    let refunds = 0;
    const r = await proposeOwnerChanges({
      message: 'Verkoop gholfballe',
      language: 'af',
      config: { ...config, preferredLanguage: 'af' } as SiteConfig,
      history: [],
      products: [],
      onBeforeGemini: async () => ({ requestId: 'r', consumptionId: 'c', backendCommitted: false }),
      onGeminiFailed: async (_r, err) => {
        refunds += 1;
        throw err;
      },
    });
    assert.equal(r.needsInfo, true);
    assert.match(r.reply, /^Om “Golf” by te voeg het ek die volgende nodig:\n• die prys \(in rand\)/);
    assert.equal(r.reply.includes('Jy het reeds produkte'), false, 'no products yet, no keep/replace question');
    assert.equal(refunds, 0);
  });
});
